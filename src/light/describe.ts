import { livingDefaults, mediaBase } from '../catalog/living'
import { config,lights,strips,counters,lightColor } from '../catalog/kitchen'
import { parts } from '../catalog/parts'
import { productById } from '../catalog/products'
import { floorById, paintById } from '../model/finishes'
import { wallPieces } from '../model/house'
import type { Finishes, House, Item } from '../model/types'
import type { BakeInput, Block, Lamp, RGB, Space } from './bake'

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const cache = new Map<string, RGB>()
/** Surfaces reflect a little less than their drawn colour, as real paint and wood do. */
export function albedo(hex: string): RGB {
  let c = cache.get(hex); if (!c) { const n = parseInt(hex.slice(1), 16); cache.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => lin(v / 255) * 0.88) as RGB)) }
  return c
}
export interface Sky { sun: RGB; sunColor: RGB; sky: RGB; horizon: RGB; ground: RGB; lamps: number }
const WARM: RGB = [1, 0.77, 0.53]
/** Lamps of the furniture, by kind: height within the object and strength. */
const lampOf: Partial<Record<string, [at: number, power: number, down?: boolean]>> = { lamp: [0.86, 1.1], pendant: [0.02, 1.5, true], lantern: [0.36, 1.3] }

export function describe(house: House, items: Item[], finishes: Finishes, open: boolean, sky: Sky, quality: { rays: number; spacing: number }): BakeInput {
  const shell: Block[] = [], blocks: Block[] = [], lamps: Lamp[] = [], H = house.ceiling / 1000
  const box = (x: number, y: number, w: number, d: number, z0: number, z1: number): Block => ({ x: (x + w / 2) / 1000, z: (y + d / 2) / 1000, y: (z0 + z1) / 2000, w: w / 1000, d: d / 1000, h: (z1 - z0) / 1000, rot: 0, c: [0, 0, 0] })
  for (const w of house.walls) for (const q of wallPieces(w, house.ceiling)) shell.push(box(q.x, q.y, q.w, q.d, q.z0, q.z1))
  for (const s of house.solids) shell.push(box(s.x, s.y, s.w, s.d, 0, house.ceiling))
  const rooms: Space[] = house.rooms.map((r) => {
    const f = finishes[r.id], paint = (s: 'n' | 'e' | 's' | 'w') => albedo(paintById(f.sides?.[s] ?? f.walls).color)
    return { min: [r.x / 1000, 0, r.y / 1000], max: [(r.x + r.w) / 1000, H, (r.y + r.d) / 1000], floor: albedo(floorById(f.floor).color), walls: { n: paint('n'), e: paint('e'), s: paint('s'), w: paint('w') } }
  })
  for (const i of items) {
    if (i.hidden) continue
    const p = productById(i.product); if (!p) continue
    const rot = (-i.rot * Math.PI) / 180, c = Math.cos(rot), s = Math.sin(rot)
    const put = (x: number, y: number) => [(i.x + x * c + y * s) / 1000, (i.y - x * s + y * c) / 1000]
    const sheer = i.living?.veil === 'sheer' || (!i.living?.veil && p.id === 'l-sheer')
    for (const q of sheer ? [] : parts(p, i, i.color ?? p.color)) {
      if (q.glass || q.h < 6 || (q.w < 12 && q.d < 12)) continue
      const [x, z] = put(q.x, q.y), glow = q.glow || q.m === 'paper' ? 0.5 * sky.lamps : 0
      const k = q.shape === 'ball' ? 0.82 : 1 // a ball fills less than its box
      blocks.push({ x, z, y: (i.z + q.z + q.h / 2) / 1000, w: (q.w * k) / 1000, d: (q.d * k) / 1000, h: (q.h * k) / 1000, rot, c: albedo(q.color), ...(glow ? { e: glow } : {}) })
    }
    if(i.kitchen || p.kind==='culinary'){
      const o=config(p.id,i.kitchen)
      if(o.power==='on' && (lights.includes(p.id)||strips.includes(p.id)||counters.includes(p.id)||['k-tall','k-tower','k-cold','k-toe'].includes(p.id))){
        const strip=!lights.includes(p.id),low=strip&&!strips.includes(p.id)
        const [x,z]=put(0,strip?i.d/2-(low?Number(o.recess)+30:55):0)
        const y=(i.z+(low?Number(o.toe)*.6:p.id==='k-mushroom'?i.h*.55:-45))/1000
        const power=(low?.045:strip?.24:p.id==='k-mushroom'?.32:1.35)*sky.lamps*Number(o.brightness)/100
        lamps.push({x,z,y,i:albedo(lightColor(o.kelvin)).map(v=>v*power) as RGB,down:p.id!=='k-mushroom'})
      }
      continue
    }
    // Hidden light strips: under the shelf with editions and under kitchen cabinets.
    const media = i.living?.led === 'on'
    const strip = media ? Math.min(12, Math.ceil(i.w / 240)) : p.kind === 'collect' ? 5 : p.kind === 'upper' && p.cat === 'Bucătărie' && i.z > 1000 ? 1 : 0
    const base = media ? mediaBase(i.h, i.living?.mount ?? livingDefaults(p)?.mount) : 0
    for (let s = 0; s < strip; s++) {
      const [x, z] = put(i.w * ((s + 0.5) / strip - 0.5), i.d / 2 - 60)
      const y = (i.z + base) / 1000 - (media ? .01 : .05)
      if (y <= 0) continue
      const power = (media ? .52 * i.w / (1000 * strip) : .17) * sky.lamps
      lamps.push({ x, z, y, i: WARM.map(v => v * power) as RGB, down: true })
    }
    const l = lampOf[p.kind]
    if (p.id === 'l-arc') {
      const r = Math.min(i.w*.19,i.d*.48), [x,z] = put(i.w/2-r,0)
      lamps.push({x,z,y:(i.z+i.h*.85-r-20)/1000,i:WARM.map(v=>v*sky.lamps) as RGB,down:true})
    } else if (l) { const big = Math.min(1.3, Math.max(0.45, i.w / 450)), k = l[1] * sky.lamps * big; lamps.push({ x: i.x / 1000, z: i.y / 1000, y: (i.z + i.h * l[0]) / 1000, i: WARM.map((v) => v * k) as RGB, down: l[2] }) }
  }
  // Only windowless rooms have implicit ceiling lights.
  for (const r of house.rooms) {
    if (r.id === 'balcon' || r.id.startsWith('debara')) continue
    const windowed = ['living', 'dormitor', 'bucatarie'].includes(r.id), k = windowed ? 0 : 1.5
    if (k && !open && sky.lamps > 0) lamps.push({ x: (r.x + r.w / 2) / 1000, z: (r.y + r.d * 0.5) / 1000, y: H - 0.12, i: WARM.map((v, n) => (v + [0, 0.08, 0.17][n]) * k * sky.lamps) as RGB })
  }
  const b = house.bounds
  return { shell, blocks, lamps: sky.lamps ? lamps : [], rooms, ceiling: H, min: [b.x / 1000 - 0.1, b.y / 1000 - 0.1], max: [(b.x + b.w) / 1000 + 0.1, (b.y + b.d) / 1000 + 0.1], open, sun: sky.sun, sunColor: sky.sunColor, sky: sky.sky, horizon: sky.horizon, ground: sky.ground, ...quality }
}
