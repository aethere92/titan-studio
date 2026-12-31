import type { Design, Item, RoomId } from '../model/types'
import { sanitize } from '../state/design'
import { parts, rooms, type Contents, type Layout, type Variant } from '../state/layouts'

// The wire format is a map of independent records. No tab state, credentials,
// camera, selection or local undo stacks ever enter the project.
export type Records = Record<string, unknown>
export interface Snapshot {
  revision: number
  data: Records
}
const clean = <T>(x: T): T =>
  JSON.parse(JSON.stringify(x, (key, value) => (value === false && ['locked', 'owned', 'hidden'].includes(key) ? undefined : value)))
const canonical = (x: unknown) =>
  JSON.stringify(x, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map(k => [k, v[k]]),
        )
      : v,
  )
const equal = (a: unknown, b: unknown) => a === b || canonical(a) === canonical(b)

export function serialize(v: Variant): Records {
  const data: Records = { version: 1, name: v.name, house: v.design.house }
  for (const l of v.layouts) {
    if (l.active) data['active:' + l.room] = l.id
    data['layout:' + l.id] = { room: l.room, name: l.name, favorite: !!l.favorite }
    for (const room of parts(l.room)) data['finish:' + l.id + ':' + room] = l.data.finishes[room]
    for (const i of l.data.items) data['item:' + l.id + ':' + i.id] = i
    // Automatic changes have server revision history. Keep deliberate checkpoints.
    for (const r of l.history) if (r.name) data['checkpoint:' + l.id + ':' + r.at] = r
  }
  return clean(data)
}

const invalid = (): never => {
  throw new Error('Configurația din cloud este incompletă sau necesită o versiune mai nouă.')
}
function contents(raw: Contents, room: RoomId): Contents {
  const d = sanitize(raw, 2000)
  if (d.items.length !== raw.items.length) invalid()
  d.items.forEach((item, k) => {
    const id = raw.items[k].id
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) invalid()
    item.id = id
  })
  return { items: d.items, finishes: Object.fromEntries(parts(room).map(r => [r, d.finishes[r]])) }
}

export function deserialize(id: string, data: Records, previous?: Variant): Variant {
  if (data.version !== 1 || typeof data.name !== 'string' || !data.name.trim()) return invalid()
  const design: Design = sanitize({ house: data.house })
  const updated = Date.now(),
    layouts: Layout[] = []
  const entries = Object.entries(data)
  for (const [key, value] of entries) {
    if (!key.startsWith('layout:')) continue
    const lid = key.slice(7),
      meta = value as Layout
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(lid) || !rooms.includes(meta.room) || typeof meta.name !== 'string') invalid()
    const active = data['active:' + meta.room] === lid
    const raw: Contents = { items: [], finishes: {} }
    for (const room of parts(meta.room)) raw.finishes[room] = data['finish:' + lid + ':' + room] as Design['finishes'][RoomId]
    const history: Layout['history'] = []
    for (const [k, v] of entries) {
      if (k.startsWith('item:' + lid + ':')) raw.items.push(v as Item)
      if (k.startsWith('checkpoint:' + lid + ':')) {
        const r = v as Layout['history'][number]
        if (typeof r.name !== 'string' || !Number.isSafeInteger(r.at)) invalid()
        history.push({ name: r.name, at: r.at, data: contents(r.data, meta.room) })
      }
    }
    const body = contents(raw, meta.room)
    const old = previous?.layouts.find(l => l.id === lid)
    if (old) {
      const byId = new Map(old.data.items.map(i => [i.id, i]))
      body.items = body.items.map(i => (equal(i, byId.get(i.id)) ? byId.get(i.id)! : i))
      history.push(...old.history.filter(h => !h.name))
    }
    layouts.push({
      id: lid,
      name: meta.name,
      active,
      room: meta.room,
      favorite: !!meta.favorite,
      data: body,
      updated: old && equal(old.data, body) ? old.updated : updated,
      history: history.sort((a, b) => b.at - a.at),
    })
    if (active) {
      design.items.push(...body.items)
      Object.assign(design.finishes, body.finishes)
    }
  }
  if (rooms.some(r => !layouts.some(l => l.room === r && l.active)) || new Set(design.items.map(i => i.id)).size !== design.items.length)
    invalid()
  const v = { id, name: data.name, design, updated, layouts }
  // Reject unsupported records, missing parents and lossy imports before autosaving.
  if (!equal(serialize(v), data)) invalid()
  return v
}

export function diff(base: Records, next: Records) {
  const patch: Records = {}
  for (const k of new Set([...Object.keys(base), ...Object.keys(next)])) {
    if (!equal(base[k], next[k])) patch[k] = next[k] ?? null
  }
  return patch
}

export function merge(base: Records, local: Records, remote: Records) {
  const result = { ...remote },
    conflicts: string[] = []
  for (const [k, v] of Object.entries(diff(base, local))) {
    if (!equal(base[k], remote[k]) && !equal(local[k], remote[k])) conflicts.push(k)
    if (v === null) delete result[k]
    else result[k] = v
  }
  if (!conflicts.length) {
    try {
      deserialize('merge', result)
    } catch {
      conflicts.push('layout')
    }
  }
  return { data: result, conflicts }
}
