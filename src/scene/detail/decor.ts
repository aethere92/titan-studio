import * as T from 'three'
import { BRASS, INK, shade, skinOf, type Draw, type Kit, type V3 } from './kit'
import { bowl, branches, cup, smallPlant, stack, vase } from './things'

const ring = (x: number, y: number, z: number, r: number, r2 = r, n = 24): V3[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i * 2 * Math.PI) / n) * r, y + Math.sin((i * 2 * Math.PI) / n) * r2, z])
function planter(k: Kit, w: number, d: number, h: number, color: string) {
  const r = Math.min(w, d) * 0.27, ph = Math.min(h * 0.3, r * 2); k.lathe(w / 2, d / 2, 0, [[0, 0], [r * 0.74, 0], [r * 0.8, ph * 0.04], [r * 0.98, ph * 0.8], [r, ph], [r * 0.9, ph], [r * 0.88, ph * 0.86]], color, 'plastic'); k.cyl(w / 2, d / 2, ph * 0.8, r * 0.89, 6, '#35271c', { m: 'fabric' }); return ph * 0.84
}
/** Three plants: a rubber fig, an olive tree and a bird of paradise. The size and the place decide which. */
export const plant: Draw = (k, _p, w, d, h, color) => {
  const x = w / 2, y = d / 2, R = Math.min(w, d) / 2, sort = h < 700 ? 3 : Math.floor(k.rnd() * 3)
  if (sort === 3) { const z = planter(k, w, d, h, ['#d5cab7', '#9a5c42', '#4a4a47'][Math.floor(k.rnd() * 3)]); for (let i = 0; i < 34; i++) { const t = i / 34, len = Math.min(R * 1.12, h * 0.66) * (0.6 + k.rnd() * 0.5); k.leaf(x, y, z, len, len * 0.24, i * 2.4, 1.52 - t * 0.95, 0.7 + k.rnd() * 0.8, shade(color, 0.85 + k.rnd() * 0.6), 2) } return }
  const z = planter(k, w, d, h, ['#cfc4b0', '#e4ddd0', '#55524c'][Math.floor(k.rnd() * 3)]), top = h - z
  if (sort === 0) { // fig: big glossy leaves around leaning stems
    for (let s = 0; s < 3; s++) { const a = s * 2.1 + k.rnd(), lean = R * (0.18 + s * 0.12), t = top * (0.92 - s * 0.2), at = (f: number): V3 => [x + Math.cos(a) * (12 + lean * f), y + Math.sin(a) * (12 + lean * f), z + t * f]; k.tube([at(0), at(0.35), at(0.7), at(1)], 9, '#6d5842', 'plastic'); for (let i = 0; i < 17; i++) { const f = 0.28 + (i / 17) * 0.72, len = R * (0.62 + k.rnd() * 0.3) * (1.12 - f * 0.35); k.leaf(...at(f), len, len * 0.56, i * 2.4 + s, 0.35 + f * 0.7, 0.8 + k.rnd() * 0.5, shade(color, 0.72 + k.rnd() * 0.5), 2) } }
  } else if (sort === 1) { // olive: thin trunk, airy crown
    const t = top * 0.5; k.tube([[x, y, z], [x + 12, y + 6, z + t * 0.4], [x - 10, y, z + t * 0.8], [x, y, z + t]], 15, '#8a7660', 'fabric')
    for (let b = 0; b < 26; b++) { const a = b * 2.4, e = 0.15 + k.rnd() * 1.25, l = R * (0.75 + k.rnd() * 0.35), up = (top - t) * 0.92; const at = (f: number): V3 => [x + Math.cos(a) * Math.cos(e) * l * f, y + Math.sin(a) * Math.cos(e) * l * f, z + t * 0.92 + Math.sin(e) * up * f + 26 * Math.sin(f * 3)]; k.tube([at(0), at(0.5), at(1)], 2.6, '#8a7660', 'plastic'); for (let i = 0; i < 20; i++) { const f = 0.22 + i * 0.041; k.leaf(...at(f), 48 + k.rnd() * 22, 13, a + (i % 2 ? 1 : -1) * (0.7 + k.rnd() * 0.5), e * 0.5 + k.rnd() * 0.6, 0.4, shade('#7f9172', 0.7 + k.rnd() * 0.6)) } }
  } else for (let i = 0; i < 13; i++) { // tall stalks with paddle leaves
    const a = i * 2.4 + 0.4, f = 0.55 + 0.45 * ((i * 5) % 13) / 12, st = top * 0.62 * f, out = R * (0.12 + 0.3 * k.rnd()), p: V3 = [x + Math.cos(a) * out, y + Math.sin(a) * out, z + st]; k.tube([[x + Math.cos(a) * 12, y + Math.sin(a) * 12, z], [x + Math.cos(a) * out * 0.4, y + Math.sin(a) * out * 0.4, z + st * 0.55], p], 5.5, '#7d8f5e', 'plastic'); const len = Math.min(top * 0.44, R * 1.25); k.leaf(...p, len, len * 0.36, a, 1.25, 0.95 + k.rnd() * 0.5, shade(color, 0.85 + k.rnd() * 0.5), 2)
  }
}
export const lamp: Draw = (k, _p, w, d, h, color) => {
  const x = w / 2, y = d / 2, r = w / 2, z = h - Math.min(280, h * 0.3), sh = h - z; k.cyl(x, y, 0, r * 0.62, 18, color, { m: 'metal', top: r * 0.58 }); k.cyl(x, y, 16, 9, h - 90, color, { m: 'metal' })
  k.lathe(x, y, z, [[r, 0], [r * 0.78, sh]], '#f0e2c6', 'paper', [1, d / w]); for (const [q, t] of [[r, 0], [r * 0.78, sh]]) k.tube(ring(x, y, z + t, q, (q * d) / w), 2.4, '#c9b68f', 'plastic', true); k.ball(x, y, z + sh * 0.3, 62, 62, 84, '#ffffff', 'led'); k.tube([[x + 40, y, z + 10], [x + 42, y, z - 90]], 1.2, BRASS)
}
export const pendant: Draw = (k, _p, w, d, h, color) => {
  const x = w / 2, y = d / 2, r = w / 2, s = r * 0.95; k.cyl(x, y, h - 24, 55, 24, color, { m: 'metal' }); k.cyl(x, y, s, 2.4, h - s, INK, { m: 'plastic' }); k.cyl(x, y, s - 10, 20, 46, BRASS, { m: 'metal' })
  k.lathe(x, y, 0, [[r, 0], [r * 0.985, s * 0.2], [r * 0.86, s * 0.55], [r * 0.52, s * 0.86], [18, s]], color, 'ceramic', [1, d / w]); k.lathe(x, y, 2, [[r - 6, 0], [r * 0.95, s * 0.2], [r * 0.82, s * 0.53], [r * 0.5, s * 0.82], [0, s * 0.94]], '#f3e3bf', 'paper', [1, d / w]); k.ball(x, y, s * 0.2, 88, 88, 100, '#ffffff', 'led')
}
export const lantern: Draw = (k, p, w, d, h) => {
  const x = w / 2, y = d / 2, r = w / 2, stand = p.id.endsWith('-f'), z = stand ? 80 : 0, bh = stand ? h - 80 : w * 0.88, n = Math.round(bh / 26)
  if (stand) for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.rod([x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 0], [x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, z + 34], 6, '#3a2d22', 'wood', 9) } else { k.cyl(x, y, h - 20, 48, 20, INK, { m: 'metal' }); k.cyl(x, y, bh - 6, 2.2, h - bh, INK, { m: 'plastic' }) }
  // Pleated paper: the skin dips a little between the bamboo hoops.
  const prof: [number, number][] = []; for (let i = 0; i <= n * 3; i++) { const t = i / (n * 3), a = Math.acos(1 - 2 * t), dip = 1 - 0.016 * Math.sin((i / 3) * Math.PI) ** 2; prof.push([Math.max(r * 0.16, Math.sin(a) ** 0.86 * r * dip), t * bh]) }
  k.lathe(x, y, z, prof, '#fff0d6', 'paper', [1, d / w]); for (let i = 1; i < n; i++) { const a = Math.acos(1 - (2 * i) / n), q = Math.max(r * 0.16, Math.sin(a) ** 0.86 * r) + 0.6; k.tube(ring(x, y, z + (bh * i) / n, q, (q * d) / w), 1.3, '#d4bd93', 'plastic', true) }
  for (const t of [0, bh]) k.tube(ring(x, y, z + t, r * 0.16, (r * 0.16 * d) / w, 12), 3, '#8d6c47', 'plastic', true)
}
/** Linen with soft folds that open towards the floor. */
export const curtain: Draw = (k, p, w, d, h, color, living) => {
  const n = Math.max(3, Math.round(w / 78)), s = k.rnd() * 6; k.sheet(n * 14, 26, (u, v) => {
    const a = u * n * 2 * Math.PI, deep = (d / 2 - 7) * (0.62 + 0.38 * (1 - v)) * (0.8 + 0.2 * Math.sin(u * 7 + s)), sway = Math.sin(v * 3 + u * 9 + s) * 5
    return [Math.min(w, Math.max(0, u * w + Math.sin(a * 2) * 6 * (1 - v * 0.6) + sway * (1 - v))), d / 2 + deep * Math.sin(a + 0.5 * Math.sin(v * 2.4 + u * 4 + s)), 8 + v * (h - 30)]
  }, color, (living?.veil ?? (p.id === 'l-sheer' ? 'sheer' : 'linen')) === 'sheer' ? 'sheer' : 'fabric'); k.rod([-6, d / 2, h - 10], [w + 6, d / 2, h - 10], 9, INK); for (let i = 0; i <= n; i++) k.tube(ring(0, 0, 0, 1, 1, 8).map(([a, b]): V3 => [Math.min(w - 3, Math.max(3, (i * w) / n)), d / 2 + a * 14, h - 12 + b * 14]), 2, INK, 'metal', true)
}
export const rug: Draw = (k, _p, w, d, h, color) => {
  const t = Math.max(h, 9), light = shade(color, 1.18), rows = Math.round(d / 95); k.box(0, 24, 0, w, d - 48, t, color, { m: 'knit', r: 3 })
  for (const [a, b, c, e] of [[70, 90, w - 140, 7], [70, d - 97, w - 140, 7], [70, 90, 7, d - 180], [w - 77, 90, 7, d - 180]]) k.box(a, b, t - 0.4, c, e, 1.6, shade(color, 0.76), { m: 'knit', r: 0 })
  for (let i = 1; i < rows; i++) if (i % 3 !== 0) k.box(98, 90 + (i * (d - 180)) / rows - 4, t - 0.4, w - 196, 6, 1.4, i % 3 === 1 ? light : shade(color, 0.9), { m: 'knit', r: 0 })
  for (const y of [0, d]) for (let x = 6; x < w; x += 14) k.rod([x, y ? d - 26 : 26, 3], [x + (k.rnd() - 0.5) * 7, y ? d - 1 : 1, 1.5], 1.5, shade(color, 1.1), 'fabric')
}
export const roundrug: Draw = (k, _p, w, d, h, color) => { const r = w / 2, t = Math.max(h, 9); for (let i = 12; i > 0; i--) k.cyl(r, d / 2, 0, (r * i) / 12, t + (12 - i) * 0.12, shade(color, i % 4 === 0 ? 0.86 : i % 2 ? 1.06 : 1.16), { m: 'knit' }) }
export const picture: Draw = (k, _p, w, d, h, color) => {
  const wood = '#a98559', wide = w > h * 1.15; k.box(0, 0, 0, w, d - 6, h, '#f5f1e7', { m: 'plastic', r: 0 }); for (const [x, z, a, b] of [[0, 0, w, 16], [0, h - 16, w, 16], [0, 16, 16, h - 32], [w - 16, 16, 16, h - 32]]) k.box(x, 0, z, a, d, b, wood, { m: 'wood', r: 2 })
  const n = wide ? 2 : 1, tone = parseInt(color.slice(1, 3), 16) % 4, ph = Math.min(h - 90, (w / n - 70) * 1.25), pw = ph / 1.25; for (let i = 0; i < n; i++) { const p = (tone + Math.floor(k.rnd() * 4) + i) % 4; k.image((w * (i + 0.5)) / n, d - 5, h / 2, pw, ph, 'prints', '#ffffff', [p / 4 + 0.002, 0, (p + 1) / 4 - 0.002, 1]) }
}
export const canvas: Draw = (k, _p, w, d, h) => { k.box(0, 0, 0, w, d - 6, h, '#8b7355', { m: 'wood', r: 0 }); for (const [x, z, a, b] of [[0, 0, w, 9], [0, h - 9, w, 9], [0, 9, 9, h - 18], [w - 9, 9, 9, h - 18]]) k.box(x, 0, z, a, d, b, '#b8915f', { m: 'wood', r: 1 }); k.image(w / 2, d - 5, h / 2, w - 24, h - 24, 'tide') }
export const mirror: Draw = (k, _p, w, d, h, color) => { const m = skinOf(color), t = 18; k.box(4, 0, 4, w - 8, d - 12, h - 8, '#2d2a27', { m: 'plastic', r: 0 }); for (const [x, z, a, b] of [[0, 0, w, t], [0, h - t, w, t], [0, t, t, h - 2 * t], [w - t, t, t, h - 2 * t]]) k.box(x, 0, z, a, d, b, color, { m, r: 3 }); k.image(w / 2, d - 9, h / 2, w - 2 * t + 2, h - 2 * t + 2, 'mirror', '#f2f5f4') }
export const roundmirror: Draw = (k, _p, w, d, h, color) => { const r = Math.min(w, h) / 2; k.dial(w / 2, d / 2 - 4, h / 2, r - 6, d - 10, '#2d2a27', 'plastic'); const g = new T.TorusGeometry((r - 9) / 1000, 0.009, 14, 72); k.add(g, color, skinOf(color), w / 2, d / 2, h / 2); k.dial(w / 2, d - 8, h / 2, r - 12, 3, '#f2f5f4', 'mirror') }
export const slats: Draw = (k, _p, w, d, h, color) => { k.box(0, 0, 0, w, 9, h, '#2f2a26', { m: 'fabric', r: 0 }); const n = Math.max(2, Math.round(w / 40)), s = w / n; for (let i = 0; i < n; i++) k.box(i * s + s * 0.16, 8, 0, s * 0.68, d - 8, h, shade(color, 0.93 + k.rnd() * 0.12), { m: 'wood', r: 2 }) }
export const hooks: Draw = (k, _p, w, d, h, color) => {
  const n = Math.max(6, Math.round(w / 48)), s = w / n; k.box(0, 0, 0, w, 7, h, '#2f2a26', { m: 'plastic', r: 0 }); for (let i = 0; i < n; i++) k.box(i * s + 3, 6, 0, s - 6, 14, h, shade(color, 0.94 + k.rnd() * 0.1), { m: 'wood', r: 2 }); k.box(-4, 0, h - 26, w + 8, d + 20, 22, color, { m: 'wood', r: 3 })
  const m = Math.max(3, Math.round(w / 190)); for (let i = 0; i < m; i++) { const x = ((i + 0.5) * w) / m; k.dial(x, 34, h - 170, 11, 32, INK, 'metal'); k.dial(x, 54, h - 170, 18, 10, INK, 'metal') }
  // A coat and a bag make it a place that is used.
  const coat = (x: number, z: number, cw: number, len: number, c: string) => { for (const q of [0, 1]) k.sheet(26, 22, (u, v) => { const t = u * 2 - 1, sh = 0.42 + 0.58 * Math.min(1, (1 - v) * 4.2) ** 0.5, fold = Math.sin(u * 15 + v * 2) * 9 * (1 - v * 0.7); return [x + (t * cw * sh) / 2, 26 + (q ? 46 * (1 - t * t) ** 0.5 + fold * 0.6 + 6 : 0), z - (1 - v) * len - 26 * t * t * (v > 0.85 ? 1 : 0.2)] }, c, 'fabric'); for (const e of [-1, 1]) k.tube([[x + e * cw * 0.34, 46, z - 50], [x + e * cw * 0.5, 48, z - len * 0.35], [x + e * cw * 0.47, 52, z - len * 0.7]], 34, shade(c, 0.95), 'fabric') }
  const at = (i: number) => ((i + 0.5) * w) / m; coat(at(1), h - 172, 330, Math.min(760, h - 200), '#8a7a62'); if (m > 4) coat(at(m - 1) - 34, h - 172, 270, Math.min(640, h - 220), '#59675a')
  const bx = at(m - 3 > 1 ? 2.62 : 0); k.tube([[bx - 70, 40, h - 500], [bx - 30, 46, h - 190], [bx + 30, 46, h - 190], [bx + 70, 40, h - 500]], 5, '#7a5236', 'plastic'); k.soft(bx - 120, 22, h - 780, 240, 62, 290, '#cdb48d', { r: 24, crown: 0, wrinkle: 2 })
}
export const vaseItem: Draw = (k, _p, w, d, h, color) => { vase(k, w / 2, d / 2, 0, w / 2, h * 0.62, color); branches(k, w / 2, d / 2, h * 0.6, h * 0.42, 5, '#8b9a76') }
/** Small arrangements for tables, worktops and shelves. */
export const still: Draw = (k, p, w, d, h) => {
  const c = d / 2
  if (p.id === 'still-kitchen') {
    k.box(20, 6, 0, 210, 18, Math.min(h, 330), '#b8915f', { m: 'wood', r: 8 }); k.box(120, 26, 0, 170, 16, 240, '#8a6243', { m: 'walnut', r: 7 }); k.lathe(w * 0.6, c, 0, [[0, 0], [34, 0], [36, 4], [36, 150], [30, 180], [12, 205], [11, 250], [0, 250]], '#66703f', 'gloss'); k.cyl(w * 0.6, c, 248, 10, 26, '#caa777', { m: 'wood' })
    for (let i = 0; i < 2; i++) { const x = w * 0.74 + i * 105, t = 150 - i * 36; k.cyl(x, c + i * 14, 0, 46, t, '#ece4d4', { m: 'ceramic' }); k.cyl(x, c + i * 14, t, 48, 18, '#b8915f', { m: 'wood' }); k.ball(x, c + i * 14, t + 14, 26, 26, 24, '#8a6243', 'wood') }
  } else if (p.id === 'still-tray') { k.lathe(w / 2, c, 0, [[0, 0], [w * 0.46, 0], [w * 0.5, 12], [w * 0.49, 22], [w * 0.47, 22], [w * 0.45, 9], [0, 8]], '#8a6243', 'walnut', [1, d / w]); cup(k, w * 0.3, c + d * 0.16, 9, 36, '#ece4d4'); cup(k, w * 0.52, c + d * 0.24, 9, 36, '#cbbda5'); vase(k, w * 0.62, c - d * 0.14, 9, 48, h * 0.42, '#d9cfbd', 2); branches(k, w * 0.62, c - d * 0.14, h * 0.42, h * 0.6, 4, '#8b9a76') }
  else if (p.id === 'still-bath') { for (let i = 0; i < 3; i++) k.soft(10, 10, i * 62, w - 20 - i * 14, d - 20, 62, ['#d9ccb5', '#efe8da', '#a9ae9b'][i], { r: 26, crown: 5, m: 'knit' }) }
  else { const z = stack(k, 6, 0, 0, 3, d - 8, 200); bowl(k, 128, c, z, 58, '#b9674a'); smallPlant(k, w * 0.78, c, 0, h) }
}
export const speaker: Draw = (k, _p, w, d, h) => {
  const solo = _p.id === 'speaker-solo', t = solo ? -8 : h - 412, steel = '#26282a'
  if (!solo) { for (const x of [0, w - 30]) for (const y of [0, d - 30]) k.box(x, y, 0, 30, 30, t - 24, steel, { m: 'metal', r: 2 }); k.box(-6, -6, t - 26, w + 12, d + 12, 26, '#8a6243', { m: 'walnut', r: 3 }); k.box(6, 6, t * 0.36, w - 12, d - 12, 5, steel, { m: 'metal', r: 0 }); for (let x = 20; x < w - 16; x += 22) k.box(x, 6, t * 0.36 + 4, 4, d - 12, 3, '#3b3e41', { m: 'metal', r: 0 })
  }
  const sw = 254, sx = (w - sw) / 2, sh = 400, f = d - 18; k.box(sx, d - 18 - 310, t + 8, sw, 310, sh, '#232427', { m: 'plastic', r: 9 }); k.dial(w / 2, f - 2, t + 140, 112, 10, '#111214', 'plastic'); k.tube(ring(0, 0, 0, 1, 1, 28).map(([a, b]): V3 => [w / 2 + a * 102, f + 5, t + 140 + b * 102]), 7, '#1b1c1f', 'plastic', true); k.dial(w / 2, f + 3, t + 140, 84, 4, '#2d2f33', 'plastic'); k.ball(w / 2, f - 14, t + 104, 72, 36, 72, '#1c1d20', 'plastic')
  k.box(w / 2 - 58, f - 1, t + 296, 116, 5, 74, '#141517', { m: 'plastic', r: 2 }); for (let i = 0; i < 9; i++) k.box(w / 2 - 22 + i * 5, f + 4, t + 306, 2.6, 1.6, 54, '#c79a45', { m: 'metal', r: 0 }); k.dial(sx + 24, f + 1, t + 30, 4, 3, '#7ff0c0', 'gloss')
}
export const telescope: Draw = (k, _p, w, d, h) => {
  const x = w / 2, y = d / 2, B = '#1d2a3e'; k.cyl(x, y, 12, w * 0.46, 22, '#1c1c1e', { m: 'plastic' }); k.cyl(x, y, 36, w * 0.44, 20, '#1c1c1e', { m: 'plastic' }); for (const s of [-1, 1]) { k.box(x + s * w * 0.3 - 9, y - d * 0.26, 54, 18, d * 0.52, h * 0.4, '#1c1c1e', { m: 'plastic', r: 6 }); k.dial(x + s * (w * 0.3 - 16), y, h * 0.42, 46, 26, '#c9ccd0', 'metal', true) } k.box(x - w * 0.3, y - d * 0.26, 54, w * 0.6, 18, h * 0.22, '#1c1c1e', { m: 'plastic', r: 4 })
  const a: V3 = [x, y - d * 0.16, 100], b: V3 = [x, y + d * 0.2, h - 30]; k.rod(a, b, w * 0.22, B, 'gloss'); const at = (t: number): V3 => [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; for (const [p, q] of [[0, 0.03], [0.97, 1.0], [0.46, 0.5]]) k.rod(at(p), at(q), w * 0.232, '#e9e9e6', 'plastic'); const e = at(0.88); k.rod([x + w * 0.2, e[1], e[2]], [x + w * 0.36, e[1], e[2] + 10], 24, '#c9ccd0', 'metal'); k.rod([x + w * 0.36, e[1], e[2] + 10], [x + w * 0.45, e[1], e[2] + 14], 17, '#1c1c1e', 'plastic'); const f = at(0.8), g = at(0.95); k.rod([x + w * 0.12, f[1] + d * 0.2, f[2]], [x + w * 0.12, g[1] + d * 0.2, g[2]], 17, '#1c1c1e', 'plastic')
}
export const block: Draw = (k, _p, w, d, h, color) => k.box(0, 0, 0, w, d, h, color, { r: 8 })
