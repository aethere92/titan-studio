const assert = require('node:assert/strict')
const build = require('esbuild').buildSync({
  stdin: {
    contents:
      "export {retail,retailModel,footprint} from './src/catalog/retail.js';export {Box3,Vector3} from 'three'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
})
const lib = {}
new Function('module', build.outputFiles[0].text)(lib)
const { retail, retailModel, footprint, Box3, Vector3 } = lib.exports
assert.equal(new Set(retail.map((p) => p.id)).size, retail.length)
assert.equal(new Set(retail.map((p) => p.url)).size, retail.length)
let wrong = 0
for (const p of retail) {
  const g = retailModel(p),
    b = new Box3().setFromObject(g, true),
    s = b.getSize(new Vector3())
  const diff = Math.max(
    Math.abs(s.x - p.w),
    Math.abs(s.y - p.h),
    Math.abs(s.z - p.d),
    Math.abs(b.min.y),
  )
  if (!(diff < 0.001)) {
    console.log(
      p.name,
      p.w,
      p.h,
      p.d,
      s.toArray().map((n) => n.toFixed(3)),
    )
    wrong++
  }
  const parts = footprint(p)
  assert.equal(parts.length, p.short ? 2 : 1)
  for (const part of parts)
    assert(
      part.x >= 0 &&
        part.z >= 0 &&
        part.w > 0 &&
        part.d > 0 &&
        part.x + part.w <= p.w + 0.0001 &&
        part.z + part.d <= p.d + 0.0001,
    )
}
console.log(retail.length, 'products', wrong, 'mismatches')
assert.equal(wrong, 0)
