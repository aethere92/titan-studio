import { pointDistance, rectPoly, type Poly } from './geometry'
import { openingRect, wallPieces } from './house'
import { itemPolys } from './placement'
import type { House, Item, Point } from './types'

const RADIUS = 170, STEP = 100
/** Everything a person cannot walk through. */
export function walkObstacles(house: House, items: Item[]): Poly[] {
  return [
    ...house.walls.flatMap((w) => wallPieces(w, house.ceiling)).filter((b) => b.z0 < 1700).map(rectPoly),
    ...house.walls.flatMap((w) => w.openings.filter((o) => o.id === 'u-intrare').map((o) => rectPoly(openingRect(w, o)))),
    // The sill projects 50 mm into the balcony at waist height.
    ...house.walls.filter(w => w.id === 'balcon-sud').map(w => rectPoly({ ...w, y: w.y - 50, d: w.d + 50 })),
    ...house.solids.map(rectPoly),
    ...items.filter((i) => !i.hidden && i.z < 1700 && i.z + i.h > 120).flatMap(itemPolys),
  ]
}
export const canStand = (p: Point, obs: Poly[], radius = RADIUS) => obs.every((o) => pointDistance(p, o) >= radius)

export const clearance = (p: Point, obs: Poly[]) => obs.reduce((m, o) => Math.min(m, pointDistance(p, o)), Infinity)

/**
 * One step on foot. Slides along obstacles and always allows moving away from them, so nobody can get stuck:
 * neither right next to a wall nor when furniture was dropped on top of the visitor.
 */
export function stepBy(p: Point, dx: number, dy: number, obs: Poly[]): Point {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 40)); let at = p, room = clearance(p, obs)
  for (let i = 0; i < n; i++) for (const [x, y] of [[dx / n, 0], [0, dy / n]]) {
    if (!x && !y) continue
    const q = { x: at.x + x, y: at.y + y }, c = clearance(q, obs)
    if (c >= RADIUS || c > room || room === 0) { at = q; room = c }
  }
  return at
}
/** Follows a path; `done` when it ends or when something is now in the way. */
export function follow(p: Point, path: Point[], dist: number, obs: Poly[]): { at: Point; path: Point[] } {
  let at = p
  while (path.length && dist > 0) {
    const [t] = path, d = Math.hypot(t.x - at.x, t.y - at.y)
    if (!(d > 0.5)) { path = path.slice(1); continue }
    const k = Math.min(1, dist / d), next = { x: at.x + (t.x - at.x) * k, y: at.y + (t.y - at.y) * k }
    if (clearance(next, obs) < RADIUS - 25 && clearance(next, obs) <= clearance(at, obs)) return { at, path: [] }
    // A partial segment uses the entire frame budget. Recomputing d * k
    // can leave a positive remainder too small to advance the next step.
    if (dist < d) return { at: next, path }
    at = t
    path = path.slice(1)
    dist -= d
  }
  return { at, path }
}
function clear(a: Point, b: Point, obs: Poly[]) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 40)
  for (let i = 1; i <= n; i++) if (!canStand({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }, obs)) return false
  return true
}
/** Shortest walk on a 10 cm grid, simplified to straight segments. Empty when unreachable. */
export function route(from: Point, to: Point, house: House, obs: Poly[]): Point[] {
  if (!canStand(to, obs)) return []
  if (clear(from, to, obs)) return [to]
  const { bounds: b } = house, cols = Math.ceil(b.w / STEP) + 1, rows = Math.ceil(b.d / STEP) + 1
  const pt = (k: number): Point => ({ x: b.x + (k % cols) * STEP, y: b.y + Math.floor(k / cols) * STEP })
  const free = new Map<number, boolean>()
  const ok = (k: number) => { let v = free.get(k); if (v === undefined) free.set(k, (v = canStand(pt(k), obs))); return v }
  const start: number[] = []
  const cx = Math.round((from.x - b.x) / STEP), cy = Math.round((from.y - b.y) / STEP)
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const k = cx + i + (cy + j) * cols
    if (cx + i >= 0 && cx + i < cols && cy + j >= 0 && cy + j < rows && ok(k)) start.push(k)
  }
  const prev = new Map<number, number>(start.map((k) => [k, -1])), queue = [...start]
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], p = pt(k)
    if (Math.hypot(p.x - to.x, p.y - to.y) < STEP * 1.5 && clear(p, to, obs)) {
      const path = [to]; for (let n = k; n !== -1; n = prev.get(n)!) path.unshift(pt(n))
      const out: Point[] = []; let at = from
      for (let i = 0; i < path.length;) { let j = i; while (j + 1 < path.length && clear(at, path[j + 1], obs)) j++; at = path[j]; out.push(at); i = j + 1 }
      return out
    }
    const x = k % cols, y = Math.floor(k / cols)
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + i, ny = y + j, n = nx + ny * cols
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || prev.has(n) || !ok(n)) continue
      prev.set(n, k); queue.push(n)
    }
  }
  return []
}
