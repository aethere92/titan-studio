import { expect, it } from 'vitest'
import { additions, cabinets, configurable, presetFor, readKitchen } from '../src/catalog/kitchen'
import { productById } from '../src/catalog/products'
import { parts } from '../src/catalog/parts'
import { describe } from '../src/light/describe'
import { DAY } from '../src/light/sky'
import { buildHouse, roomById } from '../src/model/house'
import { carry, fitTop, topZ } from '../src/model/editor'
import { newItem, snap } from '../src/model/placement'
import { emptyDesign } from '../src/state/design'
import { apartment } from '../src/state/layouts'
import { serialize, deserialize } from '../src/cloud/document'
import { pack, unpack } from '../src/state/share'
import { Kit } from '../src/scene/detail'
import { drawModule } from '../src/scene/detail/modules'
import type { Item } from '../src/model/types'
const house = buildHouse(),
  room = roomById(house, 'bucatarie')
const item = (id: string): Item => ({ ...newItem(productById(id)!), id, x: room.x + 950, y: room.y + 900 })
it.each([
  ['wood', 'counterWood'],
  ['walnut', 'counterWalnut'],
  ['honey', 'counterHoney'],
  ['pale', 'counterPale'],
] as const)('keeps the %s worktop on reload and around a sink', (top, skin) => {
  const island = { ...item('k-island'), kitchen: { top, topGrain: 'across', grain: 'horizontal', insert: 'sink', waterfall: 'both' } }
  const saved = unpack(pack('Blat', { ...emptyDesign(), items: [island] })).design.items[0]
  expect(saved.kitchen).toMatchObject({ top, topGrain: 'across', grain: 'horizontal' })
  const p = productById(saved.product)!
  const kit = new Kit(p.w, p.d, p.h)
  drawModule(kit, p, p.w, p.d, p.h, p.color, saved.kitchen)
  expect(kit.out.has(skin)).toBe(true)
})
it('round trips the whole kitchen without accepting arbitrary options', () => {
  const island = {
    ...item('k-island'),
    kitchen: { ...presetFor('Warm Japandi', 'k-island'), insert: 'sink', count: '2', power: 'on', kelvin: '4000' },
  }
  const design = { ...emptyDesign(), items: [island, item('k-retro'), item('k-herbs')] }
  expect(unpack(pack('Test', design)).design.items.map(i => i.kitchen)).toEqual(design.items.map(i => i.kitchen))
  const restored = deserialize('test', serialize(apartment('test', 'Bucătărie', design)))
  expect(restored.design.items.find(i => i.id === island.id)?.kitchen).toEqual(island.kitchen)
  expect(readKitchen({ zones: '500', front: '__proto__', power: true, count: '2', unknown: 'x' })).toEqual({ count: '2' })
  expect(presetFor('Warm Japandi', 'k-upper').front).toBe('cream')
})
it('snaps to a run and carries accessories through rotation', () => {
  const base = item('k-base'),
    side = { ...item('k-drawers'), x: base.x + 575, y: base.y + 14 }
  expect(snap(side, house, [base], side.id, 50)).toEqual({ x: base.x + 600, y: base.y })
  const small = item('k-cups')
  const cups = { id: small.id, ...fitTop(small, base)!, z: topZ(small, base) }
  const next = carry([base, cups], new Map([[base.id, { ...base, x: base.x + 150, rot: 90 }]]))
  expect(next[1]).toMatchObject({ rot: 90, z: 900, x: base.x + 150 })
  expect(fitTop(small, { ...base, kitchen: { insert: 'sink' } })).toBeUndefined()
  const island = { ...item('k-island'), kitchen: { insert: 'sink' } }
  expect(fitTop({ ...small, x: island.x + 610 }, island)).toBeDefined()
})
it('moves the tray and its load together regardless of creation order', () => {
  const top = item('k-base'),
    tray = item('k-tray'),
    cups = { ...item('k-cups'), z: 930 }
  const items = carry([cups, tray, top], new Map([[top.id, { ...top, y: top.y + 500 }]]))
  expect(items.map(i => i.y)).toEqual([top.y + 500, top.y + 500, top.y + 500])
})
it('bakes one source per lit unit and respects dimming and off', () => {
  const spot = item('k-spot')
  const lamps = (power: string, brightness: string) =>
    describe(
      house,
      [{ ...spot, kitchen: { power, brightness } }],
      emptyDesign().finishes,
      true,
      { ...DAY, lamps: 1 },
      { rays: 12, spacing: 0.25 },
    ).lamps
  expect(lamps('off', '100')).toHaveLength(0)
  expect(lamps('on', '50')).toHaveLength(1)
  expect(lamps('on', '50')[0].i[0]).toBeCloseTo(lamps('on', '100')[0].i[0] / 2)
})
it('draws configured cabinets, cutouts, appliances and accents in plan and 3D', () => {
  const ids = new Set([...cabinets, ...additions.map(p => p.id), 'k-hood', 'k-splash'])
  for (const id of ids) {
    const p = productById(id)!
    for (const patch of [
      { insert: 'sink', count: '2', style: 'fluted', waterfall: 'both', back: 'bar' },
      { insert: 'hob', fuel: 'gas', zones: '5', style: 'frame', handle: 'bar' },
    ]) {
      const kitchen = configurable(id) ? { ...presetFor('Oak & Graphite', id), ...patch } : undefined
      const k = new Kit(p.w, p.d, p.h)
      drawModule(k, p, p.w, p.d, p.h, p.color, kitchen)
      expect(k.out.size, id).toBeGreaterThan(0)
      expect(parts(p, { ...p, kitchen }).length, id).toBeGreaterThan(0)
      for (const builder of k.out.values()) {
        const g = builder.build()
        expect(Number.isFinite(g.boundingSphere?.radius), id).toBe(true)
      }
    }
  }
})
