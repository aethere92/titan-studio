import { expect, it } from 'vitest'
import { products } from '../src/catalog/products'
import { draws, Kit } from '../src/scene/detail'

it('formele detaliate rămân în gabaritul declarat', () => {
  const out: string[] = [], heavy: string[] = []
  for (const p of products) {
    const k = new Kit(p.w, p.d, p.h, 3); draws[p.kind](k, p, p.w, p.d, p.h, p.color)
    let n = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    for (const [, b] of k.out) { const a = b.build().attributes.position; n += a.count / 3; for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) { const v = a.getComponent(i, c) * 1000; if (!Number.isFinite(v)) throw new Error(p.id); lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v) } }
    const over = [-lo[0] - p.w / 2, hi[0] - p.w / 2, -lo[2] - p.d / 2, hi[2] - p.d / 2, -lo[1]].map(Math.round), top = Math.round(hi[1] - p.h)
    // Handles, taps and hanging things may pass the box a little; what stands on top is free.
    if (over.slice(0, 4).some((v) => v > 45) || over[4] > 14 || top < -Math.max(90, p.h * 0.18)) out.push(`${p.id} (${p.kind}) ${over} sus ${top}`)
    if (n > 60000) heavy.push(`${p.id} ${n}`)
  }
  expect(out).toEqual([]); expect(heavy).toEqual([])
}, 60000)
