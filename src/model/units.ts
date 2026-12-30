const nf = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** Millimetres shown as centimetres; one decimal keeps full millimetre precision. */
export const cm = (mm: number) => nf.format(Math.round(mm) / 10)
export const m2 = (v: number) => nf2.format(v) + ' m²'
export const dims = (o: { w: number; d: number; h?: number }) =>
  [o.w, o.d, o.h].filter((v) => v !== undefined).map((v) => cm(v!)).join(' × ') + ' cm'
/** Accepts "344,5" or "344.5" centimetres. */
export function parseCm(text: string): number | null {
  const v = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(v) ? Math.round(v * 10) : null
}
