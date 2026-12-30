import type { Tile } from '../model/finishes'
import { drawn } from './textures'
import { surface } from './materials'

// Position UVs are in metres. Only colour changes between two glazes of the same family.
const maps = new Map<string, ReturnType<typeof drawn>>()
export function tileMap({ width, height, texture }: Tile) {
  const key = [width, height, texture].join('/')
  const cached = maps.get(key)
  if (cached) return cached
  const cols = width < 400 ? 6 : 2, rows = height < 400 ? 6 : 2
  const W = width * cols, H = height * rows, resolution = Math.max(W, H) > 2000 ? 1024 : 512
  const t = drawn(resolution, resolution, (g, rnd) => {
    g.scale(resolution / W, resolution / H)
    g.fillStyle = '#fcfcfc'; g.fillRect(0, 0, W, H)
    // Broad mineral clouds, fine grain and directional bands in vein-cut stone.
    for (const n of [9, 37, 120]) {
      const field = document.createElement('canvas')
      field.width = texture === 'grain' ? n : n * 2
      field.height = texture === 'grain' ? n * 8 : n * 2
      const pen = field.getContext('2d')!
      for (let x = 0; x < field.width; x++) for (let y = 0; y < field.height; y++) {
        pen.fillStyle = rnd() > 0.57 ? '#877f74' : '#ffffff'
        pen.fillRect(x, y, 1, 1)
      }
      g.globalAlpha = texture === 'grain' ? 0.115 : 0.059
      g.imageSmoothingQuality = 'high'; g.drawImage(field, 0, 0, W, H)
    }
    for (let x = 0; x < W; x += width) for (let y = 0; y < H; y += height) {
      g.save(); g.translate(x, y)
      g.beginPath(); g.rect(0, 0, width, height); g.clip()
      g.globalAlpha = rnd() * (texture === 'glaze' ? 0.21 : 0.056)
      g.fillStyle = '#38281f'; g.fillRect(0, 0, width, height)
      if (texture === 'marble') {
        for (let j = 0; j < 5; j++) {
          const start = rnd() * height * 1.8, slope = rnd() * 0.59 + 0.24
          g.beginPath(); let offset = 0
          for (let i = 0; i <= 160; i++) {
            offset += (rnd() - 0.5) * 21
            g.lineTo(i / 160 * width, start - i * slope * height / 160 + offset + 26 * Math.sin(i / 12))
          }
          g.strokeStyle = '#674f3e'
          for (const line of [42, 17, 7, 3]) { g.globalAlpha = line > 10 ? 0.037 : 0.084; g.lineWidth = line; g.stroke() }
        }
      } else if (texture === 'terrazzo') {
        g.globalAlpha = 0.74
        for (let i = 0; i < 1450; i++) {
          g.fillStyle = ['#967056', '#71685d', '#ffffff', '#b6b7ac'][i % 4]
          g.beginPath(); g.ellipse(width * rnd(), height * rnd(), 1 + rnd() ** 3 * 12, 1 + rnd() * 5, Math.PI * rnd(), 0, Math.PI * 2); g.fill()
        }
      }
      g.globalAlpha = 1
      g.strokeStyle = texture === 'glaze' ? '#ddd7ce' : '#b4ada4'
      g.lineWidth = texture === 'glaze' ? 2 : 3
      g.strokeRect(0, 0, width, height)
      g.restore()
    }
  }, 1)
  t.repeat.set(1000 / W, 1000 / H)
  maps.set(key, t)
  return t
}

const walls = new Map<string, ReturnType<typeof surface>>()
export function wallMaterial(tile: Tile) {
  const map = tileMap(tile)
  let m = walls.get(map.uuid)
  if (!m) {
    m = surface({ map, vertexColors: true, roughness: tile.texture === 'glaze' ? 0.18 : 0.44 })
    walls.set(map.uuid, m)
  }
  return m
}
