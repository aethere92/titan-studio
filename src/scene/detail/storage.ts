import { DARK, INK, shade, skinOf, STEEL, type Draw, type Kit } from './kit'
import { basket, bowl, box, frame, ivy, row, smallPlant, stack, vase } from './things'

/** What stands on one shelf. Books most of the time, with air between them. */
function fill(k: Kit, x0: number, x1: number, back: number, z: number, room: number, depth: number, line: number, last: number) {
  const w = x1 - x0, a = x0 + 8, b = x1 - 8; if (room < 90 || w < 120) return
  const pots = ['#d9cfbd', '#8b7966', '#b9674a', '#3f4442', '#e9e3d6', '#8f9a86'], pot = () => pots[Math.floor(k.rnd() * pots.length)]
  const thing = (cx: number, r: number) => {
    const t = Math.floor(k.rnd() * 6), y = back + depth * 0.55
    if (room < 200) return bowl(k, cx, y, z, Math.min(r, 70), pot())
    if (t === 0) vase(k, cx, y, z, Math.min(r, 62), Math.min(room - 50, 205), pot()); else if (t === 1) smallPlant(k, cx, y, z, Math.min(room - 20, 210)); else if (t === 2) frame(k, cx, back + 40, z, Math.min(150, r * 1.7), Math.min(room - 40, 200), Math.floor(k.rnd() * 4))
    else if (t === 3) { bowl(k, cx, y, z, Math.min(r, 78), pot()) } else if (t === 4) vase(k, cx, y, z, Math.min(r, 58), Math.min(room - 60, 150), pot(), 2); else { k.ball(cx, y, z, 78, 78, 74, pot(), 'plastic'); k.ball(cx + 52, y + 20, z, 44, 44, 42, pot(), 'plastic') }
  }
  if (line === 0 && room > 200) { // boxes and baskets at the bottom
    if (k.rnd() < 0.5) { const n = w > 550 ? 2 : 1, bw = (w - 16 - (n - 1) * 12) / n; for (let i = 0; i < n; i++) basket(k, a + i * (bw + 12), back + 8, z, bw, depth - 16, Math.min(room - 50, 240)) }
    else { const n = w > 550 ? 3 : 1, bw = (w - 16 - (n - 1) * 8) / n; for (let i = 0; i < n; i++) box(k, a + i * (bw + 8), back + 10, z, bw, depth - 22, Math.min(room - 40, 190), ['#d8cdb9', '#b9ad98', '#8d9282'][(i + Math.floor(k.rnd() * 3)) % 3]) }
    return
  }
  const style = line === last ? 4 : Math.floor(k.rnd() * 4), narrow = w < 450
  if (narrow) { if (k.rnd() < 0.62) row(k, a, b, back, z, room, depth); else if (k.rnd() < 0.5 && room > 220) { stack(k, a + 20, back, z, 3, depth, room); thing(a + w * 0.72, 45) } else thing(x0 + w / 2, 80); return }
  if (style === 0) { row(k, a, x0 + w * (0.62 + k.rnd() * 0.12), back, z, room, depth); thing(x1 - w * 0.15, 80) }
  else if (style === 1) { const e = row(k, x0 + w * 0.42, b, back, z, room, depth); void e; stack(k, a + 10, back, z, 3, depth, room) }
  else if (style === 2) { row(k, a, x0 + w * 0.38, back, z, room, depth); thing(x0 + w * 0.52, 60); row(k, x0 + w * 0.66, b, back, z, room, depth) }
  else if (style === 3) { const top = stack(k, a + 14, back, z, 3, depth, room); if (room - (top - z) > 110) bowl(k, a + 125, back + depth * 0.55, top, 52, pot()); row(k, x0 + w * 0.5, x0 + w * 0.86, back, z, room, depth) }
  else { if (room > 230 && k.rnd() < 0.7) ivy(k, x0 + w * 0.76, back + depth * 0.6, z, 240, 70); else thing(x0 + w * 0.76, 80); row(k, a, x0 + w * 0.5, back, z, room, depth) }
}
export const shelf: Draw = (k, p, w, d, h, color) => {
  const n = p.shelves ?? Math.max(1, Math.round(h / 350)), t = 19, foot = h > 1200 ? 65 : 0, m = skinOf(color), c = color
  k.box(0, 0, 0, t, d, h, c, { m }); k.box(w - t, 0, 0, t, d, h, c, { m }); k.box(t, 2, foot, w - 2 * t, 5, h - foot, shade(c, 0.94), { m, r: 0 })
  k.box(t, 6, h - t, w - 2 * t, d - 6, t, c, { m }); if (foot) k.box(t, d - 26, 0, w - 2 * t, 16, foot, c, { m, r: 0 })
  const step = (h - t - foot) / n
  for (let i = 0; i < n; i++) { const z = foot + i * step; k.box(t, 7, z, w - 2 * t, d - 10, t, c, { m }); fill(k, t, w - t, 12, z + t, step - t, d - 30, i, n - 1) }
}

