import { expect, it } from 'vitest'
import { productById } from '../src/catalog/products'
import { align, alignTo, resize, fitTop, onTop } from '../src/model/editor'
import { buildHouse, roomById } from '../src/model/house'
import { autoPlace, gaps, issues, newItem } from '../src/model/placement'
import type { Item } from '../src/model/types'
import { circulation, operatingZones } from '../src/model/validation'
import { emptyDesign } from '../src/state/design'
import { pack, unpack } from '../src/state/share'
import * as S from '../src/state/store'
import { standUp, viewpoint } from '../src/state/teleport'
import { useWalker } from '../src/state/walker'
import { canStand, walkObstacles } from '../src/model/walk'

const house = buildHouse({}),
  living = roomById(house, 'living')
const make = (product: string, patch: Partial<Item> = {}): Item => ({
  ...newItem(productById(product)!),
  id: product,
  x: 5200,
  y: 2600,
  ...patch,
})
function start(...items: Item[]) {
  S.createVariant('Editor', { ...emptyDesign(), items })
  S.useStore.setState({ room: null })
}
it('fits and carries appliances on rotated, raised counters and respects locked loads', () => {
  const base = make('k-base', { rot: 90, z: 30, h: 810 }),
    machine = make('lelit-anna', { x: 4500, z: 0 })
  expect(fitTop({ ...machine, x: 5470 }, base)?.x).toBeCloseTo(5385)
  expect(fitTop({ ...machine, x: 5200, w: 620 }, base)).toBeUndefined()
  expect(onTop({ ...machine, x: 5200, rot: 90 }, base)).toBe(true)
  expect(autoPlace(productById('bambu-a1')!, living, house, [base])?.z).toBe(840)
  start(base, machine)
  S.moveItem(machine.id, 5200, 2600, 80)
  expect(S.design().items[1].z).toBe(840)
  S.patchItem(base.id, { h: 890, x: 5800 })
  expect(S.design().items[1]).toMatchObject({ z: 920, x: 5800 })
  S.patchItem(machine.id, { locked: true })
  S.translate([base.id], 100, 0)
  expect(S.design().items[0].x).toBe(5800)
  S.patchItem(machine.id, { locked: false })
  S.moveItem(machine.id, 4500, 2600, 80)
  expect(S.design().items[1].z).toBe(0)
})
it('groups survive links and paste independently into a different configuration', () => {
  const a = make('arm'),
    b = make('chair', { x: 6400 })
  start(a, b)
  S.selectMany([a.id, b.id])
  S.groupSelection(true)
  S.select(b.id)
  expect(S.useStore.getState().selection).toHaveLength(2)
  S.copySelection()
  const key = S.design().items[0].group
  S.toggleHidden(S.design().items[1])
  const loaded = unpack(pack('A', S.design())).design
  expect(loaded.items[1]).toMatchObject({ group: key, hidden: true })
  expect(issues(a, house, [{ ...a, id: 'hidden', hidden: true }])).toEqual([])
  start()
  S.pasteSelection()
  const copies = S.design().items
  expect(copies[1].group).toBe(copies[0].group)
  expect(copies[0].group).not.toBe(key)
  S.translate([copies[0].id], 50, 0)
  expect(S.design().items.map(i => i.x)).toEqual([5250, 6450])
  S.undo()
  expect(S.design().items.map(i => i.x)).toEqual([5200, 6400])
  S.undo()
  expect(S.design().items).toHaveLength(0)
})
it('spaces unequal rotated footprints by their edges', () => {
  const a = make('arm', { x: 0, w: 200 }),
    b = make('chair', { x: 400, d: 400, rot: 90 }),
    c = make('desk', { x: 1200, w: 600 })
  const m = align([[a], [b], [c]], 'x', 'space')!
  expect(m.get(b.id)!.x).toBeCloseTo(500)
  expect(m.get(a.id)!.x).toBeCloseTo(0)
  expect(m.get(c.id)!.x).toBeCloseTo(1200)
})
it('checks vertical interference for raised monitors and two-sided moving beds', () => {
  const desk = make('desk-lift'),
    screen = make('monitor-c'),
    shelf = make('k-upper', { z: 1500, h: 300 })
  const zones = operatingZones(house, [desk, screen, shelf])
  expect(zones.find(z => z.label.startsWith('Cursă'))?.conflicts).toContain(productById('k-upper')!.name)
  expect(zones.find(z => z.item === desk && z.label.startsWith('Birou'))?.conflicts).toEqual([])
  const printer = make('bambu-a1', { rot: 90 }),
    block = make('arm', { x: 5500, w: 50 })
  expect(operatingZones(house, [printer, block]).filter(z => z.conflicts.length)).toHaveLength(1)
})
it('detects an open dishwasher blocking the opposite unit, but ignores a hidden unit', () => {
  const dish = make('k-dish', { rot: 270 }),
    unit = make('k-base', { x: 6100 })
  for (const hidden of [true, false]) {
    const z = operatingZones(house, [dish, { ...unit, hidden }])[0]
    expect(z.conflicts.length > 0).toBe(!hidden)
  }
})
it('marks a roomy spot unreachable when the entrance to the living room is blocked', () => {
  const door = house.walls.flatMap(w => w.openings).find(o => o.id === 'u-living')!
  const wall = make('wardrobe', { x: living.x + living.w - 300, y: door.start + door.width / 2, rot: 90, w: 1800 })
  const level = (items: Item[]) =>
    circulation(house, items).find(r => r.x <= 5200 && r.x + r.w > 5200 && r.y <= 2600 && r.y + r.d > 2600)?.level
  expect(level([])).toBe(2)
  expect(level([wall])).toBe(0)
})
it('faces the work surface and stands up off the furniture', () => {
  const desk = make('desk-lift', { rot: 90 })
  start(desk)
  viewpoint(desk)
  expect(useWalker.getState().yaw).toBeCloseTo(Math.PI / 2)
  standUp()
  expect(canStand(useWalker.getState(), walkObstacles(house, [desk]))).toBe(true)
})

