import { cabinets, configurable } from '../catalog/kitchen'
import { fitTop, onTop, portable, surfaceSlots, topZ, worktop } from './editor'
import { footprint, isFlat, isFree, productById, type Product } from '../catalog/products'
import { aabb, itemBounds, overlaps, placeRect, rectPoly, type Poly } from './geometry'
import { openingRect, roomAt } from './house'
import type { House, Item, Point, Rect, Room, Side } from './types'

export type Placed = Omit<Item, 'id'>
export const newItem = (p: Product): Placed => ({ ...(configurable(p.id) && { kitchen: { style: 'flat' } }), product: p.id, x: 0, y: 0, z: p.z ?? 0, rot: 0, w: p.w, d: p.d, h: p.h })

export function itemPolys(i: Placed): Poly[] {
  const p = productById(i.product)
  const rects = p ? footprint(p, i.w, i.d) : [{ x: -i.w / 2, y: -i.d / 2, w: i.w, d: i.d }]
  return rects.map((r) => placeRect(r, i))
}
const flat = (i: Placed) => { const p = productById(i.product); return !!p && isFlat(p) }

/** Chairs slide under tables, so that pair is never a conflict. */
const tucks = (a: Placed, b: Placed) => {
  const seat = (i: Placed) => ['chair', 'stool'].includes(productById(i.product)?.kind ?? '')
  const top = (i: Placed) => ['table', 'desk', 'liftdesk', 'round'].includes(productById(i.product)?.kind ?? '')
  return (seat(a) && top(b)) || (seat(b) && top(a))
}

/** Quarter circle swept by a door leaf, as a convex polygon. */
export function doorSwings(house: House): { id: string; poly: Poly }[] {
  return house.walls.flatMap((w) => w.openings.filter((o) => o.hinge).map((o) => {
    const at = o.hinge === 'start' ? o.start : o.start + o.width, dir = o.hinge === 'start' ? 1 : -1
    const face = w.axis === 'x' ? (o.swing! > 0 ? w.y + w.d : w.y) : o.swing! > 0 ? w.x + w.w : w.x
    const poly: Poly = [w.axis === 'x' ? { x: at, y: face } : { x: face, y: at }]
    for (let k = 0; k <= 6; k++) {
      const a = (k * Math.PI) / 12, along = at + dir * o.width * Math.cos(a), across = face + o.swing! * o.width * Math.sin(a)
      poly.push(w.axis === 'x' ? { x: along, y: across } : { x: across, y: along })
    }
    return { id: o.id, poly }
  }))
}

export interface Issue { kind: 'wall' | 'item' | 'door' | 'height'; text: string; other?: string }
export function issues(item: Placed, house: House, items: Item[], selfId?: string): Issue[] {
  if (item.hidden) return []
  const out: Issue[] = []
  if (item.z + item.h > house.ceiling) out.push({ kind: 'height', text: 'Depășește înălțimea tavanului' })
  const polys = itemPolys(item)
  const hits = (q: Poly) => polys.some((p) => overlaps(p, q))
  if (house.walls.some((w) => hits(rectPoly(w))) || house.solids.some((s) => hits(rectPoly(s))) || !roomAt(house, item.x, item.y))
    out.push({ kind: 'wall', text: 'Intră în perete' })
  if (flat(item)) return out
  for (const o of items) {
    if (o.hidden || o.id === selfId || flat(o) || tucks(item, o) || o.z >= item.z + item.h - 1 || item.z >= o.z + o.h - 1) continue
    if (itemPolys(o).some(hits)) out.push({ kind: 'item', other: o.id, text: `Se suprapune cu ${productById(o.product)?.name ?? 'alt obiect'}` })
  }
  if (item.z < house.p.doorH && doorSwings(house).some((s) => hits(s.poly))) out.push({ kind: 'door', text: 'Blochează deschiderea unei uși' })
  return out
}

interface Obstacle extends Rect { wall: boolean; id?: string }
function obstacles(house: House, items: Item[], item: Placed, selfId?: string): Obstacle[] {
  return [
    ...[...house.walls, ...house.solids].map((r) => ({ x: r.x, y: r.y, w: r.w, d: r.d, wall: true })),
    ...items.filter((o) => !o.hidden && o.id !== selfId && !flat(o) && !flat(item) && o.z < item.z + item.h && item.z < o.z + o.h)
      .map((o) => ({ ...itemBounds(o), wall: false, id: o.id })),
  ]
}

