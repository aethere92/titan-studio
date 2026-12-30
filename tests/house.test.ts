import { describe, expect, it } from 'vitest'
import { area, buildHouse, checks, roomById, wallPieces } from '../src/model/house'
import { walkObstacles, canStand } from '../src/model/walk'
import { aabb } from '../src/model/geometry'
import { dimLine, wallNames } from '../src/model/describe'
import { sketch, sketchKeys } from '../src/model/sketch'
import { cm, parseCm } from '../src/model/units'

const h = buildHouse()
const room = (id: Parameters<typeof roomById>[1]) => roomById(h, id)

describe('apartamentul din schiță', () => {
  it.each([
    ['living', 3400, 5350], ['dormitor', 3400, 3445], ['bucatarie', 2200, 2940], ['baie', 2260, 1600],
    ['hol', 1480, 3640], ['degajament', 1130, 1835], ['debara1', 650, 1785], ['debara2', 650, 1785],
  ] as const)('%s are %i × %i mm', (id, w, d) => expect([room(id).w, room(id).d]).toEqual([w, d]))

  it('suprafețele scrise pe schiță ies din geometrie', () => {
    expect(area(room('dormitor'))).toBeCloseTo(11.71, 2)
    expect(area(room('living'))).toBeCloseTo(18.19, 2)
    expect(area(room('dormitor')) + area(room('living'))).toBeCloseTo(29.9, 2)
  })
  it('toate sumele de cote se închid', () => { for (const c of checks(h)) expect(c.actual, c.label).toBe(c.expected) })
  it('balconul e exact cât camera de zi', () => {
    const b = room('balcon'), l = room('living'); expect([b.x, b.w]).toEqual([l.x, l.w]); expect(b.y).toBeGreaterThan(l.y + l.d)
  })
  it('camerele nu se suprapun cu pereții sau între ele', () => {
    const rects = [...h.rooms, ...h.walls]
    for (const r of h.rooms) for (const o of rects) {
      if (r === o) continue
      const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x), oy = Math.min(r.y + r.d, o.y + o.d) - Math.max(r.y, o.y)
      expect(ox > 0 && oy > 0, `${r.id} / ${o.id}`).toBe(false)
    }
  })
  it('golurile lasă exact lățimea lor liberă', () => {
    for (const w of h.walls) {
      const full = wallPieces(w, h.ceiling).filter((b) => b.z0 === 0 && b.z1 === h.ceiling)
      const len = full.reduce((s, b) => s + (w.axis === 'x' ? b.w : b.d), 0)
      expect(len + w.openings.reduce((s, o) => s + o.width, 0), w.id).toBe(w.axis === 'x' ? w.w : w.d)
    }
  })
  it('o cotă măsurată mută tot ce depinde de ea', () => {
    const m = buildHouse({ bedroomW: 3412 })
    expect(roomById(m, 'living').x).toBe(room('living').x + 12)
    expect(roomById(m, 'degajament').w).toBe(1142)
  })
  it('ușa de balcon e în stânga geamului, privind spre balcon', () => {
    const o = h.walls.find((w) => w.id === 'fatada-living')!.openings
    expect(o.map((x) => [x.kind, x.width])).toEqual([['window', 1600], ['balconyDoor', 800]]); expect(o[1].start).toBe(o[0].start + 1600)
  })
})
it('unitățile păstrează milimetrul', () => {
  expect(cm(3445)).toBe('344,5'); expect(parseCm('344,5')).toBe(3445); expect(parseCm('abc')).toBeNull()
  expect(aabb([{ x: 1, y: 2 }, { x: 4, y: 9 }])).toEqual({ x: 1, y: 2, w: 3, d: 7 })
})

it('fiecare dimensiune arată pe plan exact segmentul ei', () => {
  const heights = ['railH', 'ceiling', 'doorH', 'winH', 'sill']
  for (const k of sketchKeys) {
    const l = dimLine(k, h); if (heights.includes(k)) { expect(l, k).toBeNull(); continue }
    expect(Math.hypot(l![0].x - l![1].x, l![0].y - l![1].y), k).toBeCloseTo(sketch[k].mm, 3)
  }
})
it('pereții au nume după ce se află pe ei', () => {
  expect(wallNames(h, 'living')).toEqual({ n: 'Peretele exterior', e: 'Peretele cu ușa spre hol', s: 'Peretele cu fereastra', w: 'Peretele cu ușa spre degajament' })
  expect(wallNames(h, 'dormitor').s).toBe('Peretele cu fereastra')
  for (const r of h.rooms) expect(new Set(Object.values(wallNames(h, r.id))).size, r.id).toBe(4)
})

it('închide balconul la limita utilă și păstrează cota parapetului', () => {
  for (const house of [h, buildHouse({ railH: 850, balconyW: 3120 })]) {
    const b = roomById(house, 'balcon'), wall = house.walls.find(w => w.id === 'balcon-sud')!
    expect(wall.y).toBe(b.y + b.d)
    expect(wall.openings[0]).toMatchObject({ kind: 'window', start: b.x, width: b.w, sill: house.p.railH })
    const obs = walkObstacles(house, [])
    expect(canStand({ x: b.x + b.w / 2, y: b.y + b.d - 10 }, obs)).toBe(false)
    expect(canStand({ x: b.x + b.w / 2, y: b.y + b.d / 2 }, obs)).toBe(true)
  }
})
