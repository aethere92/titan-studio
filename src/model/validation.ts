import { isFlat, productById } from '../catalog/products'
import { support } from './editor'
import { aabb, overlaps, placeRect, pointDistance, rectPoly, rotate, type Poly } from './geometry'
import { openingRect, roomAt, wallPieces } from './house'
import { itemPolys } from './placement'
import type { House, Item, Rect } from './types'
import { walkObstacles } from './walk'

export interface Zone {
  item: Item
  label: string
  poly: Poly
  bottom: number
  top: number
  conflicts: string[]
}

/** Approximate swept volumes in mm. Keep vertical limits, e.g. a drawer
 *  can open below an upper cabinet. Door sectors use the outer hinge. */
export function operatingZones(house: House, all: Item[]) {
  const items = all.filter(i => !i.hidden && !isFlat(productById(i.product)!))
  const solid = [
    ...house.walls.flatMap(w => wallPieces(w, house.ceiling)).map(b => ({ poly: rectPoly(b), bottom: b.z0, top: b.z1, name: 'Perete' })),
    ...house.solids.map(b => ({ poly: rectPoly(b), bottom: 0, top: house.ceiling, name: 'Stâlp sau ghenă' })),
  ]
  const furniture = items.flatMap(i => {
    const p = productById(i.product)!
    const body = { bottom: i.z, top: i.z + i.h, name: p.name, id: i.id }
    if (p.kind !== 'chair') return itemPolys(i).map(poly => ({ ...body, poly }))
    // Check the backrest separately so a tucked seat can clear a rising desk.
    const seat = i.z + Math.min(i.h, (p.seat ?? 450) + 60)
    return [
      { ...body, poly: itemPolys(i)[0], top: seat },
      { ...body, poly: placeRect({ x: -i.w / 2, y: -i.d / 2, w: i.w, d: i.d * 0.24 }, i), bottom: seat },
    ]
  })
  const zones: Zone[] = []
  const intersects = (a: Omit<Zone, 'conflicts'>, b: Pick<Zone, 'poly' | 'bottom' | 'top'>) =>
    a.bottom < b.top - 1 && a.top > b.bottom + 1 && overlaps(a.poly, b.poly)
  for (const i of items) {
    const p = productById(i.product)!,
      { w, d, h, z } = i,
      end = z + h
    const skip = new Set([i.id])
    function add(label: string, poly: Poly, bottom = z, top = end) {
      const area = { item: i, label, poly, bottom, top }
      const conflicts = new Set<string>()
      if (top > house.ceiling) conflicts.add('Tavan')
      for (const b of solid) if (intersects(area, b)) conflicts.add(b.name)
      for (const b of furniture) if (!skip.has(b.id) && intersects(area, b)) conflicts.add(b.name)
      zones.push({ ...area, conflicts: [...conflicts] })
    }
    const front = (depth: number, back = false) => placeRect({ x: -w / 2, y: back ? -d / 2 - depth : d / 2, w, d: depth }, i)
    if (p.id === 'k-dish' || p.id === 'dishwasher') add('Ușă MSV · 60 cm', front(600), z, z + Math.min(h, 680))
    else if (p.kind === 'liftdesk') {
      const rise = 1250 - h
      if (rise <= 0) continue
      const children = items.filter(c => support(c, items)?.id === i.id)
      children.forEach(c => skip.add(c.id))
      add('Birou ridicat la 125 cm', itemPolys(i)[0], end, end + rise)
      for (const c of children) add('Cursă · ' + productById(c.product)!.name, itemPolys(c)[0], c.z, c.z + c.h + rise)
    } else if (p.kind === 'printer3d') {
      for (const back of [false, true]) add('Pat imprimantă · ±15 cm', front(150, back), z + 25, z + 130)
    } else if (p.kind === 'swing') {
      for (const back of [false, true]) add('Balans · ±35 cm', front(350, back), z + 250, end)
    } else if (p.kind === 'chair') add('Retragere scaun · 55 cm', front(550, true))
    else if (p.drawers) add('Sertare', front(Math.min(d * 0.9, 550)))
    else if (!p.slide && (p.doors || p.kind === 'fridge' || p.kind === 'upper' || p.kind === 'cabinet')) {
      const n = p.doors || 1,
        width = w / n
      for (let k = 0; k < n; k++) {
        const dir = k % 2 || p.kind === 'fridge' ? -1 : 1
        const hinge = -w / 2 + (k + (dir < 0 ? 1 : 0)) * width
        const world = (x: number, y: number) => {
          const q = rotate({ x: hinge + dir * x, y: d / 2 + y }, i.rot)
          return { x: i.x + q.x, y: i.y + q.y }
        }
        const arc = Array.from({ length: 13 }, (_, j) => world(width * Math.cos((j * Math.PI) / 24), width * Math.sin((j * Math.PI) / 24)))
        add(p.kind === 'fridge' ? 'Frigider · balama dreapta' : 'Ușă ' + (k + 1), [world(0, 0), ...arc])
      }
    }
  }
  zones.forEach((a, k) => {
    for (const b of zones.slice(k + 1))
      if (a.item.id !== b.item.id && intersects(a, b)) {
        for (const [u, v] of [
          [a, b],
          [b, a],
        ]) {
          const label = 'Simultan cu ' + productById(v.item.product)!.name
          if (!u.conflicts.includes(label)) u.conflicts.push(label)
        }
      }
  })
  return zones
}

