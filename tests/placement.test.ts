import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { productById, products } from '../src/catalog/products'
import { setups, withSetup } from '../src/state/setups'
import { exampleDesign } from '../src/state/seed'
import { parts } from '../src/catalog/parts'
import { buildHouse, roomById } from '../src/model/house'
import { autoPlace, gaps, issues, lookPoint, newItem, placeNear, snap } from '../src/model/placement'
import { canStand, clearance, follow, route, stepBy, walkObstacles } from '../src/model/walk'
import type { Item } from '../src/model/types'

const h = buildHouse()
const mk = (id: string, x: number, y: number, rot = 0): Item => ({ id: 't' + x, ...newItem(productById(id)!), x, y, rot })

describe('așezare', () => {
  it('se lipește de perete la milimetru', () => {
    const s = mk('dresser', 3540 + 600 + 37, 260)
    const p = snap(s, h, [], s.id, 80)
    expect(p).toEqual({ x: 4140, y: 225 })
    expect(gaps({ ...s, ...p }, h, []).filter((g) => 'wn'.includes(g.side)).map((g) => g.dist)).toEqual([0, 0])
  })
  it('distanțele stânga + dreapta + lățime = lățimea camerei', () => {
    const s = mk('dresser', 5000, 4000), g = gaps(s, h, [])
    expect(g.find((x) => x.side === 'w')!.dist + g.find((x) => x.side === 'e')!.dist + s.w).toBe(3400)
  })
  it('semnalează pereți, obiecte și uși', () => {
    expect(issues(mk('dresser', 3500, 3000), h, []).map((i) => i.kind)).toContain('wall')
    expect(issues(mk('dresser', 5000, 4000), h, [mk('arm', 5100, 4000)]).map((i) => i.kind)).toEqual(['item'])
    expect(issues(mk('shoes', 6500, 2500), h, []).map((i) => i.kind)).toContain('door')
    expect(issues(mk('rug', 5200, 3800), h, [mk('arm', 5100, 4000)])).toEqual([])
  })
  it('așezarea automată nu produce conflicte', () => {
    const items: Item[] = []
    for (const id of ['sofa-3', 'media', 'coffee', 'shelf-80', 'rug']) {
      const at = autoPlace(productById(id)!, roomById(h, 'living'), h, items)
      expect(at, id).not.toBeNull(); expect(issues(at!, h, items)).toEqual([]); items.push({ id, ...at! })
    }
    expect(autoPlace(productById('bed-180')!, roomById(h, 'debara1'), h, [])).toBeNull()
  })
})
it('toate modelele rămân în gabaritul declarat', () => {
  expect(new Set(products.map((p) => p.id)).size).toBe(products.length)
  for (const p of products) for (const q of parts(p)) {
    const tol = 12
    expect(Math.abs(q.x) + q.w / 2, p.id + ' x').toBeLessThanOrEqual(p.w / 2 + tol)
    expect(Math.abs(q.y) + q.d / 2, p.id + ' y').toBeLessThanOrEqual(p.d / 2 + tol)
  }
})
it('fețele vizibile nu se suprapun în același plan (fără pâlpâire)', () => {
  const bad: string[] = []
  for (const p of products.filter((q) => !q.brand)) {
    const b = parts(p).filter((q) => q.shape === 'box' && !q.glass && (q.r ?? 0) < 12)
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const [q, o] = [b[i], b[j]]; if (q.color === o.color) continue
      const ox = Math.min(q.x + q.w / 2, o.x + o.w / 2) - Math.max(q.x - q.w / 2, o.x - o.w / 2), oy = Math.min(q.y + q.d / 2, o.y + o.d / 2) - Math.max(q.y - q.d / 2, o.y - o.d / 2), oz = Math.min(q.z + q.h, o.z + o.h) - Math.max(q.z, o.z)
      if (Math.abs(q.z + q.h - o.z - o.h) < 0.5 && ox > 5 && oy > 5) bad.push(`${p.id} sus`)
      if (Math.abs(q.y + q.d / 2 - o.y - o.d / 2) < 0.5 && ox > 5 && oz > 5) bad.push(`${p.id} față`)
    }
  }
  expect([...new Set(bad)]).toEqual([])
})
describe('tur', () => {
  const obs = walkObstacles(h, [])
  it('din hol se ajunge în fiecare cameră', () => {
    const from = { x: 7800, y: 900 }; expect(canStand(from, obs)).toBe(true)
    for (const r of h.rooms.filter((r) => r.id !== 'balcon')) expect(route(from, { x: r.x + r.w / 2, y: r.y + r.d / 2 }, h, obs).length, r.id).toBeGreaterThan(0)
  })
  it('vizitatorul nu rămâne niciodată blocat', () => {
    const o = walkObstacles(h, exampleDesign().items); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let p = { x: 7800, y: 900 }
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * 6.283, d = 20 + rnd() * 300; p = stepBy(p, Math.cos(a) * d, Math.sin(a) * d, o)
      expect(clearance(p, o)).toBeGreaterThan(0)
      if (i % 50 === 0) expect(Array.from({ length: 16 }, (_, k) => stepBy(p, Math.cos(k * 0.3927) * 30, Math.sin(k * 0.3927) * 30, o)).some((q) => Math.hypot(q.x - p.x, q.y - p.y) > 5)).toBe(true)
    }
    // Furniture dropped on the visitor: walking out still works.
    const on = walkObstacles(h, [mk('wardrobe-3', 5200, 3000)]); let q = { x: 5200, y: 3000 }; for (let i = 0; i < 40; i++) q = stepBy(q, 0, 40, on)
    expect(canStand(q, on)).toBe(true)
  })
  it('un drum se termină mereu, chiar dacă îl blochează o mobilă', () => {
    const from = { x: 7800, y: 900 }; let path = route(from, { x: 1700, y: 3000 }, h, obs), at = from
    expect(path.length).toBeGreaterThan(0)
    const later = walkObstacles(h, [mk('wardrobe-3', 5200, 2400)])
    let n = 0; while (path.length && n++ < 2000) ({ at, path } = follow(at, path, 35, n > 40 ? later : obs))
    expect(n).toBeLessThan(2000)
  })
  it('în fiecare amenajare se poate merge din hol în toate camerele', () => {
    const from = { x: 7900, y: 3300 }, inner = h.rooms.filter((r) => !['debara1', 'debara2'].includes(r.id))
    for (const s of setups) {
      const o = walkObstacles(h, withSetup(exampleDesign(), s).items)
      const ok = new Map<string, boolean>(), b = h.bounds
      for (let x = Math.ceil(b.x / 100) * 100; x < b.x + b.w; x += 100) for (let y = 100; y < b.y + b.d; y += 100) ok.set(`${x},${y}`, canStand({ x, y }, o))
      const seen = new Set([`${from.x},${from.y}`]), queue = [[from.x, from.y]]
      for (const [x, y] of queue) for (const [i, j] of [[100, 0], [-100, 0], [0, 100], [0, -100]]) { const k = `${x + i},${y + j}`; if (ok.get(k) && !seen.has(k)) { seen.add(k); queue.push([x + i, y + j]) } }
      for (const r of inner) {
        const inside = [...ok].filter(([k, v]) => { const [x, y] = k.split(',').map(Number); return v && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.d }).map(([k]) => k)
        expect(inside.filter((k) => seen.has(k)).length / Math.max(1, inside.length), `${s.id}: ${r.id}`).toBeGreaterThan(0.8)
      }
    }
  }, 60000)
})
it('fiecare produs are imagine în catalog (npm run thumbs)', () => {
  for (const p of products) expect(existsSync(`public/thumbs/${p.id}.webp`), p.id).toBe(true)
})

