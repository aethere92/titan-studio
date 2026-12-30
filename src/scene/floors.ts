import * as T from 'three'
import herringbone from '../assets/herringbone.webp'
import oak from '../assets/oak.webp'
import stone from '../assets/stone.webp'
import type { Floor } from '../model/finishes'
import { surface } from './materials'
import { touch } from './frame'
import { dice, texture } from './textures'

function tiles(size: number) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const g = c.getContext('2d')!, joint = Math.max(2, (3 / size) * 512)
  for (const [i, v] of [252, 246, 249, 254].entries()) { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i % 2) * 256, (i >> 1) * 256, 256, 256) }
  g.fillStyle = 'rgb(176,172,166)'; for (const p of [0, 256]) { g.fillRect(p, 0, joint / 2, 512); g.fillRect(0, p, 512, joint / 2) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8
  return t
}
/** Oak boards of uneven length, cut from the veneer picture; covers 2.4 × 2.4 m. */
function planks() {
  const N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.fillStyle = '#dcd6cc'; g.fillRect(0, 0, N, N)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.setScalar(1 / 2.4)
  const img = new Image(); img.onload = () => {
    const rnd = dice(911), cols = 12, w = N / cols
    for (let i = 0; i < cols; i++) { const from = rnd() * N; for (let y = from - N; y < N;) { const len = N * (0.42 + rnd() * 0.3), sx = rnd() * (img.width - w * 0.62), sy = rnd() * img.height * 0.3; g.drawImage(img, sx, sy, w * 0.62, img.height * 0.68, i * w, y, w, len); g.fillStyle = `rgba(${rnd() < 0.5 ? '60,40,20' : '255,250,240'},${rnd() * 0.16})`; g.fillRect(i * w, y, w, len); g.fillStyle = 'rgba(50,34,20,.5)'; g.fillRect(i * w, y, w, 2.5); g.fillRect(i * w, y, 2.5, len); y += len } }
    t.needsUpdate = true; touch()
  }
  img.src = oak; return t
}
const materials = new Map<string, T.Material>()
/** Texture size in metres; floor UVs are in metres too. */
export function floorMaterial(f: Floor) {
  let m = materials.get(f.id)
  if (!m) {
    const tile = (f.tile ?? 600) / 1000
    const map = f.pattern === 'herringbone' ? texture(herringbone, 1 / 1.6) : f.pattern === 'planks' ? planks() : f.pattern === 'tiles' ? tiles(tile * 1000) : texture(stone, 0.8)
    if (f.pattern === 'tiles') map.repeat.setScalar(1 / (2 * tile))
    m = surface({ map, color: f.tint ?? new T.Color(1.2, 1.24, 1.3), roughness: f.pattern === 'tiles' ? 0.3 : 0.42, ...(f.pattern === 'herringbone' || f.pattern === 'planks' ? { bumpMap: map, bumpScale: 0.6 } : {}) })
    materials.set(f.id, m)
  }
  return m
}
