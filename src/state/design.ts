import { readLiving } from '../catalog/living'
import { configurable, readKitchen } from '../catalog/kitchen'
import { productById } from '../catalog/products'
import { defaultFinishes, floors, paints } from '../model/finishes'
import { sketch, sketchKeys } from '../model/sketch'
import type { Design, Finishes, Item, Overrides, RoomId } from '../model/types'

export const emptyDesign = (): Design => ({ house: {}, items: [], finishes: defaultFinishes() })
let n = 0
export const uid = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6)

const num = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const hex = /^#[0-9a-f]{6}$/i

/** Links and files are untrusted. Keeps known fields inside sane limits and drops everything else. */
export function sanitize(raw: unknown, limit = 300): Design {
  if (!isObj(raw)) throw new Error('Date invalide')
  const house: Overrides = {}
  if (isObj(raw.house)) for (const k of sketchKeys) {
    const v = num(raw.house[k], k === 'balconyDoorW' ? 0 : 5, 15000)
    if (v !== null && v !== sketch[k].mm) house[k] = Math.round(v)
  }
  const items: Item[] = []
  for (const r of Array.isArray(raw.items) ? raw.items.slice(0, limit) : []) {
    if (!isObj(r) || typeof r.product !== 'string') continue
    const p = productById(r.product)
    const x = num(r.x, -5000, 30000), y = num(r.y, -5000, 30000)
    if (!p || x === null || y === null) continue
    const living = readLiving(p,r.living)
    const kitchen = configurable(p.id) ? readKitchen(r.kitchen) : undefined
    items.push({
      ...(living && { living }),
      ...(kitchen && { kitchen }),
      id: uid(), product: p.id, x, y, z: num(r.z, 0, 5000) ?? 0, rot: (((num(r.rot, -3600, 3600) ?? 0) % 360) + 360) % 360,
      w: num(r.w, 10, 8000) ?? p.w, d: num(r.d, 10, 8000) ?? p.d, h: num(r.h, 1, 5000) ?? p.h,
      ...(typeof r.group === 'string' && /^[a-z0-9_-]{1,60}$/i.test(r.group) && { group: r.group }),
      ...(typeof r.label === 'string' && r.label.trim() && { label: r.label.trim().slice(0,60) }),
      ...(typeof r.group === 'string' && typeof r.groupLabel === 'string' && r.groupLabel.trim() && { groupLabel: r.groupLabel.trim().slice(0,60) }),
      ...(r.hidden === true && { hidden: true }),
      ...(r.owned === true && { owned: true }), ...(r.locked === true && { locked: true }),
      ...(typeof r.color === 'string' && hex.test(r.color) ? { color: r.color } : {}),
    })
  }
  const finishes: Finishes = defaultFinishes()
  if (isObj(raw.finishes)) for (const id of Object.keys(finishes) as RoomId[]) {
    const f = raw.finishes[id]
    if (!isObj(f)) continue
    if (floors.some((x) => x.id === f.floor)) finishes[id].floor = f.floor as string
    if (paints.some((x) => x.id === f.walls)) finishes[id].walls = f.walls as string
    const sides: Finishes[RoomId]['sides'] = {}
    // Older variants stored a single accent wall.
    const from = isObj(f.sides) ? f.sides : isObj(f.accent) ? { [String(f.accent.side)]: f.accent.color } : {}
    for (const k of ['n', 'e', 's', 'w'] as const) if (paints.some((x) => x.id === from[k])) sides[k] = from[k] as string
    if (Object.keys(sides).length) finishes[id].sides = sides
  }
  return { house, items, finishes }
}
