import { beforeEach, describe, expect, it } from 'vitest'
import { equipment } from '../src/catalog/products'
import { floors, paints } from '../src/model/finishes'
import { buildHouse } from '../src/model/house'
import { roomAt } from '../src/model/house'
import { emptyDesign, sanitize } from '../src/state/design'
import { covers, isCurrent, setupById, setups, withSetup } from '../src/state/setups'
import { issues } from '../src/model/placement'
import { exampleDesign, sketchDesign } from '../src/state/seed'
import { decode, encode } from '../src/state/share'
import * as S from '../src/state/store'

const strip = (d: ReturnType<typeof exampleDesign>) => ({ ...d, items: d.items.map(({ id: _, ...i }) => i) })
describe('partajare', () => {
  it('linkul păstrează varianta exact', async () => {
    const d = exampleDesign(); d.house = { ceiling: 2553 }; d.items[0].color = '#112233'
    const code = await encode('Șezlong & țesături', d), back = await decode(code)
    expect(back.name).toBe('Șezlong & țesături'); expect(strip(back.design)).toEqual(strip(d))
    expect(code.length).toBeLessThan(2600)
  })
  it('respinge sau curăță date străine', async () => {
    await expect(decode('zzzz')).rejects.toThrow()
    const bad = exampleDesign() as unknown as { items: unknown[]; house: unknown }
    bad.items = [{ product: '__proto__', x: 1, y: 1 }, { product: 'arm', x: 1e9, y: 0 }, { product: 'arm', x: 10, y: 10, rot: -90, color: 'url(x)' }]
    bad.house = { livingW: -4, evil: 3 }
    const { design } = await decode(await encode('x', bad as never))
    expect(design.house).toEqual({}); expect(design.items).toHaveLength(1); expect(design.items[0].rot).toBe(270); expect(design.items[0].color).toBeUndefined()
  })
})
it.each([['schiță', sketchDesign], ['exemplu', exampleDesign]])('varianta inițială „%s” nu are conflicte', (_, make) => {
  const d = make(), h = buildHouse()
  expect(d.items.flatMap((i) => issues(i, h, d.items, i.id).map((x) => `${i.product}@${i.x},${i.y}: ${x.text}`))).toEqual([])
})
it.each(setups.map((s) => [s.name, s] as const))('amenajarea „%s” încape fără conflicte', (_, s) => {
  const h = buildHouse(), d = withSetup(emptyDesign(), s)
  expect(d.items.flatMap((i) => issues(i, h, d.items, i.id).map((x) => `${i.product}@${i.x},${i.y}: ${x.text}`))).toEqual([])
  expect(new Set(d.items.map((i) => roomAt(h, i.x, i.y)?.id))).toEqual(new Set(covers(s))); expect(isCurrent(d, s)).toBe(true)
})
it('amenajările folosesc ce există deja în casă', () => {
  for (const s of setups) {
    const has = (p: string) => s.rows.filter((r) => r[0] === p).length
    if (s.room === 'living') { expect(['tv-77', 'desk-lift', 'monitor-l', 'monitor-c', 'monitor-r', 'm-office'].map(has), s.id).toEqual([1, 1, 1, 1, 1, 1]); expect(s.rows.filter((r) => /billy|i-s59182201/.test(r[0])).length, s.id).toBeGreaterThan(1) }
    if (s.room === 'dormitor') expect(has('tv-55'), s.id).toBe(1)
    if (s.room === 'baie') expect(has('washer-lg'), s.id).toBe(1)
  }
})
it('o amenajare schimbă doar camera ei și ține cont de casa măsurată', () => {
  const d = { ...exampleDesign(), house: { livingW: 3420 } }, next = withSetup(d, setupById('l-cinema')), h = buildHouse(d.house)
  const other = (x: { items: typeof d.items }) => x.items.filter((i) => roomAt(h, i.x, i.y)?.id === 'dormitor'); expect(other(next)).toEqual(other(d))
  expect(next.items.find((i) => i.product === 'i-s59182201')!.x).toBe(6820); expect(next.items.some((i) => i.product === 'sofa-low')).toBe(false)
})
describe('istoric', () => {
  beforeEach(() => { S.openVariant('exemplu') })
  it('un gest = un pas de undo', () => {
    const it0 = S.design().items[0], n = S.useStore.getState().past.length
    S.begin(); S.moveItem(it0.id, 800, 800, 0); S.moveItem(it0.id, 900, 900, 0); S.end()
    expect(S.useStore.getState().past.length).toBe(n + 1); S.undo(); expect(S.design().items[0]).toEqual(it0); S.redo(); expect(S.design().items[0].x).not.toBe(it0.x); S.undo()
  })
  it('derularea rapidă peste un câmp = un pas de undo', () => {
    const i = S.design().items[0], n = S.useStore.getState().past.length
    for (let k = 1; k < 9; k++) S.nudge(() => S.patchItem(i.id, { x: i.x + k * 10 }))
    S.undo(); expect(S.design().items[0]).toEqual(i); expect(S.useStore.getState().past.length).toBe(n)
  })
  it('vopsirea unui perete, a tuturor și revenirea', () => {
    S.paint('living', 'n', 'lut'); expect(S.design().finishes.living.sides).toEqual({ w: 'nisip', n: 'lut' })
    S.paint('living', 'n', null); expect(S.design().finishes.living.sides).toEqual({ w: 'nisip' })
    S.paint('living', 'walls', 'gri'); expect(S.design().finishes.living).toEqual({ floor: 'spic', walls: 'gri', sides: undefined }); for (let k = 0; k < 3; k++) S.undo()
  })
  it('variantele vechi cu perete de accent se deschid', () => {
    const d = exampleDesign() as never as { finishes: { living: unknown } }; d.finishes.living = { floor: 'nuc', walls: 'alb', accent: { side: 'w', color: 'petrol' } }
    expect(sanitize(d).finishes.living).toEqual({ floor: 'nuc', walls: 'alb', sides: { w: 'petrol' } })
  })
  it('varianta primită nu se poate modifica înainte de salvare', () => {
    const d = exampleDesign(); S.receive({ name: 'a', design: d }); S.removeItem(d.items[0].id); expect(S.design()).toBe(d); S.receive(null)
  })
  it('cotele măsurate se aplică tuturor variantelor', () => {
    S.setDimension('ceiling', 2580); expect(S.useStore.getState().variants.every((v) => v.design.house.ceiling === 2580)).toBe(true); S.setDimension('ceiling', null)
  })
})

it('păstrează aparatele și plăcile de format mare la partajare', async () => {
  const d = sanitize({ items: equipment.map((p, i) => ({ product: p.id, x: 4000, y: 30 + i * 500 })) })
  d.finishes.baie = { floor: 'gresie-concept', walls: 'perete-calacatta', sides: { n: 'placi-olive-bar' } }
  const back = await decode(await encode('Nou', d))
  expect(back.design.items.map(i => i.product)).toEqual(equipment.map(p => p.id))
  expect(back.design.finishes).toEqual(d.finishes)
  for (const options of [floors, paints]) expect(new Set(options.map(f => f.id)).size).toBe(options.length)
  expect(paints.find(p => p.id === 'perete-calacatta')?.tile).toMatchObject({ width: 1200, height: 2400 })
})
