import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Product } from '../../catalog/products'
import { shade } from '../../catalog/parts'
import { Builder } from '../builder'
import { coverOf, SPINES, type Skin } from '../skins'

export type V3 = [number, number, number]
export type Draw = (k: Kit, p: Product, w: number, d: number, h: number, color: string, living?: import('../../catalog/living').Living) => void
export { shade }
export const INK = '#26272a', STEEL = '#c3c6ca', BRASS = '#b59869', PORCELAIN = '#f6f4ef', LINEN = '#ece5d8', DARK = '#3a3636'
/** Repeatable random numbers: the same object looks the same every time. */
export function dice(seed: number) { let s = (Math.abs(Math.round(seed * 7919)) % 2147483646) + 1; for (let i = 0; i < 4; i++) s = (s * 16807) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

const isWood = (hex: string) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > g && g > b && r - b > 45 && r - b < 125 && g - b > 18 }
/** Wood for wooden colours, paint for the rest. */
export const skinOf = (hex: string): Skin => (isWood(hex) ? 'wood' : 'lacquer')

interface Look { grain?: 0 | 1; m?: Skin; r?: number }
/**
 * Draws an object in millimetres. x and y start at its back left corner and z at the floor; the front is at y = d.
 * Every shape goes to the material it needs, so a whole object still costs a handful of draw calls.
 */
