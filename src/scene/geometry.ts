import { drawModule } from './detail/modules'
import type * as T from 'three'
import { equipment, productById } from '../catalog/products'
import type { Item } from '../model/types'
import { bedCover, draws, Kit } from './detail'
import { config } from '../catalog/kitchen'
import { itemMaterial } from './materials'

export interface Piece { geometry: T.BufferGeometry; material: T.Material; shadow: boolean }
const cache = new Map<string, Piece[]>()
/** Kinds whose copies differ from each other: two bookcases side by side never hold the same books. */
const varied = new Set(['shelf', 'plant', 'sofa', 'corner', 'picture', 'bed'])
const mark = (id: string) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973; return n }
/** `loaded`: the detailed model is on screen, so only what it lacks (bedding) is still drawn. */
export function itemPieces(i: Pick<Item, 'product' | 'w' | 'd' | 'h' | 'color' | 'kitchen' | 'living'> & { id?: string; x?: number; y?: number }, loaded = false): Piece[] {
  const p = productById(i.product); if (!p || (loaded && p.kind !== 'bed')) return []
  const seed = mark(p.id) + (varied.has(p.kind) && i.x !== undefined ? 1 + (mark(i.id ?? '') % 6) : 0), key = [p.id, i.w, i.d, i.h, i.color, JSON.stringify(i.kitchen), JSON.stringify(i.living), loaded, seed].join('|')
  let out = cache.get(key)
  if (!out) {
    const size = equipment.includes(p) ? p : i
    const k = new Kit(size.w, size.d, size.h, seed)
    const draw = loaded ? bedCover : draws[p.kind]
    if(i.kitchen) drawModule(k,p,size.w,size.d,size.h,i.color ?? p.color,i.kitchen)
    else draw(k, p, size.w, size.d, size.h, i.color ?? p.color, i.living)
    const grain = i.kitchen && config(p.id, i.kitchen).topGrain
    out = [...k.out].filter(([, b]) => !b.empty).map(([skin, b]) => {
      const geometry = b.build()
      if (size !== i) geometry.scale(i.w / size.w, i.h / size.h, i.d / size.d)
      return { geometry, material: itemMaterial(skin, grain), shadow: !['glass', 'sheer', 'led', 'screen'].includes(skin) && i.h > 40 }
    })
    if (cache.size > 250) cache.clear()
    cache.set(key, out)
  }
  return out
}
