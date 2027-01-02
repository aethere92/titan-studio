import * as T from 'three'
import {
  burnerCenter,
  cabinets,
  cutout,
  config,
  counters,
  faceColor,
  islands,
  lightColor,
  stoneColor,
  strips,
  type Kitchen,
} from '../../catalog/kitchen'
import { BRASS, INK, STEEL, shade, skinOf, type Kit, type Draw, type V3 } from './kit'
import { ovenDoor, espresso } from './kitchen'
import { accents } from './kitchenDecor'
import type { Skin } from '../skins'

const metal = (v: string) => (v === 'brass' ? BRASS : v === 'steel' ? STEEL : INK)
type Settings = ReturnType<typeof config>
function burner(k: Kit, x: number, y: number, w: number, d: number, z: number, o: Settings) {
  const gas = o.fuel === 'gas',
    n = +o.zones
  k.box(x, y, z, w, d, 6, '#141417', { m: 'gloss', r: 2 })
  const r = Math.min(w / (n === 5 ? 8 : 5), d / 5)
  for (let i = 0; i < n; i++) {
    const pos = burnerCenter(i, n)
    const a = x + w * pos.x,
      b = y + d * pos.y
    const ring: V3[] = Array.from({ length: 24 }, (_, j) => [
      a + r * Math.cos((j * Math.PI) / 12),
      b + r * Math.sin((j * Math.PI) / 12),
      z + (gas ? 22 : 6.5),
    ])
    k.tube(ring, gas ? 3 : 1, '#85878a', 'metal', true, 32)
    if (gas) {
      k.cyl(a, b, z + 6, r * 0.56, 13, '#414145', { m: 'metal' })
      k.cyl(a, b, z + 19, r * 0.5, 4, INK, { m: 'metal' })
      for (let j = 0; j < 4; j++) {
        const c = Math.cos((j * Math.PI) / 2),
          s = Math.sin((j * Math.PI) / 2)
        k.rod([a + c * r * 0.58, b + s * r * 0.58, z + 30], [a + c * r * 1.1, b + s * r * 1.1, z + 30], 4, INK)
      }
    }
  }
  for (let i = 0; i < 7; i++) k.box(x + w * (0.38 + i * 0.04), y + d * 0.945, z + 6, 10, 3, 1, STEEL)
}
function basin(k: Kit, x: number, y: number, w: number, d: number, z: number, t: number, o: Settings) {
  const color = o.bowl === 'white' ? '#f0ede7' : metal(o.bowl),
    m = o.bowl === 'steel' ? 'metal' : 'ceramic'
  const depth = 185,
    n = +o.count
  for (let j = 0; j < n; j++) {
    const a = x + (j * w) / n,
      b = w / n
    k.box(a, y, z - depth, b, d, 7, color, { m })
    for (const [u, v, p, q] of [
      [a, y, 6, d],
      [a + b - 6, y, 6, d],
      [a, y, b, 6],
      [a, y + d - 6, b, 6],
    ])
      k.box(u, v, z - depth, p, q, depth - t, color, { m })
    k.cyl(a + b / 2, y + d / 2, z - depth + 7, 36, 3, STEEL, { m: 'chrome' })
    k.cyl(a + b / 2, y + d / 2, z - depth + 10, 25, 2, INK)
  }
  if (n === 2) k.box(x + w / 2 - 6, y, z - t, 12, d, t, color, { m })
  if (o.mount === 'rim')
    for (const [a, b, c, e] of [
      [x - 12, y - 12, w + 24, 14],
      [x - 12, y + d - 2, w + 24, 14],
      [x - 12, y, 14, d],
      [x + w - 2, y, 14, d],
    ])
      k.box(a, b, z, c, e, 4, color, { m })
  const a = x + w / 2,
    b = y - 60,
    tap = metal(o.tapMetal)
  k.cyl(a, b, z, 24, 90, tap, { m: 'metal' })
  k.rod([a + 14, b, z + 60], [a + 78, b, z + 95], 6, tap)
  if (o.tap === 'arc')
    k.tube(
      [
        [a, b, z + 80],
        [a, b, z + 260],
        [a, b + 50, z + 332],
        [a, b + 130, z + 332],
        [a, b + 185, z + 275],
        [a, b + 185, z + 212],
      ],
      12,
      tap,
    )
  else {
    k.cyl(a, b, z + 80, 14, 170, tap, { m: 'metal' })
    k.rod([a, b, z + 240], [a, b + 185, z + 240], 13, tap)
  }
  k.cyl(a, b + 185, z + (o.tap === 'arc' ? 200 : 215), 15, 26, tap, { m: 'metal' })
}
const surfaceSkins: Record<string, Skin> = {
  wood: 'counterWood',
  walnut: 'counterWalnut',
  honey: 'counterHoney',
  pale: 'counterPale',
  marble: 'counterMarble',
  cement: 'matte',
}
function surface(k: Kit, w: number, d: number, h: number, t: number, o: Settings) {
  const m = surfaceSkins[o.top] ?? 'counterStone'
  const slab = (x: number, y: number, a: number, b: number) => k.box(x, y, h - t, a, b, t, stoneColor(o.top), { m, r: 0 })
  if (o.insert === 'none') slab(0, 0, w, d)
  else {
    const { w: sw, d: sd } = cutout(w, d, o.insert),
      x = (w - sw) / 2,
      y = (d - sd) / 2
    slab(0, 0, w, y)
    slab(0, y + sd, w, y)
    slab(0, y, x, sd)
    slab(x + sw, y, x, sd)
    if (o.insert === 'sink') basin(k, x, y, sw, sd, h, t, o)
    else burner(k, x - 5, y - 5, sw + 10, sd + 10, h - 2, o)
  }
  for (const side of ['left', 'right'])
    if (o.waterfall === side || o.waterfall === 'both')
      k.box(side === 'left' ? 0 : w - t, 0, 0, t, d, h - t, stoneColor(o.top), { m, r: 0 })
}
function furniture(k: Kit, id: string, w: number, d: number, h: number, color: string, o: Settings) {
  const front = faceColor(o.front, color),
    body = faceColor(o.body, front),
    counter = counters.includes(id),
    upper = strips.includes(id)
  const thickness = counter ? Math.min(+o.thickness, h * 0.2) : 0
  const base = upper ? 0 : Math.min(+o.toe, h * 0.25),
    end = h - thickness
  const left = o.waterfall === 'left' || o.waterfall === 'both' ? thickness : 0
  const right = o.waterfall === 'right' || o.waterfall === 'both' ? thickness : 0
  const span = w - left - right,
    island = islands.includes(id)
  const back = island && o.back === 'bar' ? Math.min(300, d * 0.35) : island && o.back === 'doors' ? 22 : 0
  const led = o.power === 'on',
    tint = shade(lightColor(o.kelvin), Math.sqrt(+o.brightness / 100))
  if (!upper && id !== 'k-side' && id !== 'k-toe') {
    k.box(left, back, 0, span, d - back - Number(o.recess), base, faceColor(o.plinth, INK), { r: 0 })
  }
  if (led && id !== 'k-side' && id !== 'k-niche')
    k.box(left, id === 'k-toe' ? 0 : d - (upper ? 55 : +o.recess) - 5, upper || id === 'k-toe' ? 0 : base - 16, span, 12, 8, tint, {
      m: 'glow',
      r: 0,
    })
  if (id === 'k-side' || id === 'k-shelf' || id === 'k-toe') {
    k.box(0, 0, led ? 8 : 0, w, d, h - (led ? 8 : 0), front)
    return
  }
  if (id === 'k-niche') {
    for (const x of [0, w - 18]) k.box(x, 0, 0, 18, d, h, body)
    for (const z of [0, h - 18]) k.box(18, 0, z, w - 36, d, 18, body)
    k.box(18, 0, 18, w - 36, 10, h - 36, front)
    if (led) k.box(20, d - 50, h - 28, w - 40, 13, 10, tint, { m: 'glow' })
    return
  }
  const boxTop = o.insert === 'sink' ? h - 190 : end
  k.box(left, back, base + (upper && led ? 8 : 0), span, d - back - 23, boxTop - base - (upper && led ? 8 : 0), body, { r: 0 })
  if (o.insert === 'sink') {
    for (const x of [left, w - right - 16]) k.box(x, back, boxTop, 16, d - back - 23, end - boxTop, body)
    k.box(left + 16, back, boxTop, span - 32, 12, end - boxTop, body)
  }
  k.box(left + 1, d - 23, base, span - 2, 3, end - base, '#352c26', { r: 0 })
  const panel = (x: number, z: number, a: number, b: number, rear = false) => {
    const y = rear ? 1 : d - 20,
      side = rear ? -1 : 1,
      edge = rear ? y : d
    const gap = o.handle === 'gola' ? 25 : o.handle === 'cut' ? 12 : 4
    const width = a - 4,
      height = b - gap
    if (width <= 0 || height <= 0) return
    const m = o.front === 'walnut' || o.front === 'dark' ? 'walnut' : skinOf(front)
    k.box(x + 2, y, z + 2, width, 19.5, height, front, { m, grain: o.grain === 'horizontal' ? 0 : 1 })
    if (o.style === 'fluted') {
      const n = Math.min(48, Math.floor(width / 22))
      for (let i = 0; i < n; i++)
        k.box(x + 4 + (i * width) / n, rear ? y - 5 : d, z + 3, (width / n) * 0.72, 5, height - 2, shade(front, 1.04), { m, r: 0 })
    }
    if (o.style === 'frame') {
      for (const u of [x + 3, x + a - 26]) k.box(u, rear ? y - 5 : d, z + 3, 23, 5, height - 2, front)
      for (const v of [z + 3, z + height - 21]) k.box(x + 26, rear ? y - 5 : d, v, a - 52, 23, 5, front)
    }
    const c = metal(o.metal),
      at = z + (upper ? 45 : height - 44)
    if (o.handle === 'bar') {
      const len = Math.min(90, width * 0.32)
      for (const u of [x + a / 2 - len, x + a / 2 + len]) k.rod([u, edge, at], [u, edge + side * 25, at], 5, c)
      k.rod([x + a / 2 - len - 10, edge + side * 25, at], [x + a / 2 + len + 10, edge + side * 25, at], 6, c)
    }
    if (o.handle === 'knob') k.dial(x + a / 2, edge + side * 12, at, 14, 26, c, 'metal')
    if (o.handle === 'gola' || o.handle === 'cut')
      k.box(x + 2, rear ? 14 : d - 19, z + height + 2, width, 4, gap - 3, o.handle === 'cut' ? shade(front, 0.55) : c, { m: 'metal' })
  }
  const grid = (x: number, z: number, a: number, b: number, cols: number, rows: number, rear = false) => {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) panel(x + (i * a) / cols, z + (j * b) / rows, a / cols, b / rows, rear)
  }
  const bh = end - base
  if (counter) surface(k, w, d, h, thickness, o)
  if (island && o.back === 'doors') grid(left, base, span, bh, Math.max(2, Math.round(span / 550)), 1, true)
  if (id === 'k-tower' || id === 'k-oven') {
    const low = id === 'k-oven' ? bh * 0.18 : bh * 0.32
    panel(left, base, span, low)
    let at = base + low
    const trim = metal(o.appliance)
    if (id === 'k-oven' || o.stack !== 'micro') {
      const height = id === 'k-oven' ? bh - low : Math.min(595, bh * 0.32)
      ovenDoor(k, left + 2, span - 4, d - 20, at, height - 3, trim)
      at += height
    }
    if (id === 'k-tower' && o.stack !== 'oven') {
      const mh = Math.min(400, bh * 0.2)
      k.box(left + 2, d - 20, at, span - 4, 23, mh - 4, trim, { m: 'metal' })
      k.box(left + 18, d + 3, at + 24, span * 0.74, 3, mh - 48, '#141414', { m: 'gloss' })
      k.dial(w - 64, d + 8, at + mh * 0.42, 24, 14, STEEL, 'metal')
      at += mh
    }
    if (end > at + 5) panel(left, at, span, end - at)
  } else if (id === 'k-cold') {
    const low = bh * 0.33
    if (o.fridge === 'combo') {
      panel(left, base, span, low)
      panel(left, base + low, span, bh - low)
    } else panel(left, base, span, bh)
  } else if (upper || id === 'k-tall') {
    const type = upper ? o.upper : o.tall
    grid(left, base, span, bh, ['pair', 'grid'].includes(type) ? 2 : 1, ['grid', 'stack'].includes(type) ? 2 : 1)
    if (type === 'lift') k.box(w * 0.35, d, 22, w * 0.3, 6, 6, metal(o.metal))
    if (id === 'k-hood-in') k.box(w * 0.1, d * 0.08, -5, w * 0.8, d * 0.75, 7, INK, { m: 'metal' })
  } else if (id === 'k-corner') {
    const a = Math.min(span * 0.62, 600)
    k.box(o.corner === 'left' ? 0 : a, d - 20, base, span - a, 16, bh, body)
    panel(o.corner === 'left' ? span - a : 0, base, a, bh)
  } else {
    const cols = island ? Math.max(2, Math.round(span / 600)) : 1
    for (let i = 0; i < cols; i++) {
      const a = span / cols,
        x = left + i * a
      if (o.layout === 'mix') {
        grid(x, base, a, bh * 0.72, 2, 1)
        panel(x, base + bh * 0.72, a, bh * 0.28)
      } else
        grid(
          x,
          base,
          a,
          bh,
          o.layout === 'double' ? 2 : 1,
          o.layout === 'two' ? 2 : o.layout === 'three' ? 3 : o.layout === 'four' ? 4 : 1,
        )
    }
  }
}
export const culinary: Draw = (k, p, w, d, h, c) => drawModule(k, p, w, d, h, c)
export function drawModule(k: Kit, p: Parameters<Draw>[1], w: number, d: number, h: number, c: string, patch?: Kitchen) {
  const o = config(p.id, patch)
  if (cabinets.includes(p.id)) return furniture(k, p.id, w, d, h, c, o)
  switch (p.id) {
    case 'k-hob':
      return burner(k, 0, 0, w, d, 0, o)
    case 'k-built':
      k.box(0, 0, 0, w, d - 22, h, INK)
      return ovenDoor(k, 0, w, d - 22, 0, h, metal(o.appliance))
    case 'k-splash':
      return surface(k, w, d, h, h, o)
    case 'k-hood': {
      if (o.hood === 'tube') return k.cyl(w / 2, d / 2, 0, Math.min(w, d) / 2, h, c, { m: 'metal' })
      k.box(0, 0, 0, w, d, 38, c, { m: 'metal' })
      if (o.hood === 'pyramid') {
        const g = new T.CylinderGeometry(0.5, 0.5, 1, 4).rotateY(Math.PI / 4),
          v = g.attributes.position
        for (let j = 0; j < v.count; j++) {
          const scale = v.getY(j) > 0 ? 0.46 : 1
          v.setXYZ(j, v.getX(j) * w * 0.001414 * scale, v.getY(j) * h * 0.0004, v.getZ(j) * d * 0.001414 * scale)
        }
        g.computeVertexNormals()
        k.add(g, c, 'metal', w / 2, d / 2, 38 + h * 0.2)
      }
      k.box(w * 0.27, d * 0.27, 38, w * 0.46, d * 0.46, h - 38, c, { m: 'metal' })
      return
    }
    case 'k-retro':
      return espresso(k, p, w, d, h, o.retro === 'cream' ? '#e7d5b9' : metal(o.retro))
    default:
      return accents(k, p, w, d, h, c, o)
  }
}