export class Kit {
  readonly out = new Map<Skin, Builder>()
  readonly rnd: () => number
  constructor(readonly w: number, readonly d: number, readonly h: number, seed = 1) { this.rnd = dice(seed) }
  on(m: Skin) { let b = this.out.get(m); if (!b) this.out.set(m, (b = new Builder())); return b }
  /** Adds a finished geometry, given in metres around (x, y, z). `own` keeps its texture coordinates. */
  add(g: T.BufferGeometry, color: string, m: Skin, x: number, y: number, z: number, own = false, grain?:number) {
    if (own) this.on(m).raw(g, color, x - this.w / 2, z, y - this.d / 2); else this.on(m).mesh(g, color, x - this.w / 2, z, y - this.d / 2, grain ?? this.grain(g))
  }
  private grain(g: T.BufferGeometry) { g.computeBoundingBox(); const s = g.boundingBox!.getSize(new T.Vector3()); return s.x >= s.y && s.x >= s.z ? 0 : s.y >= s.z ? 1 : 2 }
  /** Board or block. Edges are slightly broken by default, because perfectly sharp ones never look real. */
  box(x: number, y: number, z: number, w: number, d: number, h: number, color: string, o: Look = {}) {
    if (w <= 0 || d <= 0 || h <= 0) return
    const m = o.m ?? skinOf(color), r = Math.min(o.r ?? 1.6, w / 2.2, d / 2.2, h / 2.2)
    if (r < 0.8) return this.on(m).box(x + w / 2 - this.w / 2, z + h / 2, y + d / 2 - this.d / 2, w, h, d, color)
    this.add(roundBox(w, h, d, r, r > 25 ? 5 : r > 6 ? 3 : 1), color, m, x + w / 2, y + d / 2, z + h / 2,false,o.grain)
  }
  /** Upright cylinder or cone, by its centre. */
  cyl(x: number, y: number, z: number, r: number, h: number, color: string, o: Look & { top?: number } = {}) {
    const n = r > 120 ? 56 : r > 30 ? 32 : r > 8 ? 18 : 10
    this.add(new T.CylinderGeometry((o.top ?? r) / 1000, r / 1000, h / 1000, n), color, o.m ?? skinOf(color), x, y, z + h / 2)
  }
  /** Disc facing the front, or the side with `side`. */
  dial(x: number, y: number, z: number, r: number, t: number, color: string, m: Skin = 'lacquer', side = false) {
    const g = new T.CylinderGeometry(r / 1000, r / 1000, t / 1000, r > 100 ? 56 : r > 20 ? 32 : 16); if (side) g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2)
    this.add(g, color, m, x, y, z)
  }
  /** Turned piece: [radius, height] from bottom to top. */
  lathe(x: number, y: number, z: number, profile: [number, number][], color: string, m: Skin = 'ceramic', stretch: [number, number] = [1, 1]) {
    const g = new T.LatheGeometry(profile.map(([r, t]) => new T.Vector2(r / 1000, t / 1000)), 40); g.scale(stretch[0], 1, stretch[1]); this.add(g, color, m, x, y, z)
  }
  /** Hollow or solid body with rounded corners, from rings [width, depth, height] as shares of w and d. `n` 2 is an ellipse, 5 almost a box. */
  vessel(x: number, y: number, z: number, w: number, d: number, rings: [number, number, number][], color: string, m: Skin = 'ceramic', n = 4, shift: number[] = []) {
    const N = 72, pos: number[] = [], idx: number[] = [], pow = (a: number) => Math.sign(a) * Math.abs(a) ** (2 / n)
    rings.forEach(([a, b, t], j) => { for (let i = 0; i < N; i++) { const q = (i * 2 * Math.PI) / N; pos.push((w * 0.5 * a * pow(Math.cos(q))) / 1000, t / 1000, (d * 0.5 * b * pow(Math.sin(q)) + (shift[j] ?? 0)) / 1000); if (j) { const k = j * N + i, l = j * N + ((i + 1) % N); idx.push(k - N, k, l, l, l - N, k - N) } } })
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.add(g, color, m, x, y, z)
  }
  /** Bent rod through points. */
  tube(points: V3[], r: number, color: string, m: Skin = 'metal', closed = false, segments = Math.min(90, points.length * 8)) {
    const p = points.map(([x, y, z]) => new T.Vector3((x - this.w / 2) / 1000, z / 1000, (y - this.d / 2) / 1000))
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(p, closed, 'catmullrom', 0.3), segments, r / 1000, r > 8 ? 12 : 7, closed), color, m, this.w / 2, this.d / 2, 0)
  }
  /** Straight round bar between two points, optionally tapered. */
  rod(a: V3, b: V3, r: number, color: string, m: Skin = 'metal', r2 = r) {
    const p = new T.Vector3((b[0] - a[0]) / 1000, (b[2] - a[2]) / 1000, (b[1] - a[1]) / 1000), g = new T.CylinderGeometry(r2 / 1000, r / 1000, p.length(), r > 12 ? 20 : 12)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), p.clone().normalize()))
    this.add(g, color, m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  }
  ball(x: number, y: number, z: number, w: number, d: number, h: number, color: string, m: Skin = 'lacquer') { this.add(new T.SphereGeometry(0.5, 32, 22).scale(w / 1000, h / 1000, d / 1000), color, m, x, y, z + h / 2) }
  /** Upholstered block: rounded, slightly domed, with fine wrinkles. */
  soft(x: number, y: number, z: number, w: number, d: number, h: number, color: string, o: { r?: number; crown?: number; m?: Skin; wrinkle?: number; tilt?: number } = {}) {
    const r = Math.min(o.r ?? 45, w / 2.05, d / 2.05, h / 2.05), g = cushion(w, h, d, r, o.crown ?? 12, o.wrinkle ?? 2.2, this.rnd() * 50)
    if (o.tilt) g.rotateX(o.tilt); this.add(g, color, o.m ?? 'fabric', x + w / 2, y + d / 2, z + h / 2)
  }
  /** Loose pillow with pinched corners. `tilt` leans it back, `turn` turns it around the vertical axis. */
  pillow(x: number, y: number, z: number, w: number, d: number, h: number, color: string, tilt = 0, turn = 0, m: Skin = 'fabric') {
    const n = 22, pos: number[] = [], idx: number[] = [], s = this.rnd() * 30
    for (const side of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, k = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))), pinch = 1 - 0.07 * (u * v) ** 2
      const f = 1 + 0.05 * Math.sin(5 * u + s) * Math.cos(4 * v + s) + 0.03 * Math.sin(13 * u * v + s)
      pos.push((u * pinch * (1 - 0.04 * (1 - v * v)) * w) / 2000 * 1.02, (side * k * f * h) / 2000, (v * pinch * d) / 2000)
    }
    const row = n + 1, half = row * row
    for (let q = 0; q < 2; q++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = q * half + j * row + i, b = a + 1, c = a + row, e = c + 1; if (q) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e) }
    let g: T.BufferGeometry = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = mergeVertices(g, 1e-5); g.computeVertexNormals()
    g.rotateX(tilt).rotateY(turn); this.add(g, color, m, x, y, z)
  }
  /** Cloth or any bent sheet: `at(u, v)` gives a point in mm for u, v in 0…1. Seen from both sides. */
  sheet(nu: number, nv: number, at: (u: number, v: number) => V3, color: string, m: Skin = 'fabric', own = false) {
    const g = new T.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i), [x, y, z] = at(u, v); p.setXYZ(i, (x - this.w / 2) / 1000, z / 1000, (y - this.d / 2) / 1000) }
    g.computeVertexNormals(); this.add(g, color, m, this.w / 2, this.d / 2, 0, own)
  }
  /** Picture facing the front. `turn` in radians around the vertical axis. */
  image(x: number, y: number, z: number, w: number, h: number, m: Skin, color = '#ffffff', u: [number, number, number, number] = [0, 0, 1, 1], turn = 0, lay = 0) {
    const g = new T.PlaneGeometry(w / 1000, h / 1000), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u[0] + uv.getX(i) * (u[2] - u[0]), u[1] + uv.getY(i) * (u[3] - u[1]))
    if (lay) g.rotateX(lay); if (turn) g.rotateY(turn); this.add(g, color, m, x, y, z, true)
  }
  /** Book standing with its spine to the front, or lying flat. x, y, z: its back left lower corner; `w` thickness, `h` height of the book. */
  book(x: number, y: number, z: number, w: number, d: number, h: number, i: number, lying = false) {
    i %= SPINES; const c = coverOf(i), [bw, bh] = lying ? [h, w] : [w, h], u0 = (i % 24) / 24 + 0.0008, u1 = u0 + 1 / 24 - 0.0016, v0 = i < 24 ? 0.5 : 0, v1 = v0 + 0.5
    this.box(x, y, z, bw, d, bh, c, { m: 'plastic', r: 0 }); if (lying) this.box(x + 3, y - 0.6, z + 3, bw - 6, d - 4, bh - 6, '#efe6d2', { m: 'plastic', r: 0 }); else this.box(x + 3, y + 2, z + 4, bw - 6, d - 8, bh - 2.5, '#efe6d2', { m: 'plastic', r: 0 })
    const g = new T.PlaneGeometry(bw / 1000, bh / 1000), uv = g.attributes.uv
    for (let k = 0; k < 4; k++) { const a = uv.getX(k), b = uv.getY(k); if (lying) uv.setXY(k, u1 + (u0 - u1) * b, v0 + (v1 - v0) * a); else uv.setXY(k, u0 + (u1 - u0) * a, v0 + (v1 - v0) * b) }
    this.add(g, '#ffffff', 'books', x + bw / 2, y + d + 0.5, z + bh / 2, true)
  }
  /** One leaf growing from a point: `yaw` where it points, `rise` how much it stands up, `droop` how far the tip bends down. */
  leaf(x: number, y: number, z: number, len: number, wide: number, yaw: number, rise: number, droop: number, color: string, form = 1) {
    const n = 7, pos: number[] = [], idx: number[] = [], cx = Math.cos(yaw), cy = Math.sin(yaw); let a = 0, up = 0
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = rise - droop * t; if (i) { a += (Math.cos(ang) * len) / n; up += (Math.sin(ang) * len) / n }
      const half = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * t ** (form === 1 ? 0.8 : 0.55))) ** (form === 1 ? 0.8 : 0.6)
      for (const s of [-1, 0, 1]) { const lift = Math.abs(s) * half * 0.28; pos.push((cx * a - cy * s * half) / 1000, (up + lift) / 1000, (cy * a + cx * s * half) / 1000) }
    }
    for (let i = 0; i < n; i++) for (const o of [0, 1]) { const q = i * 3 + o; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.add(g, color, 'leaf', x, y, z)
  }
}