export interface Gap { side: Side; dist: number; from: Point; to: Point; wall: boolean; obstacle: Obstacle }
/** Clear distance from each side of the item to the nearest wall or object. */
export function gaps(item: Placed, house: House, items: Item[], selfId?: string): Gap[] {
  const b = itemBounds(item), obs = obstacles(house, items, item, selfId), out: Gap[] = []
  for (const side of ['w', 'e', 'n', 's'] as Side[]) {
    const horizontal = side === 'w' || side === 'e'
    let best: { dist: number; o: Obstacle } | undefined
    for (const o of obs) {
      const cross = horizontal ? Math.min(b.y + b.d, o.y + o.d) - Math.max(b.y, o.y) : Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x)
      if (cross <= 1) continue
      const dist = side === 'w' ? b.x - o.x - o.w : side === 'e' ? o.x - b.x - b.w : side === 'n' ? b.y - o.y - o.d : o.y - b.y - b.d
      if (dist > -2 && (!best || dist < best.dist)) best = { dist: Math.max(0, dist), o }
    }
    if (!best) continue
    const { o, dist } = best
    const mid = horizontal
      ? (Math.max(b.y, o.y) + Math.min(b.y + b.d, o.y + o.d)) / 2
      : (Math.max(b.x, o.x) + Math.min(b.x + b.w, o.x + o.w)) / 2
    const from = side === 'w' ? { x: b.x, y: mid } : side === 'e' ? { x: b.x + b.w, y: mid } : side === 'n' ? { x: mid, y: b.y } : { x: mid, y: b.y + b.d }
    const to = side === 'w' ? { x: b.x - dist, y: mid } : side === 'e' ? { x: b.x + b.w + dist, y: mid } : side === 'n' ? { x: mid, y: b.y - dist } : { x: mid, y: b.y + b.d + dist }
    out.push({ side, dist: Math.round(dist), from, to, wall: o.wall, obstacle: o })
  }
  return out
}

function faceSnap(b: Rect, obs: Obstacle[], horizontal: boolean, reach: number) {
  const [lo, size, c0, c1] = horizontal ? [b.x, b.w, b.y, b.y + b.d] : [b.y, b.d, b.x, b.x + b.w]
  let best = reach, delta: number | null = null
  const attempt = (v: number) => { if (Math.abs(v) < best) { best = Math.abs(v); delta = v } }
  for (const o of obs) {
    const [a, s, p, q] = horizontal ? [o.x, o.w, o.y, o.y + o.d] : [o.y, o.d, o.x, o.x + o.w]
    const cross = Math.min(c1, q) - Math.max(c0, p)
    if (cross > 1) { attempt(a - lo - size); attempt(a + s - lo) }
    else if (!o.wall && cross > -600) { attempt(a - lo); attempt(a + s - lo - size) }
  }
  return delta
}

/** Snaps to walls and neighbours, otherwise to a 1 cm grid. */
export function snap(item: Placed, house: House, items: Item[], selfId: string | undefined, reach: number): Point {
  const b = itemBounds(item), obs = obstacles(house, items, item, selfId)
  // Prefer a neighbour's exact edge and depth over the grid on a kitchen run.
  if (cabinets.includes(item.product) && item.rot % 90 === 0) {
    const near = items.filter(o=>!o.hidden && o.id!==selfId && cabinets.includes(o.product) && o.rot%90===0 && o.z===item.z)
    let best=Infinity, shift:Point|undefined
    for(const o of near){
      const r=itemBounds(o)
      for(const x of [r.x-b.w,r.x+r.w,r.x,r.x+r.w-b.w])for(const y of [r.y-b.d,r.y+r.d,r.y,r.y+r.d-b.d]){
        if(x!==r.x-b.w && x!==r.x+r.w && y!==r.y-b.d && y!==r.y+r.d) continue
        const dx=x-b.x,dy=y-b.y,dist=Math.hypot(dx,dy)
        if(dist<best && Math.max(Math.abs(dx),Math.abs(dy))<reach && !obs.some(v=>Math.min(x+b.w,v.x+v.w)-Math.max(x,v.x)>1 && Math.min(y+b.d,v.y+v.d)-Math.max(y,v.y)>1)){
          best=dist;shift={x:item.x+dx,y:item.y+dy}
        }
      }
    }
    if(shift)return shift
  }
  const dx = faceSnap(b, obs, true, reach) ?? Math.round(b.x / 10) * 10 - b.x
  const dy = faceSnap(b, obs, false, reach) ?? Math.round(b.y / 10) * 10 - b.y
  return { x: Math.round((item.x + dx) * 2) / 2, y: Math.round((item.y + dy) * 2) / 2 }
}