it('prefers a desk for a monitor and the floor over an unsupported placement', () => {
  const product = productById('monitor')!
  const desk = make('desk-lift'),
    night = make('night', { x: 4000 })
  expect(autoPlace(product, living, house, [night, desk])?.z).toBe(desk.h)
  expect(autoPlace(product, living, house, [])?.z).toBe(0)
})
it('moves all three mounted screens with the desk when it turns, then detaches one', () => {
  const desk = make('desk-lift')
  const screens = ['monitor-l', 'monitor-c', 'monitor-r'].map((product, k) => make(product, { x: desk.x + (k - 1) * 577 }))
  start(desk, ...screens)
  S.rotateItem(desk.id, 90)
  expect(
    S.design()
      .items.slice(1)
      .map(i => i.y),
  ).toEqual([2023, 2600, 3177])
  S.moveItem('monitor-l', 4000, 2000, 80)
  S.patchItem(desk.id, { h: 1150 })
  expect(
    S.design()
      .items.slice(1)
      .map(i => i.z),
  ).toEqual([0, 1290, 1290])
})

it('resizes proportionally until the first size limit is reached', () => {
  const box = make('speaker', { w: 400, d: 200, h: 1000 })
  expect(resize(box, 'w', 800, true)).toEqual({ w: 800, d: 400, h: 2000 })
  expect(resize(box, 'w', 4000, true)).toEqual({ w: 2000, d: 1000, h: 5000 })
  expect(resize(box, 'd', 1, false)).toEqual({ d: 10 })
})

