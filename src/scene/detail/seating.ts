import { chaiseWidth } from '../../catalog/products'
import { DARK, INK, shade, skinOf, type Draw, type Kit } from './kit'

const welt = (k: Kit, x: number, y: number, z: number, w: number, d: number, color: string) => k.tube([[x + 26, y, z], [x + w - 26, y, z], [x + w, y + 26, z], [x + w, y + d - 26, z], [x + w - 26, y + d, z], [x + 26, y + d, z], [x, y + d - 26, z], [x, y + 26, z]], 3.2, shade(color, 0.86), 'fabric', true)
export const sofa: Draw = (k, p, w, d, h, color, living) => {
  const m = living?.textile ?? 'fabric'
  const main = p.short ?? d, seat = Math.min(p.seat ?? 440, h - 150), one = p.kind === 'armchair', arm = Math.min(w * 0.2, p.arm ?? (one ? 110 : 150)), back = Math.min(230, main * 0.27), leg = Math.min(p.leg ?? 90, seat - 200)
  const armH = Math.min(h - 90, seat + 170), n = p.seats ?? 2, inner = w - 2 * arm, chaise = p.kind === 'corner' ? chaiseWidth(p, w) : 0, left = !!p.left, c = color, pad = shade(c, 1.06)
  const foot = (x: number, y: number) => k.rod([x, y, 0], [x, y, leg + 20], 13, living?.feet === 'black' ? INK : living?.feet === 'dark' ? '#573925' : '#a67c4f', living?.feet === 'black' ? 'metal' : 'wood', 19)
  for (const [x, y] of [[70, 70], [w - 70, 70], [70, (chaise && left ? d : main) - 80], [w - 70, (chaise && !left ? d : main) - 80], ...(chaise ? [[left ? chaise - 60 : w - chaise + 60, d - 80]] : [])]) foot(x, y)
  k.soft(6, 6, leg, w - 12, main - 22, seat - leg - 118, shade(c, 0.95), { m, r: 24, crown: 0, wrinkle: 0.6 }); if (chaise) k.soft(left ? 6 : w - chaise + 6, main - 80, leg, chaise - 12, d - main + 64, seat - leg - 118, shade(c, 0.95), { m, r: 24, crown: 0, wrinkle: 0.6 })
  k.soft(4, 0, leg, w - 8, back * 0.62, h - leg - 70, c, { m, r: 46, crown: 4 })
  const side = (x: number, len: number) => { k.soft(x, 0, leg, arm, len, armH - leg, c, { m, r: Math.min(60, arm * 0.42), crown: 8 }); welt(k, x + 8, 10, leg + 26, arm - 16, len - 20, c) }
  side(0, chaise && left ? main * 0.98 : main); side(w - arm, chaise && !left ? main * 0.98 : main)
  for (let i = 0; i < n; i++) {
    const cw = inner / n, long = chaise && i === (left ? 0 : n - 1), x = arm + i * cw, len = (long ? d : main) - back + 6
    k.soft(x + 3, back - 16, seat - 135, cw - 6, len, 135, pad, { m, r: 42, crown: 16, wrinkle: 3 }); welt(k, x + 8, back - 8, seat - 62, cw - 16, len - 12, pad)
    k.soft(x + 8, back - 95, seat - 16, cw - 16, 185, h - seat + 6, pad, { m, r: 66, crown: 6, wrinkle: 4, tilt: -0.13 })
  }
  // Loose cushions and a folded blanket.
  const accent = ['#8b9480', '#b9674a', '#d9c9a9', '#5d6f73', '#efe7d6']
  if (!one && w > 1500) {
    const a = Math.floor(k.rnd() * 5), s = Math.min(440, h - seat + 90), y = back + 92, z = seat + s * 0.43
    const cushions = living?.pillows === 'olive' ? ['#778158', '#b56040', '#e4d6bb']
      : living?.pillows === 'cognac' ? ['#bb7447', '#f2e7cd', '#97603f']
      : [accent[a], accent[(a + 2) % 5], accent[(a + 4) % 5]]
    if (living?.pillows !== 'none') {
      k.pillow(arm + 210, y, z, s, s, 165, cushions[0], Math.PI / 2 - 0.36, 0.3)
      k.pillow(w - arm - 215, y, z, s, s, 165, cushions[1], Math.PI / 2 - 0.36, -0.34, 'knit')
      k.pillow(w - arm - 470, y + 26, z - 40, s * 1.05, s * 0.66, 130, cushions[2], Math.PI / 2 - 0.42, -0.08)
    }
    if (living?.throw === 'none') return
    const bx = left || !chaise ? w - arm * 0.5 : arm * 0.5, bw = Math.min(arm + 60, 230)
    for (let q = 0; q < 2; q++) k.sheet(8, 40, (u, v) => { const t = v * 2 - 1, over = Math.abs(t), px = bx + t * (arm / 2 + 14), drop = Math.max(0, over - 0.62) / 0.38; return [bx + Math.sign(t) * Math.min(Math.abs(px - bx) * 1.4, arm / 2 + 9 + q * 4), main * 0.44 + (u - 0.5) * (330 - q * 24) + 3 * Math.sin(v * 9 + u * 7), armH + 12 + q * 5 + 2 * Math.sin(u * 19) - drop * (250 + (t < 0 ? 60 : 0) - q * 30)] }, living?.throw === 'ivory' ? '#f3eddb' : living?.throw === 'olive' ? '#777957' : q ? '#cdbb9c' : '#e2d5bd', 'knit')
    void bw
  } else if (one) k.pillow(w / 2, back + 80, seat + 150, Math.min(400, inner), 300, 130, accent[Math.floor(k.rnd() * 5)], Math.PI / 2 - 0.36, 0.06, 'knit')
}
export const chair: Draw = (k, _p, w, d, h, color) => {
  if (h > 1000) { // office chair
    const c = h > 1150 ? 'plastic' : 'fabric', s = 460
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, r = Math.min(w, d) * 0.44; k.rod([w / 2, d / 2, 92], [w / 2 + Math.cos(a) * r, d / 2 + Math.sin(a) * r, 62], 20, INK, 'plastic', 12); k.dial(w / 2 + Math.cos(a) * r, d / 2 + Math.sin(a) * r, 28, 27, 24, '#1a1a1c', 'plastic', i % 2 === 0) }
    k.cyl(w / 2, d / 2, 70, 27, 170, INK, { m: 'plastic' }); k.cyl(w / 2, d / 2, 230, 14, 160, '#c3c6ca', { m: 'chrome' }); k.box(w / 2 - 110, d / 2 - 110, s - 95, 220, 200, 34, INK, { m: 'plastic', r: 8 })
    k.soft(50, 90, s - 62, w - 100, d - 130, 72, color, { r: 34, crown: 8 }); k.soft(70, 34, s + 90, w - 140, 66, h - s - 110, color, { r: 32, crown: 0, m: c === 'plastic' ? 'knit' : 'fabric', tilt: -0.08 })
    k.tube([[w / 2, 120, s - 70], [w / 2, 34, s], [w / 2, 22, s + 160], [w / 2, 30, s + 260]], 15, INK, 'plastic')
    for (const x of [30, w - 78]) { k.tube([[x + 24, d * 0.6, s - 60], [x + (x < 99 ? 8 : 40), d * 0.58, s + 60], [x + 24, d * 0.55, s + 190]], 12, INK, 'plastic'); k.box(x, d * 0.32, s + 190, 48, 250, 26, INK, { m: 'plastic', r: 11 }) }
    return
  }
  const m = skinOf(color), s = Math.min(460, h * 0.55), leg = shade(color, 0.93)
  for (const x of [38, w - 38]) { k.rod([x + (x < w / 2 ? -14 : 14), d - 30, 0], [x, d - 60, s - 20], 10, leg, m, 17); k.tube([[x + (x < w / 2 ? -12 : 12), 16, 0], [x, 46, s - 20], [x + (x < w / 2 ? 6 : -6), 34, s + 160], [x + (x < w / 2 ? 14 : -14), 12, h - 40]], 14, leg, m) }
  for (const y of [d - 58, 50]) k.rod([44, y, s - 46], [w - 44, y, s - 46], 9, leg, m); for (const x of [40, w - 40]) k.rod([x, 48, s - 60], [x, d - 58, s - 60], 9, leg, m)
  k.soft(16, 34, s - 26, w - 32, d - 46, 28, color, { r: 13, crown: -5, wrinkle: 0, m }); k.soft(24, 52, s, w - 48, d - 78, 24, '#e4dac7', { r: 11, crown: 6, m: 'fabric' })
  k.sheet(18, 5, (u, v) => { const t = u * 2 - 1; return [w / 2 + t * (w / 2 - 22), 2 + 26 * t * t, h - 150 + v * 146 - 20 * t * t * (v > 0.5 ? 1 : -0.6)] }, color, m); k.sheet(18, 5, (u, v) => { const t = u * 2 - 1; return [w / 2 + t * (w / 2 - 22), 16 + 26 * t * t, h - 150 + v * 146 - 20 * t * t * (v > 0.5 ? 1 : -0.6)] }, color, m)
}
export const stool: Draw = (k, _p, w, d, h, color) => {
  if (h < 430) { k.soft(4, 4, 14, w - 8, d - 8, h - 14, color, { r: Math.min(w, d) * 0.3, crown: 14, wrinkle: 3, m: 'knit' }); for (let i = 1; i < 3; i++) k.tube(Array.from({ length: 16 }, (_, q) => { const a = q * 0.3927, e = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r = (0.5 / e ** 0.72) * (w - 6) * 0.995; return [w / 2 + Math.cos(a) * r, d / 2 + Math.sin(a) * r * (d / w), (h * i) / 3] }), 4, shade(color, 0.82), 'fabric', true); return }
  const m = skinOf(color); k.lathe(w / 2, d / 2, h - 34, [[0, 0], [w * 0.44, 0], [w * 0.49, 8], [w * 0.5, 22], [w * 0.48, 32], [w * 0.4, 33], [0, 27]], color, m)
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; k.rod([w / 2 + Math.cos(a) * w * 0.43, d / 2 + Math.sin(a) * d * 0.43, 0], [w / 2 + Math.cos(a) * w * 0.3, d / 2 + Math.sin(a) * d * 0.3, h - 30], 10, shade(color, 0.92), m, 16) }
  k.tube(Array.from({ length: 12 }, (_, i) => [w / 2 + Math.cos(i * 0.5236) * w * 0.37, d / 2 + Math.sin(i * 0.5236) * d * 0.37, h * 0.42]), 7, shade(color, 0.9), m, true)
}
export const table: Draw = (k, p, w, d, h, color) => {
  const m = skinOf(color), bench = p.type === 'Bancă', t = h < 500 ? 34 : 28, leg = m === 'wood' ? shade(color, 0.96) : '#b8915f', lm = 'wood', o = Math.min(70, d * 0.18)
  k.box(0, 0, h - t, w, d, t, color, { m, r: 9 }); k.box(o + 20, o + 10, h - t - 62, w - 2 * o - 40, 20, 62, leg, { m: lm }); k.box(o + 20, d - o - 30, h - t - 62, w - 2 * o - 40, 20, 62, leg, { m: lm }); for (const x of [o + 10, w - o - 30]) k.box(x, o + 20, h - t - 62, 20, d - 2 * o - 40, 62, leg, { m: lm })
  for (const x of [o, w - o]) for (const y of [o, d - o]) k.rod([x + (x < w / 2 ? -o * 0.45 : o * 0.45), y + (y < d / 2 ? -o * 0.4 : o * 0.4), 0], [x, y, h - t], h < 500 ? 13 : 15, leg, lm, h < 500 ? 21 : 26)
  if (bench) k.soft(20, 14, h - 2, w - 40, d - 28, 34, '#ddd2bd', { r: 15, crown: 7 })
}
export const round: Draw = (k, _p, w, d, h, color) => {
  const m = skinOf(color), r = w / 2; k.lathe(r, d / 2, h - 34, [[0, 0], [r * 0.9, 0], [r * 0.97, 7], [r, 18], [r, 27], [r - 5, 34], [0, 34]], color, m, [1, d / w])
  if (h < 500) { k.lathe(r, d / 2, 0, [[0, 0], [r * 0.56, 0], [r * 0.58, 10], [r * 0.44, h * 0.4], [r * 0.46, h * 0.7], [r * 0.6, h - 34]], shade(color, 0.94), m, [1, d / w]); for (let i = 0; i < 40; i++) { const a = (i * Math.PI) / 20; k.rod([r + Math.cos(a) * r * 0.575, d / 2 + Math.sin(a) * r * 0.575 * (d / w), 6], [r + Math.cos(a) * r * 0.6, d / 2 + Math.sin(a) * r * 0.6 * (d / w), h - 36], 9, shade(color, 0.97), m) } }
  else { k.lathe(r, d / 2, 0, [[0, 0], [r * 0.62, 0], [r * 0.62, 12], [r * 0.3, 40], [46, 90], [36, h * 0.5], [52, h - 60], [r * 0.45, h - 34]], m === 'wood' ? shade(color, 0.94) : '#eeebe4', m === 'wood' ? m : 'lacquer') }
  void DARK
}