/** All members get the same correction, strictly along the dragged axis. */
export function snapAxis(members: Item[], others: Item[], house: House, axis: 'x' | 'y' | 'z', by: number, reach: number) {
  let best = reach, correction = 0
  const attempt = (delta: number) => {
    if (Math.abs(delta) < best) { best = Math.abs(delta); correction = delta }
  }
  for (const member of members) {
    if (member.hidden) continue
    const candidate = { ...member, [axis]: member[axis] + by }
    if (axis !== 'z') {
      const delta = faceSnap(itemBounds(candidate), obstacles(house, others, candidate), axis === 'x', best)
      if (delta !== null) attempt(delta)
      continue
    }
    attempt(-candidate.z)
    const polys = itemPolys(candidate)
    for (const o of others) {
      if (o.hidden || flat(o)) continue
      const top = onTop(candidate, o) ? topZ(candidate, o) : o.z + o.h
      const above = top - candidate.z, below = o.z - candidate.z - candidate.h
      if (Math.min(Math.abs(above), Math.abs(below)) >= best) continue
      if (itemPolys(o).some(q => polys.some(p => overlaps(p, q)))) { attempt(above); attempt(below) }
    }
  }
  return by + Math.round(correction * 2) / 2
}

const rotFor: Record<Side, number> = { n: 0, e: 90, s: 180, w: 270 }
/** Turns the back of a dropped piece towards the wall it was dropped next to. */
export function orient(p: Product, at: Point, house: House): number {
  const r = roomAt(house, at.x, at.y)
  if (!r || isFree(p)) return 0
  const near = ([['n', at.y - r.y], ['s', r.y + r.d - at.y], ['w', at.x - r.x], ['e', r.x + r.w - at.x]] as [Side, number][])
    .sort((a, b) => a[1] - b[1])[0]
  return near[1] < p.d / 2 + 400 ? rotFor[near[0]] : 0
}

function* spots(p: Product, r: Room): Generator<Placed> {
  const base = newItem(p)
  if (isFree(p)) {
    const cx = r.x + r.w / 2, cy = r.y + r.d / 2
    for (const rot of [0, 90]) {
      const [w, d] = rot ? [p.d, p.w] : [p.w, p.d]
      if (w > r.w || d > r.d) continue
      const seen: Point[] = []
      for (let x = r.x + w / 2; x <= r.x + r.w - w / 2 + 0.5; x += 100)
        for (let y = r.y + d / 2; y <= r.y + r.d - d / 2 + 0.5; y += 100) seen.push({ x, y })
      seen.push({ x: cx, y: cy })
      seen.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
      for (const s of seen) yield { ...base, ...s, rot }
    }
    return
  }
  const sides: Side[] = r.w >= r.d ? ['n', 's', 'w', 'e'] : ['w', 'e', 'n', 's']
  for (const side of sides) {
    const along = side === 'n' || side === 's' ? r.w : r.d, across = along === r.w && (side === 'n' || side === 's') ? r.d : r.w
    if (p.w > along || p.d > across) continue
    const steps: number[] = []
    for (let t = p.w / 2; t < along - p.w / 2; t += 50) steps.push(t)
    steps.push(along - p.w / 2)
    for (const t of steps) {
      const rot = rotFor[side]
      yield side === 'n' ? { ...base, rot, x: r.x + t, y: r.y + p.d / 2 }
        : side === 's' ? { ...base, rot, x: r.x + t, y: r.y + r.d - p.d / 2 }
        : side === 'w' ? { ...base, rot, x: r.x + p.d / 2, y: r.y + t }
        : { ...base, rot, x: r.x + r.w - p.d / 2, y: r.y + t }
    }
  }
}
// The centre ray often crosses the floor far beyond a wall at eye level.
// Keep the target along the viewing direction, inside the visitor's room.
export function lookPoint(house: House, eye: Point & { yaw: number; pitch: number; z: number }, fly: boolean) {
  const here = roomAt(house, eye.x, eye.y)
  const dx = -Math.sin(eye.yaw), dy = Math.cos(eye.yaw)
  const floor = eye.pitch < -0.01 ? eye.z / Math.tan(-eye.pitch) : Infinity
  let distance = Number.isFinite(floor) ? floor : 1800
  if (here && (!fly || eye.z <= house.ceiling)) {
    const edge = (at: number, dir: number, lo: number, size: number) =>
      Math.abs(dir) < 1e-8 ? Infinity : ((dir > 0 ? lo + size : lo) - at) / dir
    distance = Math.min(distance,  eye.pitch > -0.25 ? 1800 : Infinity,
      edge(eye.x, dx, here.x, here.w), edge(eye.y, dy, here.y, here.d))
  }
  const point = { x: eye.x + dx * distance, y: eye.y + dy * distance }
  const aimed = roomAt(house, point.x, point.y)
  const room = fly && eye.z > house.ceiling ? aimed ?? here : here ?? aimed
  return { point, room }
}