/** Slim pull bar on two posts. */
export function bar(k: Kit, x: number, y: number, z: number, len: number, up: boolean, color = INK) {
  if (up) { k.box(x - 5, y + 22, z, 10, 9, len, color, { m: 'metal', r: 3 }); for (const q of [z + 18, z + len - 26]) k.box(x - 4, y, q, 8, 24, 8, color, { m: 'metal', r: 0 }) }
  else { k.box(x - len / 2, y + 22, z - 5, len, 9, 10, color, { m: 'metal', r: 3 }); for (const q of [x - len / 2 + 14, x + len / 2 - 22]) k.box(q, y, z - 4, 8, 24, 8, color, { m: 'metal', r: 0 }) }
}
interface Fronts { drawers?: number; doors?: number; pull?: 'bar' | 'edge' | 'knob'; metal?: string; z: number; h: number; x?: number; w?: number; mirror?: boolean; frame?: boolean; upper?: boolean }
/** Doors and drawers with real gaps between them. */
export function fronts(k: Kit, d: number, color: string, o: Fronts) {
  const x = o.x ?? 0, w = o.w ?? k.w, t = 19, g = 3, m = skinOf(color), { drawers = 0, doors = 0 } = o, metal = o.metal ?? INK
  k.box(x + 4, d - 24, o.z + 4, w - 8, 4, o.h - 8, '#1d1a18', { m: 'plastic', r: 0 })
  const one = (fx: number, fz: number, fw: number, fh: number, drawer: boolean, i: number) => {
    const lip = o.pull === 'edge' ? 14 : 0
    if (o.mirror) { k.box(fx + g / 2, d - t, fz + g / 2, fw - g, t - 4, fh - g, '#d9d6cf', { r: 2 }); k.box(fx + 14, d - 5, fz + 14, fw - 28, 4, fh - 28, '#eef2f2', { m: 'mirror', r: 0 }); return }
    k.box(fx + g / 2, d - t, fz + g / 2, fw - g, t, fh - g - lip, color, { m, r: 2.2 })
    if (lip) k.box(fx + g / 2, d - t - 6, fz + fh - 16, fw - g, 5, 14, shade(color, 0.6), { m, r: 0 })
    if (o.frame && fw > 180 && fh > 180) { const b = 58; for (const [a, c, e, f] of [[0, 0, b, fh - g], [fw - g - b, 0, b, fh - g], [b, 0, fw - g - 2 * b, b], [b, fh - g - b, fw - g - 2 * b, b]]) k.box(fx + g / 2 + a, d - 1, fz + g / 2 + c, e, 6, f, color, { m, r: 1.5 }) }
    const y = o.frame ? d + 4 : d - 1
    if (o.pull === 'bar') { if (drawer) bar(k, fx + fw / 2, y, fz + fh - Math.min(45, fh / 2), Math.min(200, fw * 0.42), false, metal); else { const len = fh > 1200 ? 420 : Math.min(180, fh * 0.4); bar(k, i % 2 ? fx + 34 : fx + fw - 34, y, o.upper ? fz + 34 : fh > 1200 ? fz + fh * 0.4 : fz + fh - len - 40, len, true, metal) } }
    else if (o.pull === 'knob') { const kx = drawer ? fx + fw / 2 : i % 2 ? fx + 36 : fx + fw - 36, kz = drawer ? fz + fh / 2 : fh > 1200 ? fz + fh * 0.45 : fz + fh - 90; for (const q of drawer && fw > 700 ? [kx - fw / 4, kx + fw / 4] : [kx]) { k.dial(q, y + 8, kz, 5, 16, metal, 'metal'); k.dial(q, y + 20, kz, 14, 11, metal, 'metal') } }
  }
  const line = (n: number, z: number, h: number, drawer: boolean) => { for (let i = 0; i < n; i++) one(x + (i * w) / n, z, w / n, h, drawer, i) }
  if (drawers) {
    const cols = w > 1000 && drawers >= 4 ? 2 : 1, rows = Math.ceil(drawers / cols), part = doors ? o.h * 0.3 : o.h
    for (let i = 0; i < rows; i++) line(cols, o.z + o.h - ((i + 1) * part) / rows, part / rows, true)
    if (doors) line(doors, o.z, o.h - part, false)
  } else { const n = doors || Math.max(1, Math.round(w / 500)); line(n, o.z, o.h, o.h < (w / n) * 0.75) }
}
export const cabinet: Draw = (k, p, w, d, h, color) => {
  const wood = skinOf(color) === 'wood', low = h < 900, tall = h > 1500, leg = tall ? 60 : low ? Math.min(150, Math.max(70, h * 0.22)) : 60, m = skinOf(color), t = 20
  if (low && !tall) for (const x of [70, w - 70]) for (const y of [55, d - 60]) k.rod([x + (x < w / 2 ? -22 : 22), y + (y < d / 2 ? -14 : 14), 0], [x, y, leg], 10, wood ? shade(color, 0.82) : '#b8915f', 'wood', 16)
  else k.box(12, 20, 0, w - 24, d - 70, leg, tall ? shade(color, 0.86) : DARK, { m, r: 0 })
  k.box(0, 0, leg, t, d - 2, h - leg, color, { m }); k.box(w - t, 0, leg, t, d - 2, h - leg, color, { m }); k.box(t, 0, h - t, w - 2 * t, d - 2, t, color, { m }); k.box(t, 0, leg, w - 2 * t, d - 26, t, color, { m }); k.box(t, 0, leg + t, w - 2 * t, 8, h - leg - 2 * t, shade(color, 0.9), { m, r: 0 })
  if (p.slide) { // two leaves on two rails
    const n = p.doors ?? 2, fw = (w - 2 * t) / n + 18; k.box(t, 30, leg + t, w - 2 * t, d - 100, h - leg - 2 * t, '#2a2622', { m: 'plastic', r: 0 })
    for (let i = 0; i < n; i++) { const x = t + (i * (w - 2 * t - fw)) / Math.max(1, n - 1), y = i % 2 ? d - 26 : d - 52, zh = h - leg - 2 * t - 8; k.box(x, y, leg + t + 4, fw, 20, zh, p.mirror ? '#cfcac0' : color, { m, r: 2 }); if (p.mirror) k.box(x + 22, y + 19, leg + t + 26, fw - 44, 3, zh - 44, '#eef2f2', { m: 'mirror', r: 0 }); else for (let q = 1; q < 4; q++) k.box(x + 2, y + 19, leg + t + (zh * q) / 4, fw - 4, 2, 5, shade(color, 0.8), { m, r: 0 }); k.box(i ? x + fw - 14 : x, y - 2, leg + t + 4, 14, 26, zh, STEEL, { m: 'metal', r: 2 }) }
    return
  }
  fronts(k, d, color, { z: leg + 4, h: h - leg - (tall ? 8 : t + 2), x: tall ? 0 : t, w: tall ? w : w - 2 * t, drawers: p.drawers, doors: p.doors, mirror: p.mirror, pull: wood ? (tall ? 'bar' : 'edge') : tall ? 'bar' : 'knob', metal: wood ? INK : '#a58a5c', frame: !wood && tall })
}
/** Closed box on the wall: media bench or kitchen cabinet. */
export const upper: Draw = (k, p, w, d, h, color) => {
  const m = skinOf(color), kitchen = p.cat === 'Bucătărie'; k.box(0, 0, 0, w, d - 22, h, kitchen ? '#eeeae2' : color, { m: kitchen ? 'lacquer' : m })
  fronts(k, d, color, { z: 0, h, doors: p.doors, pull: kitchen ? undefined : 'edge', upper: true })
  if (kitchen) { k.box(14, d - 90, -5, w - 28, 22, 6, '#d9d6cf', { m: 'metal', r: 0 }); k.box(18, d - 86, -7, w - 36, 14, 3, '#ffffff', { m: 'led', r: 0 }) }
  if (p.id === 'k-hood-in') { k.box(30, 40, -10, w - 60, d - 90, 12, '#2a2b2e', { m: 'metal', r: 2 }); for (let i = 0; i < 9; i++) k.box(50, 56 + i * 22, -12, w - 100, 8, 3, '#8d9094', { m: 'metal', r: 0 }) }
}
/** Shelf with a hidden light and boxed editions, each a real box with its own spine. */
export const collect: Draw = (k, _p, w, d, h, color) => {
  k.box(0, 0, 0, w, d, 32, color, { r: 2 }); k.box(12, d - 30, -3, w - 24, 10, 4, '#ffffff', { m: 'led', r: 0 })
  const cuts = [2, 58, 115, 171, 225, 279, 332, 384, 439, 494, 550, 606], bh = Math.min(306, h - 50), bw = bh * 0.245, n = 11, gap = 4, all = n * (bw + gap); let x = (w - all) / 2
  for (let i = 0; i < n; i++) { const dy = 6 + k.rnd() * 5, bd = Math.min(d - 40, 272); k.box(x, d - bd - dy, 32, bw, bd, bh, ['#d9ccb2', '#30271f', '#2b372a', '#33465a', '#241d2b', '#4e211d', '#29252a', '#223022', '#262a33', '#2a2320', '#8f8a88'][i], { m: 'plastic', r: 2 }); k.image(x + bw / 2, d - dy + 0.6, 32 + bh / 2, bw - 1, bh - 1, 'spines', '#ffffff', [cuts[i] / 608, 0.01, (cuts[i + 1] - 3) / 608, 0.99]); x += bw + gap }
  const side = (w - all) / 2 - 20; if (side > 110) { smallPlant(k, w - side / 2 - 10, d * 0.55, 32, Math.min(210, h - 60)); vase(k, side / 2 + 10, d * 0.55, 32, Math.min(48, side * 0.4), 190, '#cbbfa8', 2) }
}