it('aligns to a rotated support, room or selected reference', () => {
  const base = make('speaker', { id: 'base', rot: 90, w: 1000 })
  const box = make('speaker', { x: 5300, y: 2700, rot: 90, w: 200 })
  expect(alignTo(box, base, 'x', 'start')).toEqual({ x: box.x, y: base.y - 400 })
  expect(alignTo(box, living, 'x', 'center').x).toBe(Math.round(living.x + living.w / 2))
  const result = align([[box], [base]], 'x', 'center', base.id)!
  expect(result.get(box.id)?.x).toBe(base.x)
  expect(result.get(base.id)).toEqual(base)
})

it('identifies the nearest visible obstacle on the measured side', () => {
  const box = make('speaker', { w: 200 })
  const near = { ...box, id: 'near', x: box.x + 300 }
  const far = { ...box, id: 'far', x: box.x + 600 }
  const east = () => gaps(box, house, [box, far, near], box.id).find(g => g.side === 'e')
  expect(east()).toMatchObject({ dist: 100, obstacle: { id: near.id } })
  near.hidden = true
  expect(east()?.obstacle.id).toBe(far.id)
})

it('moves and deletes a whole group atomically, including hidden members', () => {
  const a = make('chair', { group: 'pair', z: 40 })
  const b = make('arm', { group: 'pair', z: 140, hidden: true })
  const other = make('speaker')
  start(a, b, other)
  S.select(a.id)
  S.translate([a.id], 0, 0, -100)
  expect(S.design().items.map(i => i.z)).toEqual([0, 100, other.z])
  S.undo()
  expect(S.design().items).toEqual([a, b, other])
  S.removeSelection()
  expect(S.design().items).toEqual([other])
  S.undo()
  expect(S.design().items).toEqual([a, b, other])
  S.select(a.id)
  S.patchItem(b.id, { locked: true })
  const original = S.design()
  S.removeSelection()
  S.translate([a.id], 0, 0, 300)
  expect(S.design()).toBe(original)
})

it('snaps only the dragged coordinate and bypasses snapping in fine mode', () => {
  const a = make('dresser', { x: 4700, y: 260, z: 15 })
  start(a)
  S.begin()
  S.moveOnAxis([a.id], 'x', 4177, false)
  expect(S.design().items[0]).toMatchObject({ x: 4140, y: 260, z: 15 })
  S.moveOnAxis([a.id], 'x', 4177, true)
  expect(S.design().items[0]).toMatchObject({ x: 4177, y: 260, z: 15 })
  S.moveOnAxis([a.id], 'y', 244, false)
  expect(S.design().items[0]).toMatchObject({ x: 4177, y: 225, z: 15 })
  S.end()
  S.undo()
  expect(S.design().items[0]).toEqual(a)
})

it('snaps the nearest group member to a neighbour and keeps the formation', () => {
  const a = make('chair', { x: 5000, w: 400, group: 'pair' })
  const b = make('arm', { x: 5500, w: 400, group: 'pair' })
  const other = make('speaker', { x: 6300, w: 400 })
  start(a, b, other)
  S.moveOnAxis([a.id, b.id], 'x', 5360, false)
  expect(S.design().items.map(i => i.x)).toEqual([5400, 5900, 6300])
})

it('snaps vertically to overlapping surfaces, excludes carried loads and respects Alt', () => {
  const base = make('k-base', { h: 810, z: 0 })
  const machine = make('lelit-anna', { z: 1000 })
  start(base, machine)
  S.moveOnAxis([machine.id], 'z', 850, false)
  expect(S.design().items[1]).toMatchObject({ x: machine.x, y: machine.y, z: 810 })
  S.begin()
  S.moveOnAxis([base.id], 'z', 120, false)
  S.moveOnAxis([base.id], 'z', 150, false)
  S.end()
  expect(S.design().items.map(i => i.z)).toEqual([150, 960])
  S.moveOnAxis([machine.id], 'z', 967, true)
  expect(S.design().items[1].z).toBe(967)
  S.moveOnAxis([base.id], 'z', 40, false)
  expect(S.design().items[0].z).toBe(0)
})