export function insideRoom(aim: Point, room: Room, w: number, d: number) {
  const clamp = (v: number, a: number, span: number, size: number) =>
    size >= span ? a + span/2 : Math.max(a+size/2, Math.min(Math.round(v), a+span-size/2))
  return {x: clamp(aim.x, room.x, room.w, w), y: clamp(aim.y, room.y, room.d, d)}
}

/** Prefer the aimed point, then nearby clear positions in the same room. */
export function placeNear(p: Product, room: Room, house: House, items: Item[], aim: Point) {
  const base = newItem(p)
  const distance = (v: Point) => Math.hypot(v.x - aim.x, v.y - aim.y)
  if (portable(base)) {
    const surfaces: Placed[] = []
    for (const b of items) {
      if (!worktop(b) || roomAt(house, b.x, b.y)?.id !== room.id) continue
      const exact = fitTop({ ...base, x: aim.x, y: aim.y, rot: b.rot, z: topZ(base, b) }, b)
      if (exact) surfaces.push(exact)
      surfaces.push(...surfaceSlots(base, b))
    }
    const hit = surfaces.sort((a,b) => distance(a) - distance(b)).find(v => !issues(v,house,items).length)
    if (hit) return hit
    base.z = 0
  }
  const rot = orient(p, aim, house)
  const options = [rot, (rot + 90) % 360].flatMap(angle => {
    const [w,d] = angle % 180 ? [p.d,p.w] : [p.w,p.d]
    if (w > room.w || d > room.d) return []
    const {x,y} = insideRoom(aim, room, w, d)
    const result = [{...base,x,y,rot:angle}]
    for (let radius=150;radius<=1500;radius+=150) {
      for (let step=0;step<12;step++) {
        const a = step * Math.PI / 6
        const nx = Math.round(x + radius*Math.cos(a)), ny = Math.round(y + radius*Math.sin(a))
        if (nx >= room.x+w/2 && nx <= room.x+room.w-w/2 && ny >= room.y+d/2 && ny <= room.y+room.d-d/2)
          result.push({...base,x:nx,y:ny,rot:angle})
      }
    }
    return result
  })
  return options.sort((a,b)=>distance(a)-distance(b)).find(v=>!issues(v,house,items).length)
    ?? autoPlace(p,room,house,items)
}

/** First free position in a room, keeping doors usable and windows uncovered when possible. */
export function autoPlace(p: Product, room: Room, house: House, items: Item[]): Placed | null {
  const candidate = newItem(p)
  if (portable(candidate)) {
    const preferred = ['monitor', 'screen', 'mount', 'printer3d'].includes(p.kind) ? ['desk', 'liftdesk']
      : p.cat === 'Bucătărie' ? ['kitchen'] : ['cabinet', 'table']
    const rank = (i: Item) => Number(preferred.includes(productById(i.product)!.kind))
    const tops = items.filter(i => worktop(i) && roomAt(house, i.x, i.y)?.id === room.id)
    for (const base of tops.sort((a,b) => rank(b) - rank(a))) {
      for (const pos of surfaceSlots(candidate, base)) if (!issues(pos, house, items).length) return pos
    }
  }
  const windows = house.walls.flatMap((w) => w.openings.filter((o) => o.kind !== 'door').map((o) => {
    const r = openingRect(w, o)
    return { sill: o.sill, poly: rectPoly({ x: r.x, y: r.y - 300, w: r.w, d: r.d + 600 }) }
  }))
  let fallback: Placed | null = null
  for (const s of spots(p, room)) {
    if (portable(candidate)) s.z = 0
    if (issues(s, house, items).length) continue
    if (!isFree(p) && windows.some((w) => s.z + s.h > w.sill && itemPolys(s).some((q) => overlaps(q, w.poly)))) { fallback ??= s; continue }
    return s
  }
  return fallback
}
export const itemRoom = (house: House, i: Point) => roomAt(house, i.x, i.y)
export const polysBounds = (p: Poly[]) => aabb(p.flat())
