import { getHouse, roomAt } from '../model/house'
import type { Design, Finishes, House, Item, RoomId } from '../model/types'
import { sanitize, uid } from './design'
import { isCurrent, setups, withSetup, type Setup } from './setups'

export const rooms: RoomId[] = ['living', 'bucatarie', 'dormitor', 'baie', 'hol', 'balcon', 'debara1', 'debara2']
export const zone = (id: RoomId): RoomId => id === 'degajament' ? 'baie' : id
export const parts = (room: RoomId): RoomId[] => room === 'baie' ? ['baie', 'degajament'] : [room]
export interface Contents { items: Item[]; finishes: Partial<Finishes> }
export interface Revision { at: number; name?: string; data: Contents }
export interface Layout {
  id: string; room: RoomId; name: string; active: boolean; favorite?: boolean
  updated: number; data: Contents; history: Revision[]
}
export interface Variant { id: string; name: string; design: Design; updated: number; layouts: Layout[] }

// Include objects centred on a wall in the nearest room instead of losing them on a switch.
function owner(h: House, i: Item) {
  const match = roomAt(h, i.x, i.y)
  if (match) return zone(match.id)
  let distance = Infinity, best: RoomId = 'living'
  for (const r of h.rooms) {
    const d = Math.hypot(Math.max(0, r.x - i.x, i.x - r.x - r.w), Math.max(0, r.y - i.y, i.y - r.y - r.d))
    if (d < distance) { best = zone(r.id); distance = d }
  }
  return best
}

export function capture(d: Design, room: RoomId): Contents {
  const h = getHouse(d.house)
  return { items: d.items.filter(i => owner(h, i) === room), finishes: Object.fromEntries(parts(room).map(k => [k, d.finishes[k]])) }
}

export function replaceRoom(d: Design, room: RoomId, data: Contents): Design {
  const h = getHouse(d.house)
  const rest = d.items.filter(i => owner(h, i) !== room)
  const ids = new Set(rest.map(i => i.id))
  const items = data.items.map(i => ids.has(i.id) ? { ...i, id: uid() } : i)
  return { ...d, items: [...rest, ...items], finishes: { ...d.finishes, ...data.finishes } }
}

export function makeLayout(room: RoomId, name: string, data: Contents, updated = Date.now()): Layout {
  return { id: uid(), room, name: name.trim().slice(0, 60) || 'Amenajare nouă', data, updated, active: true, history: [] }
}

export function apartment(id: string, name: string, design: Design, updated = Date.now()): Variant {
  const layouts = rooms.map(room => {
    const data = capture(design, room)
    const template = setups.find(s => s.room === room && isCurrent(design, s))
    return makeLayout(room, template?.name ?? (data.items.length ? name : 'Cameră goală'), data, updated)
  })
  return { id, name, design, updated, layouts }
}

// Local room snapshots are sanitised like apartment files. Only the matching finishes belong here.
export function readApartment(raw: Variant) {
  const a = apartment(String(raw.id), String(raw.name).slice(0, 60), sanitize(raw.design, Infinity), Number(raw.updated) || 0)
  if (!Array.isArray(raw.layouts)) return a
  a.layouts = a.layouts.flatMap(base => {
    const room = base.room
    const read = (data: Contents) => {
      const d = sanitize(data, Infinity)
      return { items: d.items, finishes: Object.fromEntries(parts(room).map(k => [k, d.finishes[k]])) }
    }
    const group = raw.layouts.filter(l => l.room === room)
    if (!group.length) return [base]
    const current = group.find(l => l.active) ?? group[0]
    return group.map(l => ({
      ...makeLayout(room, String(l.name), l === current ? base.data : read(l.data), Number(l.updated) || 0),
      id: String(l.id), active: l === current, favorite: !!l.favorite,
      history: l.history.map(r => ({ at: Number(r.at), name: r.name, data: read(r.data) })),
    }))
  })
  return a
}

export function remember(l: Layout, name?: string, at = Date.now()): Layout {
  let auto = 0
  const history = [{ at, name, data: l.data }, ...l.history].filter(r => r.name || ++auto <= 12)
  return { ...l, history }
}

/** Only at a gesture boundary. A cross-room drag updates both affected layouts. */
export function sync(a: Variant, now = Date.now()): Variant {
  const layouts = a.layouts.map(l => {
    if (!l.active) return l
    const data = capture(a.design, l.room), old = l.data
    if (old.items.length === data.items.length && old.items.every((i, k) => i === data.items[k]) &&
      parts(l.room).every(k => data.finishes[k] === old.finishes[k])) return l
    const last = l.history[0]
    const next = !last || now - last.at > 60_000 ? remember(l, undefined, now) : l
    return { ...next, data, updated: now }
  })
  return { ...a, layouts }
}

export function activate(a: Variant, target: Layout): Variant {
  const layouts = a.layouts.map(l => l.room !== target.room ? l : { ...l, active: l.id === target.id })
  return { ...a, layouts, updated: Date.now(), design: replaceRoom(a.design, target.room, target.data) }
}

/** Keep fixed pieces and optionally owned items, consuming one matching template item per piece. */
export function trySetup(d: Design, setup: Setup, keepOwned: boolean) {
  const room = setup.room, source = capture(d, room)
  const data = capture(withSetup({ ...d, items: [] }, setup), room)
  const kept = source.items.filter(i => i.locked || (keepOwned && i.owned))
  for (const i of kept) {
    const match = data.items.findIndex(x => x.product === i.product)
    if (match >= 0) data.items.splice(match, 1)
  }
  data.items.push(...kept)
  return replaceRoom(d, room, data)
}
