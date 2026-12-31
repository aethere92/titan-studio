import { productById } from '../catalog/products'
import { defaultFinishes } from '../model/finishes'
import { rooms } from './layouts'
import type { Design, RoomId } from '../model/types'
import { sanitize } from './design'

const PREFIX = '#plan='
const MAX_LINK = 60_000, MAX_RAW = 400_000

/** Only what differs from the defaults goes in the link, as positional arrays. */
export function pack(name: string, d: Design, room?: RoomId) {
  const base = defaultFinishes()
  return {
    v: 1, room, n: name, h: d.house,
    i: d.items.map((i) => {
      const p = productById(i.product), same = p && p.w === i.w && p.d === i.d && p.h === i.h
      const extra = i.group || i.hidden
      return [i.product, i.x, i.y, i.rot, i.z, i.color ?? 0, ...(same && !extra && !i.owned && !i.locked ? [] : [i.w, i.d, i.h]), ...(i.owned || i.locked || extra ? [!!i.owned, !!i.locked] : []), ...(extra ? [i.group ?? 0, !!i.hidden] : [])]
    }),
    f: Object.fromEntries(Object.entries(d.finishes).filter(([k, f]) => JSON.stringify(f) !== JSON.stringify(base[k as keyof typeof base]))),
  }
}
export function unpack(raw: unknown): { name: string; design: Design; room?: RoomId } {
  const o = raw as { room?: RoomId; v?: unknown; n?: unknown; h?: unknown; i?: unknown; f?: unknown }
  if (!o || typeof o !== 'object' || o.v !== 1) throw new Error('Versiune necunoscută')
  const items = (Array.isArray(o.i) ? o.i : []).filter(Array.isArray).map(([product, x, y, rot, z, color, w, d, h, owned, locked, group, hidden]) => ({ product, x, y, rot, z, color, w, d, h, owned, locked, group, hidden }))
  return { ...(o.room && rooms.includes(o.room) && { room: o.room }), name: String(o.n ?? '').slice(0, 60) || 'Configurație primită', design: sanitize({ house: o.h, items, finishes: o.f }) }
}

const b64 = (b: Uint8Array) => { let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') }
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

// Set only inside the protected Pages build. Local Opus links remain portable.
declare const __TITAN_LINK_KEY__: string
export const protectedLinks = typeof __TITAN_LINK_KEY__ !== 'undefined'
const linkKey = () => crypto.subtle.importKey('raw', unb64(__TITAN_LINK_KEY__), 'AES-GCM', false, ['encrypt', 'decrypt'])

export async function encode(name: string, d: Design, room?: RoomId) {
  const stream = new Blob([JSON.stringify(pack(name, d, room))]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = await new Response(stream).arrayBuffer()
  if (!protectedLinks) return b64(new Uint8Array(bytes))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await linkKey(), bytes)
  return 'v2.' + b64(iv) + '.' + b64(new Uint8Array(encrypted))
}
export async function decode(code: string) {
  if (code.length > MAX_LINK) throw new Error('Link prea mare')
  const parts = code.split('.')
  let bytes: BlobPart
  if (parts[0] === 'v2') {
    if (!protectedLinks || parts.length !== 3) throw new Error('Link protejat')
    bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(parts[1]) }, await linkKey(), unb64(parts[2]))
  } else bytes = unb64(code)
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []; let size = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if ((size += value.length) > MAX_RAW) { await reader.cancel(); throw new Error('Link prea mare') }
    chunks.push(value as Uint8Array<ArrayBuffer>)
  }
  return unpack(JSON.parse(await new Blob(chunks).text()))
}
export const makeLink = async (name: string, d: Design, room?: RoomId) => location.origin + location.pathname + PREFIX + (await encode(name, d, room))
export const linkCode = (hash: string) => (hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : null)
