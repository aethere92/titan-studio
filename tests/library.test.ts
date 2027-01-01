import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { checkGlb, maxBytes } from '../src/catalog/glb'
import { customProduct, productById, registerModels } from '../src/catalog/products'
import { sanitize } from '../src/state/design'

function sample() {
  return Uint8Array.from(readFileSync('public/models/90590490.glb')).buffer
}
test('support embedded Meshopt models, reject damaged, oversized and external assets', () => {
  const bytes = sample()
  expect(() => checkGlb(bytes)).not.toThrow()
  expect(() => checkGlb(bytes.slice(0, 20))).toThrow()
  expect(() => checkGlb(new ArrayBuffer(maxBytes + 1))).toThrow()
  const view = new DataView(bytes)
  const json = new TextDecoder().decode(new Uint8Array(bytes, 20, view.getUint32(12, true)))
  const replaced = json.replace('"name":', '"uri" :')
  expect(replaced).not.toEqual(json)
  new Uint8Array(bytes, 20).set(new TextEncoder().encode(replaced))
  expect(() => checkGlb(bytes)).toThrow()
})
test('custom items survive offline restore before the library arrives', () => {
  const p = customProduct('custom-0123456789', 'Test', 700, 600, 850)
  const raw = { items: [{ product: p.id, x: 120, y: 380, w: p.w, d: p.d, h: p.h }] }
  expect(sanitize(raw).items[0]).toMatchObject(raw.items[0])
  registerModels([p])
  expect(productById(p.id)).toBe(p)
  registerModels([])
  expect(productById('custom-../invalid')).toBeUndefined()
  expect(productById('unknown')).toBeUndefined()
})
