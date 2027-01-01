import type { Product } from '../../catalog/products'
import { config, lightColor } from '../../catalog/kitchen'
import { BRASS, INK, shade, STEEL, type Kit } from './kit'
import { branches, cup, frame, ivy, smallPlant, vase } from './things'

export function accents(k: Kit, p: Product, w: number, d: number, h: number, c: string, o: ReturnType<typeof config>) {
  const x = w / 2,
    y = d / 2,
    r = Math.min(x, y),
    wood = '#b78551',
    on = o.power === 'on',
    light = on ? shade(lightColor(o.kelvin), Math.sqrt(+o.brightness / 100)) : '#eee8db',
    m = on ? 'glow' : 'ceramic'
  switch (p.id) {
    case 'k-spot':
      k.cyl(x, y, 0, r, h, c, { m: 'metal' })
      k.cyl(x, y, -1, r * 0.78, 2, light, { m })
      break
    case 'k-opal':
    case 'k-rattan': {
      const globe = p.id === 'k-opal'
      k.cyl(x, y, h - 24, 45, 24, INK, { m: 'metal' })
      k.cyl(x, y, 2 * r, 3, h - 2 * r, INK)
      k.cyl(x, y, 2 * r - 10, 18, 58, BRASS, { m: 'metal' })
      if (globe) k.ball(x, y, 0, w, d, 2 * r, light, m)
      else {
        k.ball(x, y, r * 0.54, 100, 100, 130, light, m)
        for (let i = 0; i < 36; i++) {
          const a = (Math.PI * i) / 18
          k.tube(
            [
              [x + r * Math.cos(a), y + r * Math.sin(a), 0],
              [x + r * 0.94 * Math.cos(a), y + r * 0.94 * Math.sin(a), r],
              [x + r * 0.62 * Math.cos(a), y + r * 0.62 * Math.sin(a), 1.68 * r],
              [x + 14 * Math.cos(a), y + 14 * Math.sin(a), 2 * r],
            ],
            4,
            c,
            'wood',
            false,
            10,
          )
        }
        for (let j = 0; j < 20; j++) {
          const v = j / 20,
            rad = r * Math.sqrt(1 - v * v)
          k.tube(
            Array.from({ length: 24 }, (_, i) => [
              x + rad * Math.cos((i * Math.PI) / 12),
              y + rad * Math.sin((i * Math.PI) / 12),
              v * r * 2,
            ]),
            3,
            c,
            'wood',
            true,
            32,
          )
        }
      }
      break
    }
    case 'k-mushroom':
      k.cyl(x, y, 0, r * 0.51, h * 0.66, c, { top: r * 0.29, m: 'wood' })
      k.lathe(
        x,
        y,
        h * 0.62,
        [
          [0, 0],
          [r, 0],
          [r * 0.92, h * 0.14],
          [r * 0.68, h * 0.27],
          [r * 0.4, h * 0.35],
          [0, h * 0.38],
        ],
        c,
        'wood',
      )
      k.cyl(x, y, h * 0.62 - 3, r * 0.87, 3, light, { m })
      break
    case 'k-blind': {
      const length = h * (1 - Number(o.opening) * 0.0085)
      k.box(0, 0, h - 50, w, d, 50, shade(c, 0.82))
      for (let i = 0; i < 6; i++)
        k.box(0, 5 + i * 6, h - length + (i * length) / 6, w, 20, length / 6 + 1, shade(c, 1 - i * 0.012), { r: 7, m: 'fabric' })
      break
    }
    case 'k-jute':
      k.box(0, 0, 0, w, d, h, c, { m: 'knit', r: 4 })
      for (const a of [15, w - 30]) k.box(a, 0, h, 15, d, 1, shade(c, 0.8), { m: 'fabric' })
      break
    case 'k-boards':
      for (let j = 0; j < 2; j++) {
        const a = j * w * 0.33,
          b = j * 32,
          s = h * (1 - j * 0.25)
        k.box(a, b, 0, w * 0.66, 24, s * 0.77, j ? wood : c, { r: 11, m: 'wood' })
        k.box(a + w * 0.27, b, s * 0.74, w * 0.13, 24, s * 0.26, j ? wood : c, { r: 10, m: 'wood' })
        k.dial(a + w * 0.335, b + 12, s * 0.92, 7, 25, shade(c, 0.4))
      }
      break
    case 'k-tools':
      vase(k, x, y, 0, r * 0.82, h * 0.51, c, 1)
      for (let i = 0; i < 6; i++) {
        const u = x + (i - 2.5) * 22,
          v = y + Math.sin(i * 4) * 30,
          z = h * (0.77 + 0.09 * Math.sin(i * 2))
        k.rod([x + (i - 3) * 9, y, h * 0.36], [u, v, z], 6, wood, 'wood')
        k.ball(u, v, z - 8, 34, 11, 52, wood, 'wood')
      }
      break
    case 'k-cups':
      for (const a of [x * 0.5, x * 1.5]) {
        k.cyl(a, y, 0, r * 0.88, 8, c, { m: 'ceramic', top: r * 0.96 })
        cup(k, a, y, 8, 40, c)
        k.tube(
          [
            [a + 34, y, 65],
            [a + 62, y, 62],
            [a + 62, y, 39],
            [a + 34, y, 27],
          ],
          5,
          c,
          'ceramic',
        )
      }
      break
    case 'k-bowls':
      for (let i = 0; i < 3; i++)
        k.lathe(
          x,
          y,
          i * h * 0.22,
          [
            [0, 0],
            [r * 0.5, 0],
            [r, h * 0.54],
            [r * 0.95, h * 0.56],
            [r * 0.5, 9],
            [0, 9],
          ],
          shade(c, 1 + i * 0.06),
          o.weave === 'wood' ? 'wood' : 'ceramic',
        )
      break
    case 'k-mills':
      for (const a of [x * 0.5, x * 1.5]) {
        const s = a < x ? h : h * 0.86
        k.lathe(
          a,
          y,
          0,
          [
            [0, 0],
            [r, 0],
            [r * 0.6, s * 0.55],
            [r * 0.8, s * 0.72],
            [r * 0.56, s * 0.74],
            [0, s * 0.74],
          ],
          c,
          'wood',
        )
        k.ball(a, y, s * 0.74, 2 * r, 2 * r, s * 0.24, c, 'wood')
        k.cyl(a, y, s * 0.98, 7, 5, STEEL, { m: 'metal' })
      }
      break
    case 'k-oil':
      for (let i = 0; i < 3; i++) {
        const a = (w * (i + 0.5)) / 3,
          s = h * (1 - i * 0.23)
        k.cyl(a, y, 0, 34, s * 0.72, c, { m: 'gloss' })
        k.cyl(a, y, s * 0.72, 34, s * 0.12, c, { top: 13, m: 'gloss' })
        k.cyl(a, y, s * 0.84, 13, s * 0.16, wood)
        k.cyl(a, y, s * 0.22, 34.5, s * 0.3, '#e4d3b6')
      }
      break
    case 'k-tray':
      k.box(0, 0, 0, w, d, 9, c, { r: 4 })
      for (const a of [0, w - 9]) k.box(a, 0, 9, 9, d, h - 9, c)
      for (const b of [0, d - 9]) k.box(9, b, 9, w - 18, 9, h - 9, c)
      break
    case 'k-olive':
      vase(k, x, y, 0, r * 0.57, h * 0.41, c)
      branches(k, x, y, h * 0.32, h * 0.65, 7, '#687143')
      break
    case 'k-ivy':
      k.cyl(x, y, 0, 50, h * 0.42, wood, { m: 'wood', top: 44 })
      ivy(k, x, y, h * 0.42, h * 0.87, x * 0.66)
      break
    case 'k-herbs':
      smallPlant(k, x, y, 0, h, c)
      break
    case 'k-towel':
      k.rod([0, y, h - 10], [w, y, h - 10], 10, BRASS)
      for (let i = 0; i < 8; i++)
        k.box(w * 0.1 + i * w * 0.1, y - 6 + Math.sin(i) * 6, 4, w * 0.105, 20, h - 4, shade(c, 1 + (i % 2) * 0.04), {
          m: 'fabric',
          r: 7,
        })
      break
    case 'k-pot':
      k.cyl(x, y, 0, r * 0.84, h * 0.72, c, { top: r, m: 'metal' })
      k.cyl(x, y, h * 0.72, r, h * 0.14, c, { top: r * 0.85, m: 'metal' })
      k.cyl(x, y, h * 0.86, 23, h * 0.14, BRASS, { m: 'metal' })
      for (const a of [0, w - 38]) k.box(a, y - 28, h * 0.57, 38, 56, 13, c, { m: 'metal' })
      break
    case 'k-art':
      frame(k, x, 0, 0, w, h, 2, c)
      break
    case 'k-bar':
      for (const a of [25, w - 25]) for (const b of [25, d - 25]) k.rod([a, b, 0], [a, b, h - 20], 18, c, 'wood')
      for (const b of [25, d - 25]) {
        k.rod([25, b, h * 0.34], [w - 25, b, h * 0.34], 12, c, 'wood')
        k.rod([25, b, h - 25], [w - 25, b, h - 25], 20, c, 'wood')
      }
      for (let i = 0; i < 24; i++)
        k.rod(
          [40 + (i * (w - 80)) / 23, 20, h - 14],
          [40 + (i * (w - 80)) / 23, d - 20, h - 14],
          8,
          shade(wood, 1 + (i % 3) * 0.06),
          'knit',
        )
      break
  }
}