/** Box with rounded edges, `n` steps per corner. Flat faces stay a single quad. */
export function roundBox(w: number, h: number, d: number, r: number, n: number) {
  const g = new T.BoxGeometry(2, 2, 2, 2 * n + 1, 2 * n + 1, 2 * n + 1), p = g.attributes.position, nor = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3()
  const inner = [w / 2 - r, h / 2 - r, d / 2 - r], step = 2 / (2 * n + 1)
  // The first n + 1 lines of the grid bend around one edge, the last n + 1 around the other.
  const map = (q: number, a: number) => { const i = Math.round((q + 1) / step); return i <= n ? -inner[a] - r * (1 - i / n) : inner[a] + (r * (i - n - 1)) / n }
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), 0), map(p.getY(i), 1), map(p.getZ(i), 2)); c.set(T.MathUtils.clamp(v.x, -inner[0], inner[0]), T.MathUtils.clamp(v.y, -inner[1], inner[1]), T.MathUtils.clamp(v.z, -inner[2], inner[2]))
    v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(nor, i); v.normalize(); nor.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x / 1000, c.y / 1000, c.z / 1000)
  }
  return g
}
function cushion(w: number, h: number, d: number, r: number, crown: number, wrinkle: number, s: number) {
  const seg = (v: number) => Math.min(20, Math.max(8, Math.round(v / 45))), nx = seg(w), ny = Math.min(8, seg(h)), nz = seg(d)
  let g: T.BufferGeometry = new T.BoxGeometry(2, 2, 2, nx, ny, nz); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4)
  const p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(), hx = w / 2, hy = h / 2, hz = d / 2
  // More points near the edges, where the shape bends.
  const ease = (t: number) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.7)
  for (let i = 0; i < p.count; i++) {
    const a = ease(p.getX(i)), b = ease(p.getY(i)), e = ease(p.getZ(i)); v.set(a * hx, b * hy, e * hz)
    c.set(T.MathUtils.clamp(v.x, r - hx, hx - r), T.MathUtils.clamp(v.y, r - hy, hy - r), T.MathUtils.clamp(v.z, r - hz, hz - r)); v.sub(c); const l = v.length(); if (l > 1e-6) v.multiplyScalar(Math.min(1, r / l)); v.add(c)
    v.y += Math.sign(b) * crown * (1 - a * a) * (1 - e * e) * Math.abs(b) - (b > 0.3 ? wrinkle * (Math.sin(v.x * 0.021 + s) * Math.cos(v.z * 0.017 + s) + 0.6 * Math.sin(v.x * 0.047 - v.z * 0.039 + s)) : 0)
    p.setXYZ(i, v.x / 1000, v.y / 1000, v.z / 1000)
  }
  g.computeVertexNormals(); return g
}
