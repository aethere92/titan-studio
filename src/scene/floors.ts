import * as T from 'three'
import herringbone from '../assets/herringbone.webp'
import oak from '../assets/oak.webp'
import stone from '../assets/stone.webp'
import type { Floor } from '../model/finishes'
import { tileMap } from './tiles'
import { surface } from './materials'
import { touch } from './frame'
import { dice, texture } from './textures'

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
    const map = f.pattern === 'herringbone' ? texture(herringbone, 1 / 1.6) : f.pattern === 'planks' ? planks() : f.tile ? tileMap(f.tile) : texture(stone, 0.8)
    m = surface({ map, color: f.tint ?? new T.Color(1.2, 1.24, 1.3), roughness: f.tile?.texture === 'marble' ? 0.24 : 0.42, ...(f.pattern === 'herringbone' || f.pattern === 'planks' ? { bumpMap: map, bumpScale: 0.6 } : {}) })
    materials.set(f.id, m)
  }
  return m
}
