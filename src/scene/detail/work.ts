import { DARK, INK, shade, skinOf, type Draw, type Kit } from './kit'
import { cup, smallPlant, stack } from './things'

/** Things on a desk: they stay on top whatever its height. */
function kit(k: Kit, w: number, d: number, h: number) {
  const x = w / 2; k.box(x - 400, d - 385, h, 800, 330, 3, '#5a564f', { m: 'fabric', r: 1.4 })
  k.box(x - 215, d - 250, h + 3, 430, 152, 16, '#25262a', { m: 'plastic', r: 6 }); k.image(x, d - 174, h + 19.6, 418, 140, 'keys', '#ffffff', [0, 0, 1, 1], 0, -Math.PI / 2)
  k.soft(x + 255, d - 215, h + 3, 64, 112, 38, '#2b2c30', { r: 18, crown: 6, wrinkle: 0, m: 'plastic' }); k.box(x + 285, d - 120, h + 38, 4, 22, 5, '#85888d', { m: 'metal', r: 1 })
}
export const liftdesk: Draw = (k, _p, w, d, h, color) => {
  const steel = '#e6e2da', m = skinOf(color); k.box(0, 0, h - 26, w, d, 26, color, { m, r: 5 })
  k.box(w / 2 - 110, 46, h - 0.6, 220, 34, 1.6, INK, { m: 'plastic', r: 0 }) // cable opening
  for (const x of [w * 0.17, w * 0.83]) {
    k.box(x - 36, 45, 0, 72, d - 90, 26, steel, { r: 8 }); for (const y of [75, d - 75]) k.cyl(x, y, -0 + 0, 16, 8, '#3a3a3c', { m: 'plastic' })
    k.box(x - 41, d / 2 - 31, 24, 82, 62, (h - 90) * 0.52, steel, { r: 5 }); k.box(x - 35, d / 2 - 26, 24, 70, 52, (h - 90) * 0.78, shade(steel, 0.97), { r: 4 }); k.box(x - 29, d / 2 - 21, 24, 58, 42, h - 90, shade(steel, 0.93), { r: 3 })
    k.box(x - 44, d / 2 - 58, h - 100, 88, 116, 60, steel, { r: 6 }); k.box(x - 30, 60, h - 42, 60, d - 120, 16, steel, { r: 3 })
  }
  k.box(w * 0.17, d / 2 - 28, h - 78, w * 0.66, 56, 36, shade(steel, 0.96), { r: 3 }); k.box(w * 0.3, 70, h - 105, w * 0.4, 130, 6, '#3b3c3f', { m: 'metal', r: 2 }); k.box(w * 0.3, 70, h - 105, w * 0.4, 6, 70, '#3b3c3f', { m: 'metal', r: 2 })
  k.box(w * 0.83 - 20, d - 78, h - 46, 132, 74, 20, INK, { m: 'plastic', r: 6 }); k.box(w * 0.83 + 16, d - 5, h - 42, 40, 2, 11, '#7fd0c4', { m: 'gloss', r: 0 }); for (const q of [66, 82, 98]) k.dial(w * 0.83 - 6 + q, d - 3, h - 36, 4, 3, '#cfd1d3', 'plastic')
  kit(k, w, d, h); cup(k, w * 0.2, d - 210, h, 38, '#e9e2d3'); k.box(w * 0.75, d - 300, h, 150, 205, 13, '#33413f', { m: 'plastic', r: 3 }); k.rod([w * 0.75 + 20, d - 270, h + 17], [w * 0.75 + 110, d - 150, h + 17], 4, '#b59869')
}
export const desk: Draw = (k, p, w, d, h, color) => {
  const m = skinOf(color), wood = m === 'wood', leg = wood ? shade(color, 0.95) : '#b8915f'; k.box(0, 0, h - 28, w, d, 28, color, { m, r: 6 })
  if (p.drawers) {
    const dw = Math.min(400, w * 0.34); k.box(w - dw - 24, 16, 60, dw, d - 40, h - 92, color, { m }); for (let i = 0; i < 3; i++) { const fh = (h - 100) / 3; k.box(w - dw - 22, d - 26, 64 + i * fh, dw - 4, 18, fh - 4, shade(color, 1.05), { m, r: 2 }); k.dial(w - dw / 2 - 24, d + 2, 64 + i * fh + fh / 2, 12, 18, '#a58a5c', 'metal') }
    for (const x of [w - dw, w - 48]) for (const y of [50, d - 60]) k.cyl(x, y, 0, 13, 62, leg, { m: 'wood' })
  } else k.box(60, 40, h - 98, w - 120, d - 70, 66, color, { m, r: 2 })
  for (const x of p.drawers ? [60] : [60, w - 60]) for (const y of [55, d - 60]) k.rod([x + (x < w / 2 ? -26 : 26), y + (y < d / 2 ? -14 : 14), 0], [x, y, h - 28], 12, leg, 'wood', 21)
  stack(k, 60, 40, h, 3, 180, 300); smallPlant(k, w - 130, 130, h, 230)
}
const SHELL = '#19191b'
export const screen: Draw = (k, p, w, d, h) => {
  k.box(0, d - 14, 0, w, 14, h, SHELL, { m: 'plastic', r: 4 }); k.box(w * 0.2, d - 40, h * 0.18, w * 0.6, 28, h * 0.62, SHELL, { m: 'plastic', r: 10 }); k.box(w / 2 - 50, 0, h / 2 - 50, 100, d - 36, 100, DARK, { m: 'metal', r: 4 })
  k.box(5, d - 1, 9, w - 10, 1.4, h - 14, '#0c0d0f', { m: 'gloss', r: 0 }); const s = p.slice ?? [0, 1]; k.image(w / 2, d + 0.9, h / 2 + 2, w - 12, h - 18, 'screen', '#ffffff', [s[0], 0, s[1], 1])
}
export const mount: Draw = (k, _p, w, d, h) => {
  k.box(w / 2 - 70, 0, 0, 140, d, 10, INK, { m: 'metal', r: 3 }); k.cyl(w / 2, 40, 8, 19, h - 8, INK, { m: 'metal' }); const z = h - 150; k.box(w / 2 - 34, 14, z - 14, 68, 54, 56, INK, { m: 'metal', r: 8 })
  for (const s of [-1, 1]) { k.rod([w / 2, 34, z + 12], [w / 2 + s * w * 0.27, 20, z + 12], 17, '#2e2f33', 'metal'); k.cyl(w / 2 + s * w * 0.27, 20, z - 14, 22, 52, INK, { m: 'metal' }); k.rod([w / 2 + s * w * 0.27, 20, z + 12], [w / 2 + s * (w / 2 - 14), 50, z + 12], 15, '#2e2f33', 'metal') }
}
export const monitor: Draw = (k, p, w, d, h) => {
  const z = h * 0.24, y = d * 0.62; k.soft(w * 0.3, d * 0.12, 0, w * 0.4, d * 0.8, 13, DARK, { r: 6, crown: 1, wrinkle: 0, m: 'metal' }); k.box(w / 2 - 22, d * 0.36, 10, 44, 24, h * 0.55, DARK, { m: 'metal', r: 5 })
  k.box(0, y, z, w, 14, h - z, SHELL, { m: 'plastic', r: 4 }); k.box(w * 0.22, y - 24, z + 60, w * 0.56, 26, h - z - 130, SHELL, { m: 'plastic', r: 9 }); k.box(5, y + 13, z + 10, w - 10, 1.4, h - z - 15, '#0c0d0f', { m: 'gloss', r: 0 }); k.image(w / 2, y + 15, z + (h - z) / 2 + 3, w - 12, h - z - 20, 'screen', '#ffffff', [1 / 3, 0, 2 / 3, 1]); void p
}
export const tv: Draw = (k, _p, w, d, h) => {
  k.box(w * 0.14, 0, h * 0.1, w * 0.72, d - 14, h * 0.6, '#161618', { m: 'plastic', r: 8 }); k.box(0, d - 18, 0, w, 16, h, '#222327', { m: 'metal', r: 3 }); k.box(6, d - 3, 9, w - 12, 2.6, h - 15, '#0b0d10', { m: 'gloss', r: 0 }); k.dial(w / 2, d - 1, 5, 2, 2, '#b3372c', 'gloss')
}
