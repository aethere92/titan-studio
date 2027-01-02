import { kitchenPortable, counters, cutout } from '../catalog/kitchen'
import { productById, type Kind } from '../catalog/products'
import { aabb, itemBounds, rectPoly, rotate } from './geometry'
import type { Placed } from './placement'
import type { Item, Point, Room } from './types'

const tops = new Set<Kind>(['table', 'desk', 'liftdesk', 'cabinet', 'kitchen', 'block', 'round'])
const devices = new Set<Kind>([
  'monitor',
  'mount',
  'screen',
  'vinyl',
  'cdplayer',
  'ps5',
  'grinder',
  'anna',
  'espresso',
  'microwave',
  'dualFryer',
  'printer3d',
  'vase',
])
const kind = (i: Placed) => productById(i.product)!.kind
export const worktop = (i: Item) => !i.hidden && (i.product === 'k-shelf' || i.product === 'k-tray' || ((tops.has(kind(i)) || ['l-media','media-hung'].includes(i.product) || counters.includes(i.product)) && i.z + i.h <= 1600))
export const portable = (i: Placed) => kitchenPortable.has(i.product) || i.product === 'speaker-solo' || i.product === 'still-books' || i.product === 'still-tray' || devices.has(kind(i)) || (kind(i) === 'plant' && i.h < 600)
const offset = (i: Placed) => (kind(i) === 'screen' ? 140 : 0)
export const topZ = (i: Placed, base: Item) => base.z + base.h + offset(i)
const local = (i: Point, base: Item) => rotate({ x: i.x - base.x, y: i.y - base.y }, -base.rot)

/** Desks with monitor arms may have overhanging screens. For appliances
 *  check all four corners against the actual rotated worktop. */
export function onTop(i: Placed, base: Item, strict = true) {
  if (!worktop(base) || !portable(i)) return false
  const p = local(i, base)
  if (Math.abs(p.x) > base.w / 2 || Math.abs(p.y) > base.d / 2) return false
  const insert=base.kitchen?.insert ?? (base.product==='k-sink'?'sink':base.product==='k-oven'?'hob':'none')
  const b = itemBounds({ ...p, w: i.w, d: i.d, rot: i.rot - base.rot })
  if(insert!=='none'){
    const hole=cutout(base.w,base.d,insert)
    if(Math.abs(p.x)<(hole.w+b.w)/2+12 && Math.abs(p.y)<(hole.d+b.d)/2+12)return false
  }
  if (!strict || kind(i) === 'screen') return true
  const x = Math.abs(p.x) + b.w / 2,
    y = Math.abs(p.y) + b.d / 2
  if(kind(base) !== 'round')return x <= base.w / 2 + 1 && y <= base.d / 2 + 1
  if(base.living?.shape === 'nest' || (!base.living?.shape && base.product === 'l-nest')){
    const r = Math.min(base.w*.295,base.d*.5)
    return Math.hypot(Math.abs(p.x+base.w/2-r)+b.w/2,Math.abs(p.y+base.d/2-r)+b.d/2)<=r
  }
  return Math.hypot(x/base.w,y/base.d)<=.5
}
export function fitTop(i: Placed, base: Item) {
  if (!onTop(i, base, false)) return
  const p = local(i, base)
  const b = itemBounds({ ...i, rot: i.rot - base.rot })
  const limit = (v: number, margin: number) => Math.sign(v) * Math.min(Math.abs(v), Math.max(0, margin))
  const shift = rotate({ x: limit(p.x, (base.w - b.w) / 2), y: limit(p.y, (base.d - b.d) / 2) }, base.rot)
  const pos = { ...i, x: base.x + shift.x, y: base.y + shift.y }
  if (onTop(pos, base)) return pos
}
export function support(i: Placed, items: Item[]) {
  return items.find(b => Math.abs(i.z - topZ(i, b)) < 1 && onTop(i, b, false))
}
export function* surfaceSlots(i: Placed, base: Item) {
  if (!worktop(base)) return
  const mx = (base.w - i.w) / 2,
    my = (base.d - i.d) / 2
  for (const y of [0, -my, my])
    for (const x of [0, -mx, mx, -mx / 2, mx / 2]) {
      const p = rotate({ x, y }, base.rot)
      const placed = { ...i, x: base.x + p.x, y: base.y + p.y, rot: base.rot, z: topZ(i, base) }
      if (onTop(placed, base)) yield placed
    }
}

