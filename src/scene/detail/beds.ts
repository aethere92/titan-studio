import { shade, skinOf, type Draw, type Kit } from './kit'

/** Mattress, sheet, duvet with folds, pillows and a blanket. `z` is the top of the slats. */
export function bedding(k: Kit, x0: number, y0: number, w: number, len: number, z: number, cover: string, accent: string) {
  const top = z + 190, rnd = k.rnd() * 9; k.soft(x0, y0, z, w, len, 190, '#f2ede3', { r: 40, crown: 6, wrinkle: 1 })
  const cx = x0 + w / 2, drape = (from: number, to: number, side: number, lift: number, color: string, m: 'fabric' | 'knit', foot: boolean, amp: number) => k.sheet(84, 72, (u, v) => {
    const t = u * 2 - 1, half = w / 2 + 6, reach = half + side, s = Math.abs(t) * reach, over = Math.max(0, s - half + 26), y = from + v * (to - from), end = foot ? Math.max(0, y - (y0 + len - 24)) : 0
    const fold = amp * (Math.sin(t * 9 + v * 5 + rnd) * 0.5 + Math.sin(v * 17 - t * 11 + rnd) * 0.32 + Math.sin(t * 27 + v * 9) * 0.18), hang = over > 26 ? 1 : over / 26
    const bend = (o: number) => (o < 26 ? (o * o) / 60 : 11 + (o - 26))
    const px = Math.sign(t) * Math.min(s, half + 4 + hang * (7 + 7 * Math.sin(y * 0.024 + rnd) * Math.min(1, over / 120)))
    return [cx + px, Math.min(y, y0 + len + 6 + (end > 0 ? 6 * Math.sin(px * 0.03) : 0)), top + lift + fold * (1 - hang * 0.7) - bend(over) - bend(end) - (v < 0.04 ? (0.04 - v) * 700 : 0)]
  }, color, m)
  drape(y0 + len * 0.3, y0 + len + 160, 170, 40, cover, 'fabric', true, 17); drape(y0 + len * 0.3 + 6, y0 + len * 0.3 + 190, 172, 58, shade(cover, 1.35), 'fabric', false, 12)
  drape(y0 + len * 0.72, y0 + len * 0.72 + 400, 215, 74, accent, 'knit', false, 13)
  const n = w > 1250 ? 2 : 1, pw = Math.min(720, (w - 40) / n)
  for (let i = 0; i < n; i++) { const x = x0 + (w * (i + 0.5)) / n, turn = (i ? -1 : 1) * 0.05; k.pillow(x, y0 + 200, top + 80, pw, 480, 190, '#faf8f3', 0.5, turn); k.pillow(x + (i ? -14 : 14), y0 + 330, top + 126, pw * 0.94, 450, 175, shade(cover, 1.25), 0.78, turn * 1.6) }
  k.pillow(cx, y0 + 470, top + 118, Math.min(620, w * 0.5), 320, 140, accent, 1.02, 0.03, 'knit')
}
const accents = ['#8b9480', '#b77a58', '#6f7f86', '#a8906c']
export const bed: Draw = (k, p, w, d, h, color) => {
  const m = skinOf(color), low = p.id === 'bed-low', side = low ? 70 : 28, z = low ? 215 : 290, upholstered = m !== 'wood'
  if (upholstered) k.soft(0, 0, 30, w, 95, h - 30, color, { r: 32, crown: 0, wrinkle: 1 }); else { k.box(0, 0, 0, w, 34, h, color, { m, r: 9 }); k.box(24, 32, h - 240, w - 48, 10, 200, shade(color, 1.05), { m, r: 3 }) }
  if (low) { k.box(0, 34, 110, w, d - 34, 46, color, { m, r: 10 }); k.box(150, 130, 0, w - 300, d - 330, 112, shade(color, 0.72), { m, r: 3 }) } // floating platform
  else { const f = upholstered ? 'fabric' : m; for (const x of [0, w - 28]) k.box(x, 34, 90, 28, d - 34, 230, color, { m: f, r: 5 }); k.box(0, d - 28, 90, w, 28, 230, color, { m: f, r: 5 }); for (const x of [45, w - 45]) for (const y of [90, d - 60]) k.cyl(x, y, 0, 17, 95, '#a67c4f', { m: 'wood', top: 24 }); k.box(28, 40, 200, w - 56, d - 70, 70, '#6d5b48', { r: 0 }) }
  bedding(k, side, upholstered ? 100 : 48, w - 2 * side, d - (upholstered ? 100 : 48) - (low ? 80 : 34), z - (low ? 60 : 30), low ? '#d9d2c4' : ['#cfc8ba', '#b9c0b5', '#d6cbb9'][Math.floor(k.rnd() * 3)], accents[Math.floor(k.rnd() * 4)])
}
/** For the detailed frame that comes without bedding. */
export const bedCover: Draw = (k, _p, w, d) => bedding(k, 45, 80, w - 90, d - 130, 270, '#cfd1c8', '#8b9480')
