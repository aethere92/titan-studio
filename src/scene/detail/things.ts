import { type Kit, shade, type V3 } from './kit'

/** Small things that make a room look lived in. All of them stand on z, centred on x, y. */
export function vase(k: Kit, x: number, y: number, z: number, r: number, h: number, color: string, form = 0) {
  const p: [number, number][] = form === 0 ? [[0, 0], [0.55, 0], [0.62, 0.02], [0.95, 0.26], [1, 0.45], [0.82, 0.7], [0.42, 0.86], [0.36, 0.93], [0.42, 1], [0.34, 1], [0.29, 0.92], [0.33, 0.84]]
    : form === 1 ? [[0, 0], [0.72, 0], [0.8, 0.02], [0.98, 0.5], [1, 0.96], [0.97, 1], [0.9, 1], [0.88, 0.95], [0.84, 0.3], [0, 0.12]]
    : [[0, 0], [0.5, 0], [0.55, 0.02], [0.6, 0.1], [1, 0.42], [0.86, 0.74], [0.3, 0.84], [0.24, 0.98], [0.3, 1], [0.2, 1], [0.18, 0.86]]
  k.lathe(x, y, z, p.map(([a, b]) => [a * r, b * h]), color, 'plastic')
}
export function bowl(k: Kit, x: number, y: number, z: number, r: number, color: string) { k.lathe(x, y, z, [[0, 0], [r * 0.45, 0], [r * 0.48, r * 0.07], [r * 0.86, r * 0.36], [r, r * 0.66], [r * 0.96, r * 0.68], [r * 0.8, r * 0.4], [r * 0.4, r * 0.13], [0, r * 0.1]], color, 'ceramic') }
export function cup(k: Kit, x: number, y: number, z: number, r: number, color: string) {
  const h = r * 1.9; k.lathe(x, y, z, [[0, 0], [r * 0.7, 0], [r * 0.82, r * 0.1], [r, r * 0.7], [r * 0.98, h], [r * 0.9, h], [r * 0.9, r * 0.7], [r * 0.6, r * 0.2], [0, r * 0.18]], color, 'ceramic')
  k.cyl(x, y, z + h * 0.78, r * 0.89, 1, '#4a2e1c', { m: 'gloss' })
}
/** Dry branches with small leaves. */
export function branches(k: Kit, x: number, y: number, z: number, h: number, n: number, color: string, stem = '#6b4f38') {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + k.rnd(), out = h * (0.16 + k.rnd() * 0.3), t = h * (0.75 + k.rnd() * 0.3), p = (f: number): V3 => [x + Math.cos(a) * out * f ** 1.6, y + Math.sin(a) * out * f ** 1.6, z + t * f]
    k.tube([p(0), p(0.3), p(0.65), p(1)], 1.6, stem, 'plastic')
    for (let q = 0; q < 12; q++) { const f = 0.35 + q * 0.055, s = p(f); k.leaf(...s, h * 0.085, h * 0.035, a + q * 2.4, 0.5 + k.rnd() * 0.6, 0.7, shade(color, 0.85 + k.rnd() * 0.35)) }
  }
}
export function frame(k: Kit, x: number, y: number, z: number, w: number, h: number, pic: number, wood = '#a98559') {
  k.box(x - w / 2, y, z, w, 14, h, wood, { r: 1.5 }); k.image(x, y + 14.6, z + h / 2, w - 16, h - 16, 'lacquer', '#f4f0e6'); k.image(x, y + 15.2, z + h / 2, w * 0.66, h * 0.7, 'prints', '#ffffff', [pic / 4 + 0.002, 0, (pic + 1) / 4 - 0.002, 1])
}
export function smallPlant(k: Kit, x: number, y: number, z: number, h: number, color = '#5d7352') {
  const r = h * 0.24; vase(k, x, y, z, r, h * 0.4, ['#d9cfbd', '#8f7a66', '#3e3d3a'][Math.floor(k.rnd() * 3)], 1); k.cyl(x, y, z + h * 0.34, r * 0.82, 3, '#3b2c20', { m: 'plastic' })
  for (let i = 0; i < 20; i++) k.leaf(x, y, z + h * 0.36, h * (0.32 + k.rnd() * 0.34), h * 0.13, i * 2.4, 1.45 - (i / 20) * 0.95, 0.9 + k.rnd() * 0.6, shade(color, 0.8 + k.rnd() * 0.45))
}
/** Trailing plant, for the edge of a shelf. */
export function ivy(k: Kit, x: number, y: number, z: number, h: number, room: number) {
  vase(k, x, y, z, 52, 92, '#cbbfab', 1)
  for (let s = 0; s < 9; s++) { const a = 0.35 + (s / 8) * 2.4, len = 0.35 + k.rnd() * 0.65; for (let i = 0; i < 11; i++) { const t = (i / 10) * len, px = x + Math.cos(a) * (30 + room * Math.min(1, t * 1.9)), py = y + Math.sin(a) * (30 + 46 * Math.min(1, t * 1.9)), pz = z + 95 + 38 * Math.sin(Math.min(1, t * 2) * 2.6) - h * t * t; k.leaf(px, py, pz, 34, 24, a + (i % 2 ? 0.9 : -0.9), 0.2 - t, 0.9, shade('#5b7350', 0.8 + k.rnd() * 0.5)) } }
}
export function box(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, color: string) {
  k.box(x, y, z, w, d, h * 0.78, color, { m: 'fabric', r: 4 }); k.box(x - 2, y - 2, z + h * 0.74, w + 4, d + 4, h * 0.26, shade(color, 1.1), { m: 'fabric', r: 4 }); k.box(x + w / 2 - 26, y + d, z + h * 0.3, 52, 3, 24, '#8c7a60', { m: 'metal', r: 1 }); k.box(x + w / 2 - 20, y + d + 1, z + h * 0.3 + 5, 40, 3, 14, '#f3eee2', { m: 'plastic', r: 0 })
}
export function basket(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, color = '#b08d62') {
  k.soft(x, y, z, w, d, h, color, { r: 18, crown: 0, wrinkle: 0, m: 'knit' }); k.box(x + 12, y + 12, z + h - 6, w - 24, d - 24, 7, '#3f3226', { m: 'plastic', r: 0 })
  for (let i = 1; i < 6; i++) k.tube([[x + 6, y + d + 1, z + (h * i) / 6], [x + w / 2, y + d + 4, z + (h * i) / 6], [x + w - 6, y + d + 1, z + (h * i) / 6]], 3.4, shade(color, i % 2 ? 0.8 : 1.12), 'plastic')
}
/** A run of books between two sides. Returns where it ends. */
export function row(k: Kit, x: number, end: number, back: number, z: number, room: number, depth: number, start = 0) {
  let i = start + Math.floor(k.rnd() * 48), base = Math.min(room - 25, 175 + k.rnd() * 70)
  while (x < end - 14) {
    const w = 15 + k.rnd() * 26; if (x + w > end) break
    if (k.rnd() < 0.18) base = Math.min(room - 25, 175 + k.rnd() * 80)
    const h = Math.min(room - 12, base + k.rnd() * 26), d = Math.min(depth, 125 + k.rnd() * 60); k.book(x, back + depth - d - k.rnd() * 6, z, w, d, h, i); i += 1 + Math.floor(k.rnd() * 3); x += w + 0.6
  }
  return x
}
export function stack(k: Kit, x: number, back: number, z: number, n: number, depth: number, room: number) {
  let up = z; for (let i = 0; i < n; i++) { const t = 18 + k.rnd() * 20, l = 235 - i * 12 - k.rnd() * 16, d = Math.min(depth, 165 - i * 6); if (up + t > z + room - 10) break; k.book(x + k.rnd() * 14, back + depth - d - k.rnd() * 10, up, t, d, l, Math.floor(k.rnd() * 48), true); up += t }
  return up
}