/** Resolve children against the original geometry once, so a moving desk
 *  never picks up an object it happens to slide under mid-gesture. */
export function carry(items: Item[], changes: Map<string, Item>, original = items) {
  // Propagate table → tray → cups even if they were added in reverse order.
  for (const i of original.filter(portable).sort((a,b) => a.z-b.z)) {
    if (changes.has(i.id)) continue
    const base = support(i, original),
      next = base && changes.get(base.id)
    if (!base || !next) continue
    const angle = next.rot - base.rot
    const p = rotate({ x: i.x - base.x, y: i.y - base.y }, angle)
    changes.set(i.id, { ...i, x: next.x + p.x, y: next.y + p.y, z: topZ(i, next), rot: (i.rot + angle + 360) % 360 })
  }
  return items.map(i => changes.get(i.id) ?? i)
}

export type Alignment = 'start' | 'center' | 'end' | 'space'
export const extent = (items: Item[]) => aabb(items.flatMap(i => rectPoly(itemBounds(i))))
/** Position sets as rigid units. Spacing is measured edge to edge. */
export function align(units: Item[][], axis: 'x' | 'y', how: Alignment, reference?: string) {
  const size = axis === 'x' ? 'w' : 'd'
  const anchor = how !== 'space' && reference ? units.find(unit => unit.some(i => i.id === reference)) : undefined
  const all = extent(anchor ?? units.flat()),
    list = units.map(items => ({ items, box: extent(items) })).sort((a, b) => a.box[axis] - b.box[axis])
  const gap = (all[size] - list.reduce((sum, u) => sum + u.box[size], 0)) / (list.length - 1)
  if (how === 'space' && (gap < 0 || list.length < 3)) return null
  let cursor = all[axis]
  const changes = new Map<string, Item>()
  for (const { items, box } of list) {
    const start = how === 'space' ? cursor : all[axis] + (all[size] - box[size]) * (how === 'center' ? 0.5 : how === 'end' ? 1 : 0)
    for (const i of items) changes.set(i.id, { ...i, [axis]: i[axis] + start - box[axis] })
    cursor += box[size] + gap
  }
  return changes
}

export type Dimension = 'w' | 'd' | 'h'
export function resize(item: Item, axis: Dimension, value: number, linked: boolean) {
  const limits = { w: 8000, d: 8000, h: 5000 }
  const min = { w: 10, d: 10, h: 1 }
  if (!linked) return { [axis]: Math.min(limits[axis], Math.max(min[axis], value)) }
  const factor = Math.min(
    ...(['w', 'd', 'h'] as const).map(k => limits[k] / item[k]),
    Math.max(value / item[axis], ...(['w', 'd', 'h'] as const).map(k => min[k] / item[k])),
  )
  return { w: Math.round(item.w * factor), d: Math.round(item.d * factor), h: Math.round(item.h * factor) }
}

// Work in the support's local axes so a rotated worktop keeps its alignment.
export function alignTo(item: Item, target: Item | Room, axis: 'x' | 'y', how: Exclude<Alignment, 'space'>) {
  const angle = 'rot' in target ? target.rot : 0
  const center = 'rot' in target ? target : { x: target.x + target.w / 2, y: target.y + target.d / 2 }
  const offset = rotate({ x: item.x - center.x, y: item.y - center.y }, -angle)
  const size = axis === 'x' ? 'w' : 'd'
  const box = itemBounds({ ...item, rot: item.rot - angle })
  offset[axis] = (target[size] - box[size]) * (how === 'center' ? 0 : how === 'start' ? -0.5 : 0.5)
  const delta = rotate(offset, angle)
  return { x: Math.round(center.x + delta.x), y: Math.round(center.y + delta.y) }
}
