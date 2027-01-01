import { BRASS, INK, shade, skinOf, STEEL, type Draw, type Kit, type V3 } from './kit'
import { fronts } from './storage'
import { cup } from './things'

const TOP = '#ddd5c8', BLACK = '#1b1c1e'
function base(k: Kit, w: number, d: number, h: number, color: string, top = true) {
  k.box(0, 0, 0, w, d - 62, 98, '#2a2623', { m: 'plastic', r: 0 }); for (const x of [0, w - 18]) k.box(x, 0, 98, 18, d - 22, h - 136, '#eeeae2', { r: 0 }); k.box(18, 0, 98, w - 36, d - 22, 18, '#eeeae2', { r: 0 }); k.box(18, 0, 116, w - 36, 8, h - 156, '#e4dfd5', { r: 0 })
  if (top) k.box(0, 0, h - 38, w, d + 10, 38, TOP, { m: 'stone', r: 0 })
  void color
}
export const kitchen: Draw = (k, p, w, d, h, color) => { base(k, w, d, h, color); fronts(k, d, color, { z: 102, h: h - 142, drawers: p.drawers, doors: p.doors, pull: 'bar', metal: skinOf(color) === 'wood' ? INK : BRASS }) }
export const kitchensink: Draw = (k, p, w, d, h, color) => {
  base(k, w, d, h, color, false); fronts(k, d, color, { z: 102, h: h - 142, drawers: p.drawers, doors: p.doors, pull: 'bar', metal: skinOf(color) === 'wood' ? INK : BRASS })
  const x0 = w * 0.12, x1 = w * 0.88, y0 = d * 0.2, y1 = d * 0.84, z = h - 38, deep = 185
  k.box(0, 0, z, w, y0, 38, TOP, { m: 'stone', r: 0 }); k.box(0, y1, z, w, d + 10 - y1, 38, TOP, { m: 'stone', r: 0 }); k.box(0, y0, z, x0, y1 - y0, 38, TOP, { m: 'stone', r: 0 }); k.box(x1, y0, z, w - x1, y1 - y0, 38, TOP, { m: 'stone', r: 0 })
  const c = '#34363a'; k.box(x0, y0, h - deep, x1 - x0, y1 - y0, 6, c, { m: 'plastic', r: 0 }); for (const [a, b, e, f] of [[x0, y0, 7, y1 - y0], [x1 - 7, y0, 7, y1 - y0], [x0, y0, x1 - x0, 7], [x0, y1 - 7, x1 - x0, 7]]) k.box(a, b, h - deep, e, f, deep + 1.5, c, { m: 'plastic', r: 1 })
  k.cyl(w / 2, (y0 + y1) / 2, h - deep + 6, 42, 3, STEEL, { m: 'chrome' }); k.cyl(w / 2, (y0 + y1) / 2, h - deep + 9, 24, 2, '#6b6f73', { m: 'metal' })
  const y = d * 0.11, x = w / 2; k.cyl(x, y, h, 26, 9, BLACK, { m: 'metal' }); k.cyl(x, y, h + 8, 19, 82, BLACK, { m: 'metal' }); k.tube([[x, y, h + 80], [x, y, h + 260], [x, y + 45, h + 335], [x, y + 125, h + 345], [x, y + 185, h + 290], [x, y + 190, h + 225]], 11, BLACK, 'metal'); k.cyl(x, y + 190, h + 205, 14, 26, BLACK, { m: 'metal' }); k.rod([x + 16, y, h + 60], [x + 72, y - 4, h + 88], 6, BLACK, 'metal')
  k.cyl(w * 0.9, y + 6, h, 29, 128, '#7b5a3e', { m: 'gloss' }); k.cyl(w * 0.9, y + 6, h + 32, 29.6, 58, '#efe7d6', { m: 'plastic' }); k.cyl(w * 0.9, y + 6, h + 128, 12, 26, BLACK, { m: 'plastic' }); k.box(w * 0.9 - 6, y + 4, h + 150, 12, 40, 7, BLACK, { m: 'plastic', r: 2 })
}
function hob(k: Kit, w: number, d: number, h: number) {
  k.box(18, 50, h - 0.5, w - 36, d - 105, 6, '#0e0f11', { m: 'gloss', r: 2 }); for (const [x, y, r] of [[0.29, 0.3, 82], [0.71, 0.3, 98], [0.29, 0.64, 98], [0.71, 0.64, 82]]) { const c = Array.from({ length: 24 }, (_, i): V3 => [w * x + Math.cos(i * 0.2618) * r, d * y + Math.sin(i * 0.2618) * r, h + 5.8]); k.tube(c, 0.9, '#85878a', 'plastic', true) }
  for (let i = 0; i < 9; i++) k.box(w * 0.3 + i * w * 0.05, d - 78, h + 5.3, 11, 5, 0.6, '#b9bbbd', { m: 'plastic', r: 0 })
}
export function ovenDoor(k: Kit, x: number, w: number, y: number, z: number, h: number, trim='#1a1b1d') {
  k.box(x, y, z, w, 22, h, trim, { m: 'metal', r: 4 }); k.box(x + 6, y + 21, z + 6, w - 12, 2.4, h - 102, '#0d0e10', { m: 'gloss', r: 1 }); k.box(x + 60, y + 23, z + 50, w - 120, 0.8, h - 215, '#2a1d12', { m: 'gloss', r: 0 })
  k.box(x + 6, y + 21, z + h - 90, w - 12, 2.4, 84, '#17181a', { m: 'gloss', r: 1 }); for (const q of [0.16, 0.84]) { k.dial(x + w * q, y + 34, z + h - 48, 21, 24, STEEL, 'metal'); k.box(x + w * q - 1.5, y + 46, z + h - 46, 3, 1, 17, INK, { m: 'plastic', r: 0 }) } k.box(x + w / 2 - 48, y + 23.6, z + h - 64, 96, 0.8, 30, '#8fd6df', { m: 'gloss', r: 0 }); k.box(x + w / 2 - 42, y + 24, z + h - 58, 84, 0.8, 18, '#12303a', { m: 'gloss', r: 0 })
  k.box(x + 40, y + 50, z + h - 124, w - 80, 13, 13, STEEL, { m: 'metal', r: 5 }); for (const q of [x + 58, x + w - 70]) k.box(q, y + 20, z + h - 123, 12, 34, 11, STEEL, { m: 'metal', r: 2 })
}
export const oven: Draw = (k, _p, w, d, h, color) => {
  base(k, w, d, h, color); k.box(1.5, d - 19, 102, w - 3, 19, 148, color, { r: 2.2 }); ovenDoor(k, 2, w - 4, d - 22, 256, h - 300); hob(k, w, d, h)
}
export const stove: Draw = (k, _p, w, d, h, color) => {
  k.box(0, 0, 0, w, d - 24, h, color, { r: 3 }); k.box(3, d - 24, 8, w - 6, 20, 118, shade(color, 1.05), { m: 'metal', r: 3 }); ovenDoor(k, 3, w - 6, d - 26, 132, h - 140); k.box(0, 0, h, w, d - 4, 5, '#1c1d1f', { m: 'gloss', r: 1 })
  for (const [x, y, r] of [[0.27, 0.27, 48], [0.73, 0.27, 38], [0.27, 0.7, 38], [0.73, 0.7, 58]]) { k.cyl(w * x, d * y, h + 5, r, 10, '#3f4145', { m: 'metal' }); k.cyl(w * x, d * y, h + 15, r * 0.7, 6, '#141416', { m: 'plastic' }); for (let i = 0; i < 4; i++) { const a = i * 1.5708; k.rod([w * x + Math.cos(a) * r * 0.5, d * y + Math.sin(a) * r * 0.5, h + 27], [w * x + Math.cos(a) * (r + 52), d * y + Math.sin(a) * (r + 52), h + 27], 5, '#161618', 'metal'); k.rod([w * x + Math.cos(a) * (r + 50), d * y + Math.sin(a) * (r + 50), h + 4], [w * x + Math.cos(a) * (r + 50), d * y + Math.sin(a) * (r + 50), h + 28], 5, '#161618', 'metal') } }
}
export const fridge: Draw = (k, _p, w, d, h, color) => {
  const cut = h * 0.37; k.box(0, 0, 20, w, d - 66, h - 20, shade(color, 0.85), { m: 'metal', r: 4 }); k.box(20, 40, 0, w - 40, d - 120, 24, BLACK, { m: 'plastic', r: 0 })
  for (const [z, t] of [[28, cut - 32], [cut + 4, h - cut - 6]]) k.box(1, d - 62, z, w - 2, 60, t, color, { m: 'metal', r: 9 })
  k.box(1, d - 58, cut - 6, w - 2, 40, 12, BLACK, { m: 'plastic', r: 0 }); for (const [z, l] of [[cut + 90, 520], [cut - 390, 300]]) { k.box(34, d + 6, z, 15, 13, l, shade(color, 1.35), { m: 'metal', r: 5 }); for (const q of [z + 18, z + l - 34]) k.box(36, d - 6, q, 11, 16, 16, shade(color, 1.2), { m: 'metal', r: 1 }) }
  k.box(w / 2 - 28, d - 2.5, h * 0.68, 56, 1.6, 150, '#0e0f11', { m: 'gloss', r: 0 }); k.box(w / 2 - 14, d - 0.8, h * 0.68 + 105, 28, 0.8, 14, '#bfe5ea', { m: 'gloss', r: 0 })
}
export const hood: Draw = (k, _p, w, d, h, color) => {
  k.vessel(w / 2, d / 2, 0, w, d, [[0, 0, 0], [1, 1, 0], [1, 1, 48], [0.52, 0.56, 150]], color, 'metal', 14, [0, 0, 0, -d * 0.2]); k.box(w * 0.26, 0, 130, w * 0.48, d * 0.56, h - 130, color, { m: 'metal', r: 3 })
  for (let i = 0; i < 2; i++) k.box(30 + (i * (w - 60)) / 2, 40, -3, (w - 70) / 2, d - 90, 4, '#8e9195', { m: 'metal', r: 0 }); for (const x of [0.25, 0.75]) k.cyl(w * x, d - 32, -5, 20, 4, '#ffffff', { m: 'led' }); for (let i = 0; i < 4; i++) k.dial(w / 2 - 36 + i * 24, d, 24, 7, 4, '#3d4044', 'metal')
}
/** Hand-glazed tiles, each with its own shade. */
export const panel: Draw = (k, p, w, d, h, color) => {
  k.box(0, 0, 0, w, d * 0.5, h, shade(color, 0.82), { m: 'plastic', r: 0 }); if (p.id !== 'k-splash' && w * h > 3e6) return k.box(0, 0, 0, w, d, h, color, { m: 'stone' })
  const cw = w / Math.round(w / 66), ch = h / Math.max(1, Math.round(h / 180)); for (let y = 0; y < h - 5; y += ch) for (let x = 0; x < w - 5; x += cw) k.box(x + 1.2, d * 0.3, y + 1.2, cw - 2.4, d * 0.7, ch - 2.4, shade(color, 0.96 + k.rnd() * 0.16), { m: 'ceramic', r: 1.8 })
}
export const espresso: Draw = (k, _p, w, d, h, color) => {
  const G = _p.id==='k-retro'?color:'#2b2c2d', C = '#dfe3e2', S = '#bcbfc0', x = w / 2, u = Math.min(w / 292, d / 364), y = d / 2, Z = h / 345
  const b = (cx: number, cz: number, cy: number, bw: number, bh: number, bd: number, c: string, m: 'metal' | 'chrome' | 'plastic', r = 3) => k.box(x + (cx - bw / 2) * u, y + (cy - bd / 2) * u, (cz - bh / 2) * Z, bw * u, bd * u, bh * Z, c, { m, r })
  for (const q of [-110, 110]) for (const t of [-130, 130]) k.cyl(x + q * u, y + t * u, 0, 15, 18, '#101210', { m: 'plastic' })
  b(0, 36, 0, 284, 42, 356, G, 'metal', 12); b(0, 59, 84, 262, 8, 176, S, 'metal'); for (let i = 0; i < 18; i++) b(-119 + i * 14, 64, 84, 6, 2, 150, '#17181a', 'plastic', 0)
  b(0, 178, -92, 276, 290, 166, G, 'metal', 18); b(0, 150, -8, 240, 178, 6, S, 'metal'); b(0, 282, 32, 292, 112, 216, G, 'metal', 16); b(0, 283, 142, 272, 88, 7, S, 'metal'); b(0, 341, -26, 266, 7, 276, C, 'chrome'); for (let i = 0; i < 9; i++) b(0, 346, -130 + i * 25, 220, 3, 5, '#1b1c1e', 'plastic', 0)
  const f = y + 148 * u; k.dial(x, f, 285 * Z, 36, 10, C, 'chrome'); k.dial(x, f + 6, 285 * Z, 30, 3, '#fbf4e6', 'plastic'); k.rod([x, f + 9, 285 * Z], [x - 15, f + 9, 299 * Z], 1.4, '#a33a2a'); for (const q of [-95, -58, 58, 95]) k.dial(x + q * u, f + 2, 285 * Z, 12, 11, C, 'chrome')
  k.cyl(x - 20 * u, y + 82 * u, 190 * Z, 47 * u, 40 * Z, C, { m: 'chrome' }); k.cyl(x - 20 * u, y + 82 * u, 170 * Z, 36 * u, 20 * Z, S, { m: 'metal' }); k.rod([x - 20 * u, y + 110 * u, 196 * Z], [x - 95 * u, y + 158 * u, 192 * Z], 13, '#774425', 'walnut', 17)
  k.tube([[x + 100 * u, y + 76 * u, 226 * Z], [x + 116 * u, y + 92 * u, 186 * Z], [x + 132 * u, y + 124 * u, 160 * Z], [x + 132 * u, y + 136 * u, 92 * Z]], 4.5, C, 'chrome'); cup(k, x - 20 * u, y + 82 * u, 66 * Z, 34 * u, '#f3ebdc')
}
