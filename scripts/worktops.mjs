// Generate seamless, neutral grain maps for the 3D surfaces and matching material swatches.
// Each tile spans 1.6 m by 0.8 m. The catalog supplies the final wood tones.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage()
  for (const [name, rows, contrast, variation, seed] of [
    ['walnut', 9, 1.05, 36, 619],
    ['honey', 20, 0.84, 42, 115],
    ['pale', 5, 0.62, 14, 314],
  ]) {
    const data = await page.evaluate(
      ({ name, rows, contrast, variation, seed }) => {
        const w = 1024,
          h = 512,
          canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const g = canvas.getContext('2d'),
          image = g.createImageData(w, h)
        const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        const noise = Float32Array.from({ length: 65536 }, () => random() - 0.5)
        const smooth = t => t * t * (3 - 2 * t)
        function band(x, y, n, m) {
          const u = x * n,
            v = y * m,
            a = Math.floor(u),
            b = Math.floor(v)
          const sx = smooth(u - a),
            sy = smooth(v - b)
          const at = (i, j) => noise[((((i % n) + n) % n) + (((j % m) + m) % m) * 257) % noise.length]
          return (at(a, b) * (1 - sx) + at(a + 1, b) * sx) * (1 - sy) + (at(a, b + 1) * (1 - sx) + at(a + 1, b + 1) * sx) * sy
        }
        const boards = Array.from({ length: rows }, () => ({
          start: random(),
          pieces: Array.from({ length: name === 'honey' ? 4 : 1 }, () => ({ offset: random(), tone: random() * variation })),
        }))
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const y = j / h,
              row = boards[Math.floor(y * rows)],
              pos = ((i / w + row.start) % 1) * row.pieces.length
            const piece = row.pieces[Math.floor(pos)],
              x = i / w + piece.offset
            const curve = y + 0.025 * band(x, y, 3, 7) + 0.006 * band(x, y, 8, 19) + 0.0015 * band(x, y, 14, 68)
            const rings = curve * 98 + band(x, curve, 4, 36)
            const grain = 20 * band(x, curve, 8, 152) + 15 * band(x, curve, 40, 360) + 32 * band(x, curve, 4, 42)
            const pores = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * rings), 5)
            const tone = 253 - piece.tone + contrast * (grain - 18 * pores + 12 * (random() - 0.5))
            const p = (j * w + i) * 4
            image.data[p] = image.data[p + 1] = image.data[p + 2] = tone
            image.data[p + 3] = 255
          }
        g.putImageData(image, 0, 0)
        return canvas.toDataURL('image/webp', 0.9).split(',')[1]
      },
      { name, rows, contrast, variation, seed },
    )
    writeFileSync('src/assets/worktop-' + name + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