export const palette = ['#d44550', '#e9a828', '#169e76']
export interface Strip extends Rect {
  level: number
}
/** Flood from just inside the entrance. Include door thresholds while
 *  routing, but never let a path go around the building on the outside. */
export function circulation(h: House, items: Item[], radius = 250) {
  const step = 50,
    b = h.bounds,
    nx = Math.ceil(b.w / step),
    ny = Math.ceil(b.d / step)
  const cells = new Float32Array(nx * ny),
    seen = new Uint8Array(cells.length),
    queue: number[] = []
  const point = (k: number) => ({ x: b.x + ((k % nx) + 0.5) * step, y: b.y + (Math.floor(k / nx) + 0.5) * step })
  const doors = h.walls.flatMap(w => w.openings.filter(o => o.kind !== 'window').map(o => ({ ...openingRect(w, o), id: o.id })))
  const entry = doors.find(o => o.id === 'u-intrare')!
  for (let k = 0; k < cells.length; k++) {
    const { x, y } = point(k)
    if (roomAt(h, x, y) || doors.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d)) cells[k] = 400
  }
  for (const poly of walkObstacles(h, items)) {
    const r = aabb(poly)
    const right = Math.min(nx, Math.ceil((r.x + r.w + 400 - b.x) / step)),
      bottom = Math.min(ny, Math.ceil((r.y + r.d + 400 - b.y) / step))
    for (let y = Math.max(0, Math.floor((r.y - 400 - b.y) / step)); y < bottom; y++)
      for (let x = Math.max(0, Math.floor((r.x - 400 - b.x) / step)); x < right; x++) {
        const k = y * nx + x
        if (cells[k]) cells[k] = Math.min(cells[k], pointDistance(point(k), poly))
      }
  }
  const visit = (k: number) => {
    if (!seen[k] && cells[k] >= radius) {
      seen[k] = 1
      queue.push(k)
    }
  }
  for (let k = 0; k < cells.length; k++) {
    if (cells[k] < radius) continue
    const { x, y } = point(k),
      dist = y - entry.y - entry.d
    if (dist >= radius && dist < radius + step && x >= entry.x && x <= entry.x + entry.w) visit(k)
  }
  for (let j = 0; j < queue.length; j++) {
    const k = queue[j]
    visit(k - nx)
    visit(k + nx)
    if (k % nx) visit(k - 1)
    if (k % nx < nx - 1) visit(k + 1)
  }
  const strips: Strip[] = []
  for (let k = 0; k < cells.length; k++) {
    if (!cells[k]) continue
    const level = !seen[k] ? 0 : cells[k] < 400 ? 1 : 2
    const { x, y } = point(k),
      last = strips.at(-1)
    if (last && last.level === level && last.y === y - step / 2 && last.x + last.w === x - step / 2) last.w += step
    else strips.push({ x: x - step / 2, y: y - step / 2, w: step, d: step, level })
  }
  return strips
}
