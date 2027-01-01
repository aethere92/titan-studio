import { create } from 'zustand'
import { customId, customProduct, registerModels, type Product } from '../catalog/products'
import { sanitize, uid } from '../state/design'
import { parts, rooms, type Layout } from '../state/layouts'
import type { Setup } from '../state/setups'
import type { Design, RoomId } from '../model/types'
import { rpc } from './api'

type Entry = { id: string; name: string; metadata: Record<string, unknown> }
type Library = { models: Product[]; templates: Setup[]; published: Set<string>; publish: boolean; unavailable: boolean }
export const useLibrary = create<Library>(() => ({
  models: [],
  templates: [],
  published: new Set(),
  publish: false,
  unavailable: false,
}))
const local = new Map<string, Product>()
export const savedOnDevice = (id: string) => local.has(id)
let account: string | undefined
let generation = 0

// Binary files are separate from project JSON, snapshots and the catalog index.
async function storage<T>(mode: IDBTransactionMode, action: (tx: IDBTransaction) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('titan.models', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('index')
      req.result.createObjectStore('files')
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['index', 'files'], mode)
      const req = action(tx)
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

function model(entry: Entry) {
  const { w, d, h } = entry.metadata
  if (
    !customId(entry.id) ||
    typeof entry.name !== 'string' ||
    typeof w !== 'number' ||
    typeof d !== 'number' ||
    typeof h !== 'number' ||
    ![w, d, h].every(Number.isInteger) ||
    w < 10 ||
    w > 8000 ||
    d < 10 ||
    d > 8000 ||
    h < 1 ||
    h > 5000
  )
    return
  const p = customProduct(entry.id, entry.name, w, d, h)
  const thumb = entry.metadata.thumbnail
  if (typeof thumb === 'string' && thumb.length < 32000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(thumb))
    p.thumbnail = thumb
  return p
}
export function roomTemplate(entry: Entry): Setup | undefined {
  const raw = entry.metadata,
    room = raw.room as RoomId
  if (
    !customId(entry.id) ||
    typeof entry.name !== 'string' ||
    !rooms.includes(room) ||
    !Array.isArray(raw.items) ||
    raw.items.length > 300
  )
    return
  const d = sanitize(raw)
  if (d.items.length !== raw.items.length) return
  return {
    id: entry.id,
    name: entry.name,
    why: 'Șablon comun',
    room,
    covers: parts(room),
    originalHouse: d.house,
    finish: Object.fromEntries(parts(room).map(r => [r, d.finishes[r]])),
    rows: d.items.map(({ product, x, y, rot, w, d, h, z, color, hidden }) => [product, x, y, rot, { w, d, h, z, color, hidden }]),
  }
}
function rebuild() {
  const state = useLibrary.getState()
  const models = [...local.values()]
    .filter(p => !state.published.has(p.id))
    .concat(state.models.filter(p => state.published.has(p.id)))
  registerModels(models)
  useLibrary.setState({ models })
}
export async function refreshLibrary(user?: string) {
  const token = ++generation
  if (account !== user) {
    account = user
    useLibrary.setState({ models: [], templates: [], published: new Set(), publish: false, unavailable: false })
    rebuild()
  }
  try {
    const saved = (await storage('readonly', tx => tx.objectStore('index').getAll())) as Product[]
    if (token !== generation) return
    local.clear()
    for (const p of saved) if (customId(p.id)) local.set(p.id, p)
    rebuild()
  } catch {
    /* Private browsing may disable persistence. */
  }
  if (!user || token !== generation) return
  try {
    const response = await rpc<{ publish: boolean; entries: Entry[] }>('library', {})
    if (token !== generation) return
    const models: Product[] = [],
      templates: Setup[] = []
    for (const entry of response.entries) {
      if (entry.metadata.kind === 'model') {
        const p = model(entry)
        if (p) models.push(p)
      }
      if (entry.metadata.kind === 'room') {
        const setup = roomTemplate(entry)
        if (setup) templates.push(setup)
      }
    }
    const published = new Set(models.map(p => p.id))
    const all = [...local.values()].filter(p => !published.has(p.id)).concat(models)
    registerModels(all)
    useLibrary.setState({ models: all, templates, published, publish: response.publish, unavailable: false })
  } catch {
    if (token === generation) useLibrary.setState({ unavailable: true, publish: false })
  }
}

export async function modelBytes(id: string): Promise<ArrayBuffer> {
  if (!customId(id)) throw new Error('Model invalid')
  if (local.has(id)) {
    const bytes = await storage('readonly', tx => tx.objectStore('files').get(id))
    if (bytes) return bytes
  }
  const data = await rpc<string | null>('model', { asset: id })
  if (!data) throw new Error('Model indisponibil')
  return Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer
}
export async function saveModel(p: Product, bytes: ArrayBuffer) {
  await storage('readwrite', tx => {
    tx.objectStore('files').put(bytes, p.id)
    return tx.objectStore('index').put(p, p.id)
  })
  local.set(p.id, p)
  rebuild()
}
export async function removeDeviceModel(id: string) {
  if (!customId(id) || !local.has(id)) return
  await storage('readwrite', tx => {
    tx.objectStore('files').delete(id)
    return tx.objectStore('index').delete(id)
  })
  local.delete(id)
  rebuild()
}

export async function publishModel(p: Product, bytes: ArrayBuffer) {
  const data = new Uint8Array(bytes)
  const chunks: string[] = []
  for (let i = 0; i < data.length; i += 24576) chunks.push(btoa(String.fromCharCode(...data.subarray(i, i + 24576))))
  await rpc('publish', {
    asset: p.id,
    title: p.name,
    details: { kind: 'model', w: p.w, d: p.d, h: p.h, thumbnail: p.thumbnail },
    content: chunks.join(''),
  })
  await refreshLibrary(account)
}
export function privateModel(id: string) {
  return customId(id) && !useLibrary.getState().published.has(id)
}
export async function publishTemplate(layout: Layout, house: Design['house'], name: string) {
  const { items, finishes } = layout.data
  if (items.some(i => privateModel(i.product))) throw new Error('Publică mai întâi obiectele GLB locale din cameră.')
  if (items.length > 300) throw new Error('O cameră poate include cel mult 300 de obiecte.')
  const details = {
    kind: 'room',
    room: layout.room,
    house,
    finishes,
    items: items.map(({ product, x, y, z, w, d, h, rot, color, hidden }) => ({ product, x, y, z, w, d, h, rot, color, hidden })),
  }
  await rpc('publish', { asset: 'custom-' + uid(), title: name, details })
  await refreshLibrary(account)
}