it('a partial walking step consumes the frame even when its size rounds down to zero', () => {
  const start = { x: 0, y: 0 }, path = [{ x: 100, y: 0 }, { x: 100, y: 100 }]
  expect(follow(start, path, Number.MIN_VALUE, [])).toEqual({ at: start, path })
  expect(follow(start, path, 100, [])).toEqual({ at: path[0], path: [path[1]] })
  expect(follow(start, path, 125, [])).toEqual({ at: { x: 100, y: 25 }, path: [path[1]] })
})

describe('adăugare în direcția privirii', () => {
  const eye = { x: 5200, y: 1700, z: 1600, pitch: -Math.PI / 4, yaw: 0 }
  const room = roomById(h, 'living')
  it('urmărește privirea și se oprește la peretele camerei', () => {
    expect(lookPoint(h, eye, false).point.y).toBeCloseTo(3300)
    const left = lookPoint(h, { ...eye, yaw: Math.PI / 2, pitch: 0 }, false)
    expect(left.room?.id).toBe('living')
    expect(left.point.x).toBeCloseTo(room.x)
    const hit = placeNear(productById('arm')!, room, h, [], left.point)!
    expect(hit.x).toBeGreaterThan(room.x)
    expect(issues(hit,h,[])).toEqual([])
  })
  it('păstrează ținta liberă și ocolește o piesă existentă', () => {
    const target = { x: 5100, y: 3300 }
    const p = productById('arm')!
    const first = placeNear(p,room,h,[],target)!
    expect(first).toMatchObject(target)
    const items = [{...first,id:'a'}]
    const next = placeNear(p,room,h,items,target)!
    expect(issues(next,h,items)).toEqual([])
    expect(Math.hypot(next.x-target.x,next.y-target.y)).toBeLessThan(1500)
  })
  it('în zbor deasupra pereților țintește camera de sub privire', () => {
    const bedroom = roomById(h,'dormitor')
    const point = {x:bedroom.x+bedroom.w/2,y:bedroom.y+bedroom.d/2}
    const z = h.ceiling+800
    const gaze = lookPoint(h,{x:5200,y:point.y,z,yaw:Math.PI/2,pitch:-Math.atan(z/(5200-point.x))},true)
    expect(gaze.room?.id).toBe('dormitor')
    expect(gaze.point.x).toBeCloseTo(point.x)
  })
})
