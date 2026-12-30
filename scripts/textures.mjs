// Prepares surface textures for the web: node scripts/textures.mjs <folder with the originals>
// `even` divides by the average colour, so the picture keeps only the grain and the object gives the colour.
import { join } from 'node:path'
import sharp from 'sharp'
const from = process.argv[2], out = 'src/assets'
const jobs = [
  ['oak_veneer_01_diff_1k.jpg', 'oak', 1024, 82, 0.9, 0.72], ['white_oak_veneer_diff_1k.jpg', 'ash', 1024, 80, 0.9, 1.1],
  ['white_plaster_02_diff_1k.jpg', 'plaster', 512, 72, 0.9, 0.55], ['herringbone_parquet.jpg', 'herringbone', 1024, 88],
]
for (const [src, name, size, quality, level, contrast] of jobs) {
  let i = sharp(join(from, src)).resize(size, size, { fit: 'fill' })
  if (level) { const m = (await i.clone().stats()).channels.slice(0, 3).map((c) => c.mean), k = m.map((v) => (level * 255 * contrast) / v); i = sharp(await i.removeAlpha().toBuffer()).linear(k, k.map(() => level * 255 * (1 - contrast))) }
  const r = await i.webp({ quality }).toFile(join(out, `${name}.webp`)); console.log(name, Math.round(r.size / 1024) + ' KB')
}
