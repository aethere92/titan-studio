import type { Item, Point, Rect } from './types'

export type Poly = Point[]
export const rectPoly = (r: Rect): Poly => [
  { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.d }, { x: r.x, y: r.y + r.d },
]
export function rotate(p: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }
}
/** Local rectangle (relative to the item's centre) → polygon in the plan. */
export const placeRect = (r: Rect, item: Pick<Item, 'x' | 'y' | 'rot'>): Poly =>
  rectPoly(r).map((p) => { const q = rotate(p, item.rot); return { x: q.x + item.x, y: q.y + item.y } })

export function aabb(points: Point[]): Rect {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  const x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y }
}
export const itemBounds = (i: Pick<Item, 'x' | 'y' | 'rot' | 'w' | 'd'>) =>
  aabb(placeRect({ x: -i.w / 2, y: -i.d / 2, w: i.w, d: i.d }, i))

/** Separating axis test for convex polygons. Touching within `tol` mm is not an overlap. */
export function overlaps(a: Poly, b: Poly, tol = 1): boolean {
  for (const poly of [a, b])
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length]
      const len = Math.hypot(q.x - p.x, q.y - p.y)
      if (!len) continue
      const nx = (q.y - p.y) / len, ny = (p.x - q.x) / len
      const [a0, a1] = span(a, nx, ny), [b0, b1] = span(b, nx, ny)
      if (Math.min(a1, b1) - Math.max(a0, b0) <= tol) return false
    }
  return true
}
function span(poly: Poly, nx: number, ny: number) {
  let lo = Infinity, hi = -Infinity
  for (const p of poly) { const v = p.x * nx + p.y * ny; if (v < lo) lo = v; if (v > hi) hi = v }
  return [lo, hi]
}
/** Distance from a point to a convex polygon, 0 when inside. */
export function pointDistance(p: Point, poly: Poly): number {
  let inside = true, best = Infinity, sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    const dx = b.x - a.x, dy = b.y - a.y
    const cross = dx * (p.y - a.y) - dy * (p.x - a.x)
    if (cross) { if (sign && Math.sign(cross) !== sign) inside = false; sign = Math.sign(cross) }
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t))
  }
  return inside ? 0 : best
}

/** Angles stop at every 5°, with a stronger hold at right angles. `fine` gives single degrees. */
export function snapAngle(deg: number, fine = false) {
  const right = Math.round(deg / 90) * 90, v = fine ? Math.round(deg) : Math.abs(deg - right) < 7 ? right : Math.round(deg / 5) * 5
  return ((v % 360) + 360) % 360
}
