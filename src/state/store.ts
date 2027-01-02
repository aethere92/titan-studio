import { defaults, type Lighting } from '../light/settings'
import { create } from 'zustand'
import type { Design, Finish, Item, Overrides, RoomId, Side, Surface } from '../model/types'
import { productById, type Product } from '../catalog/products'
import { snapAngle } from '../model/geometry'
import { carry, align, extent, fitTop, portable, support, topZ, worktop, type Alignment } from '../model/editor'
import { getHouse, roomAt } from '../model/house'
import { newItem, snap, snapAxis, type Placed } from '../model/placement'
import { emptyDesign, uid } from './design'
import { exampleDesign, sketchDesign } from './seed'
import type { useWalker } from './walker'
import type { Setup } from './setups'
import { apartment, capture, replaceRoom, readApartment, sync, type Variant } from './layouts'
export type { Variant } from './layouts'

export type View = 'plan' | 'split' | '3d' | 'walk'
export type Panel = 'setups' | 'catalog' | 'finishes' | 'dims' | 'checks' | null


interface State {
  cloud: boolean
  list: boolean
  copied: number
  marquee: boolean
  axes: boolean
  heat: boolean
  volumes: boolean
  variants: Variant[]
  activeId: string
  /** A design opened from a link, shown read-only until it is saved. */
  incoming: { name: string; design: Design; room?: RoomId } | null
  preview: {
    design: Design; setup: Setup; keepOwned: boolean
    origin: { room: RoomId | null; pose: ReturnType<typeof useWalker.getState>; fly: boolean }
  } | null
  saving: 'saved' | 'pending' | 'error'
  past: Design[]
  future: Design[]
  selection: string[]
  multi: boolean
  replacing: boolean
  details: 0 | 1 | 2 | null
  hoverItem?: string
  locate?: Item
  pickingList?: boolean
  gapFocus?: { id: string; side: Side }
  room: RoomId | null
  view: View
  tourFull: boolean
  /** Camera used by the 3D pane in split view. */
  splitWalk: boolean
  panel: Panel
  lighting: Lighting
  minutes: number
  walls: 'auto' | 'low' | 'high'
  /** Door leaves in 3D and in the tour. Hidden they leave the openings free. */
  showDoors: boolean
  /** In the tour, clicks walk; objects react only while this is on. */
  pickObjects: boolean
  help: boolean
  /** Free camera in the tour: no walls, no floor. */
  fly: boolean
  /** What the finishes panel is painting. */
  paintRoom: RoomId | null
  surface: Surface
  /** Dimension pointed at in the panel, drawn on the plan. */
  dimFocus: keyof Overrides | null
  showDims: boolean
  measuring: boolean
  dragging: boolean
  toast: { text: string; key: number } | null
}

const KEY = 'titan-studio.v3', SEED = 3
let unreadable = false
function restore(): Pick<State, 'variants' | 'activeId'> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('titan-studio.v2') ?? 'null')
    const variants: Variant[] = (raw?.variants ?? []).map(readApartment)
    // The example was rebuilt from the room setups: people who already have variants get it next to theirs.
    if (variants.length && raw.seed !== SEED && !variants.some((v) => v.id === 'japandi')) variants.push(apartment('japandi', 'Japandi, toată casa', { ...exampleDesign(), house: variants[0].design.house }))
    if (variants.length) return { variants, activeId: variants.some((v) => v.id === raw.activeId) ? raw.activeId : variants[0].id }
  } catch { unreadable = true }
  const now = Date.now()
  return { activeId: 'exemplu', variants: [
    apartment('schita', 'Ca pe schiță', sketchDesign(), now),
    apartment('exemplu', 'Exemplu mobilat', exampleDesign(), now),
  ] }
}

export const useStore = create<State>(() => ({
  cloud: false, list: false, copied: 0, marquee: false, axes: false, heat: false, volumes: true,
  ...restore(), incoming: null, preview: null, saving: 'saved', past: [], future: [], selection: [], multi: false, replacing: false, details: null, room: null,
  view: 'walk', tourFull: false, minutes: 600, lighting: defaults, fly: false, splitWalk: false, panel: null, walls: 'auto', showDoors: false, pickObjects: false, help: true, paintRoom: null, surface: 'walls', dimFocus: null, showDims: true, measuring: false, dragging: false, toast: null,
}))
const { getState: get, setState: set } = useStore
const HELP = 'titan-studio.help'
try { if (localStorage.getItem(HELP) === 'off') set({ help: false }) } catch { /* private mode */ }
export function showHelp(help: boolean) { set({ help }); try { localStorage.setItem(HELP, help ? 'on' : 'off') } catch { /* private mode */ } }

export const useApartment = () => useStore(s => s.variants.find(v => v.id === s.activeId)!)
const fallback = emptyDesign()
export const designOf = (s: State): Design => s.preview?.design ?? s.incoming?.design ?? s.variants.find((v) => v.id === s.activeId)?.design ?? fallback
export const useDesign = () => useStore(designOf)
export const useHouse = () => useStore((s) => getHouse(designOf(s).house))
export const useSelected = () => useStore((s) => (s.selection.length ? designOf(s).items.find((i) => i.id === s.selection[0]) : undefined))
export const design = () => designOf(get())

let timer: ReturnType<typeof setTimeout> | undefined
function persist() {
  timer = undefined
  if (get().cloud) return
  const { variants, activeId } = get()
  if (unreadable) {
    set({ saving: 'error' })
    toast('Nu am putut citi datele locale. Salvarea este oprită pentru a le proteja.')
    return
  }
  try {
    localStorage.setItem(KEY, JSON.stringify({ variants, activeId, seed: SEED }))
    set({ saving: 'saved' })
  }
  catch { set({ saving: 'error' }); toast('Salvare eșuată. Verifică spațiul disponibil în browser.') }
}
useStore.subscribe((s, p) => {
  if (s.cloud || typeof window === 'undefined' || (s.variants === p.variants && s.activeId === p.activeId)) return
  // Returning from a shared project does not modify the local collection.
  if (p.cloud && s.variants === local?.variants) return
  clearTimeout(timer)
  // Commit an explicit save or a configuration switch before reporting success.
  if (s.activeId !== p.activeId || p.incoming || p.preview) return persist()
  if (s.saving !== 'pending') set({ saving: 'pending' })
  timer = setTimeout(persist, 300)
})

let toastKey = 0
export const toast = (text: string) => set({ toast: { text, key: ++toastKey } })

// The previous v2 key stays intact as a fallback for the original app.
if (typeof window !== 'undefined') {
  if (unreadable || !localStorage.getItem(KEY)) persist()
  window.addEventListener('pagehide', () => {
    end()
    if (timer) { clearTimeout(timer); persist() }
  })
}

/* ---------- editing ---------- */
let gesture: Design | null = null
// Catalog counts and room warnings only need the committed positions, not every drag frame.
export const useSidebarItems = () => useStore(s => (s.dragging && gesture ? gesture : designOf(s)).items)
export function editApartment(fn: (a: Variant) => Variant, reset = false) {
  set(s => ({
    variants: s.variants.map(a => a.id === s.activeId ? fn(a) : a),
    ...(reset && { ...clean, incoming: null }),
  }))
}
function write(next: Design) {
  editApartment(a => {
    const changed = { ...a, design: next, updated: Date.now() }
    return gesture ? changed : sync(changed)
  })
}
function editable() {
  if (get().preview) { toast('Salvează previzualizarea ca amenajare nouă pentru a o edita.'); return false }
  if (!get().incoming) return true
  toast('Salvează copia primită ca să o poți edita.')
  return false
}
function change(fn: (d: Design) => Design) {
  if (!editable()) return
  const before = design(), next = fn(before)
  if (next === before) return
  if (!gesture) set((s) => ({ past: [...s.past.slice(-79), before], future: [] }))
  write(next)
}
/** Everything between begin and end is one undo step. */
export function begin() { if (editable() && !gesture) { gesture = design(); set({ dragging: true }) } }
export function end(cancel = false) {
  if (!gesture) return
  clearTimeout(idle)
  const before = gesture; gesture = null
  if (cancel) write(before)
  else if (before !== design()) {
    editApartment(sync)
    set((s) => ({ past: [...s.past.slice(-79), before], future: [] }))
  }
  set({ dragging: false })
}
let idle: ReturnType<typeof setTimeout> | undefined
/** Rapid small edits (scrolling over a field, dragging a slider) become one undo step. */
export function nudge(fn: () => void) { clearTimeout(idle); begin(); fn(); idle = setTimeout(() => end(), 450) }
export function undo() {
  end()
  const { past, future } = get(); if (!past.length || !editable()) return
  const prev = past[past.length - 1]
  set({ past: past.slice(0, -1), future: [design(), ...future], ...validSelection(prev) }); write(prev)
}
export function redo() {
  end()
  const { past, future } = get(); if (!future.length || !editable()) return
  set({ past: [...past, design()], future: future.slice(1), ...validSelection(future[0]) }); write(future[0])
}

function validSelection(d: Design) {
  const selection = expand(get().selection, d.items)
  return { selection, multi: get().multi && !!selection.length, replacing: false }
}

export function select(id: string | null) {
  if (get().preview) return
  set({ pickingList: false, selection: id ? expand([id]) : [], multi: false, replacing: false, details: null })
}
export const additive = (e: Pick<MouseEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>) => e.shiftKey || e.ctrlKey || e.metaKey
export function pickItem(id: string, extend = false) {
  const { preview, selection, multi, incoming } = get()
  if (preview || incoming) return
  if (!extend && !multi) {
    if (!selection.includes(id)) select(id)
    return
  }
  end()
  const members = expand([id])
  const next = selection.includes(id) ? selection.filter(k => !members.includes(k)) : expand([...selection, id])
  set({ selection: next, multi: multi && !!next.length, replacing: false })
}

function expand(ids: string[], items = design().items, includeHidden = false) {
  const keys = new Set(items.filter(i => ids.includes(i.id) && i.group).map(i => i.group))
  return items.filter(i => (includeHidden || !i.hidden) && (ids.includes(i.id) || keys.has(i.group))).map(i => i.id)
}
export function selectionMembers(items: Item[], ids: string[]) {
  const members = new Set(expand(ids, items, true))
  return items.filter(i => members.has(i.id))
}
export function selectMany(ids: string[]) {
  if (get().preview || get().incoming) return
  set({ selection: expand(ids), multi: false, replacing: false, details: null })
}
export function groupSelection(join: boolean) {
  end()
  const ids = get().selection, group = join ? uid() : undefined
  if (join && ids.length < 2) return
  const old = new Set(design().items.filter(i => ids.includes(i.id) && i.group).map(i => i.group))
  change(d => ({ ...d, items: d.items.map(i => ids.includes(i.id) ? { ...i, group, groupLabel: undefined } : old.has(i.group) ? { ...i, group: undefined, groupLabel: undefined } : i) }))
  set({ multi: false })
}
export function editRows(ids: string[], patch: Pick<Partial<Item>, 'label' | 'groupLabel' | 'hidden' | 'locked'> | 'delete') {
  end()
  const items = design().items.filter(i => ids.includes(i.id))
  if (!items.length || !editable()) return
  if (patch === 'delete' && items.some(i => i.locked)) return toast('Deblochează piesele înainte de ștergere.')
  change(d => {
    if (patch !== 'delete') return { ...d, items: d.items.map(i => ids.includes(i.id) ? { ...i, ...patch } : i) }
    const affected = new Set(items.map(i => i.group).filter(Boolean))
    const remaining = d.items.filter(i => !ids.includes(i.id))
    for (const unit of unitsFor(remaining)) {
      if (unit.length === 1 && affected.has(unit[0].group)) {
        const i = unit[0]
        remaining[remaining.indexOf(i)] = { ...i, group: undefined, groupLabel: undefined }
      }
    }
    return { ...d, items: remaining }
  })
  set(validSelection(design()))
}
export function toggleHidden(item: Item) {
  end()
  patchItem(item.id, { hidden: !item.hidden })
  set(validSelection(design()))
}
function transform(changes: Map<string, Item>) {
  const original = design().items
  const items = carry(original, changes, gesture?.items)
  if (items.some((i, k) => i.locked && i !== original[k])) return toast('Deblochează piesele înainte de a le muta.')
  change(d => ({ ...d, items }))
}
export function unitsFor(items: Item[]) {
  const sets = new Map<string, Item[]>()
  for (const i of items) {
    const key = i.group ?? ':' + i.id
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key)!.push(i)
  }
  return [...sets.values()]
}
export function arrange(axis: 'x' | 'y', how: Alignment, reference?: string) {
  end()
  const ids = expand(get().selection, design().items, true)
  const items = design().items.filter(i => ids.includes(i.id))
  const units = unitsFor(items)
  if (!items.length) return
  if (units.length === 1) {
    const b = extent(items), size = axis === 'x' ? 'w' : 'd'
    const room = roomAt(getHouse(design().house), items[0].x, items[0].y)
    if (!room) return toast('Așază întâi piesa în cameră.')
    const delta = room[axis] + (room[size] - b[size]) / 2 - b[axis]
    return translate(get().selection, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0)
  }
  const changes = align(units, axis, how, reference)
  if (changes) transform(changes)
  else toast('Lasă loc între cele două piese de la capete.')
}
let clipboard: Item[] = []
export function copySelection() {
  const all = design().items
  const ids = new Set(expand(get().selection, all, true))
  if (!ids.size) return
  clipboard = all.filter(i => {
    if (ids.has(i.id)) return true
    const base = portable(i) && support(i, all)
    return base && ids.has(base.id)
  })
  set({ copied: clipboard.length })
  toast(clipboard.length === 1 ? 'Obiect copiat' : clipboard.length + ' obiecte copiate')
}
export function pasteSelection() {
  if (!clipboard.length || !editable()) return
  end()
  const {room} = get(), h = getHouse(design().house), target = h.rooms.find(r => r.id === room)
  const b = extent(clipboard), cx = b.x + b.w / 2, cy = b.y + b.d / 2
  const transfer = target && roomAt(h, cx, cy)?.id !== room
  const exists = (dx: number) => design().items.some(i => i.product === clipboard[0].product && i.x === clipboard[0].x + dx && i.y === clipboard[0].y + dx)
  let delta = 0
  while (exists(delta)) delta += 150
  const dx = transfer ? target.x + target.w / 2 - cx : delta, dy = transfer ? target.y + target.d / 2 - cy : delta
  set({ toast: null })
  const copies = unitsFor(clipboard).flatMap(unit => {
    const group = unit.length > 1 ? uid() : undefined
    return unit.map(i => ({ ...i, id: uid(), group, locked: false, x: i.x + dx, y: i.y + dy }))
  })
  change(d => ({ ...d, items: [...d.items, ...copies] }))
  selectMany(copies.map(i => i.id))
}

export function replaceItem(product: Product) {
  end()
  const { selection } = get()
  const item = design().items.find(i => i.id === selection[0])
  if (!item || item.locked || selection.length !== 1 || !editable()) return
  const { id, x, y, z, rot } = item
  const next = { ...newItem(product), id, x, y, z, rot }
  transform(new Map([[id, next]]))
  set({ replacing: false })
}

export function addItem(p: Placed): string | null {
  if (!editable()) return null
  if (['k-opal','k-spot','k-rattan'].includes(p.product) && p.z===productById(p.product)?.z) p={...p,z:Math.max(0,getHouse(design().house).ceiling-p.h)}
  const id = uid(); change((d) => ({ ...d, items: [...d.items, { id, ...p }] })); select(id); return id
}
// Apply only the fields edited locally, in a single undo step.
export type KitchenEdit = { product: string; size?: Pick<Item,'h'|'z'>; color?: string; kitchen?: Item['kitchen'] }
export function kitchenPreview(i: Item, edit?: KitchenEdit): Item {
  if (!edit || i.product !== edit.product) return i
  return { ...i, ...(!i.locked && edit.size), color: edit.color ?? i.color, kitchen: edit.kitchen ? { ...i.kitchen, ...edit.kitchen } : i.kitchen }
}
export function applyKitchen(edits: Map<string, KitchenEdit>) {
  change(d => ({ ...d, items: d.items.map(i => kitchenPreview(i, edits.get(i.id))) }))
}
export function patchItem(id: string, patch: Partial<Item>) {
  if (design().items.find(i => i.id === id)?.locked && Object.keys(patch).some(k => ['x', 'y', 'z', 'rot', 'w', 'd', 'h'].includes(k))) {
    toast('Deblochează poziția din panoul obiectului.'); return
  }
  const current = design().items.find(i => i.id === id)
  if (!current) return
  const next = { ...current, ...patch }
  if (['x','y','z','rot','h'].some(k => k in patch)) return transform(new Map([[id, next]]))
  change(d => ({ ...d, items: d.items.map(i => i.id === id ? next : i) }))
}
/** Translate the whole selection in one edit. Snapping is calculated only
 *  for the grabbed item, never against a member of its own group. */
export function translate(ids: string[], dx: number, dy: number, dz = 0) {
  if (!ids.length || (!dx && !dy && !dz)) return
  const group = new Set(expand(ids, design().items, true))
  if (design().items.some(i => group.has(i.id) && i.locked)) return toast('Scoate piesele blocate din selecție sau deblochează-le.')
  const moving = design().items.filter(i => group.has(i.id))
  const lift = Math.max(-Math.min(...moving.map(i => i.z)), Math.min(dz, 5000 - Math.max(...moving.map(i => i.z))))
  transform(new Map(moving.map(i => [i.id, { ...i, x: i.x + dx, y: i.y + dy, z: i.z + lift }])))
}

export function moveOnAxis(ids: string[], axis: 'x' | 'y' | 'z', target: number, fine: boolean) {
  const d = design(), first = d.items.find(i => i.id === ids[0])
  if (!first) return
  let by = target - first[axis]
  if (!fine) {
    const members = selectionMembers(d.items, ids)
    const moving = new Set(members.map(i => i.id))
    // A worktop carries its original load. Never snap to that same load mid-drag.
    const original = gesture?.items ?? d.items
    for (const i of original) {
      if (moving.has(i.id) || !portable(i)) continue
      const base = support(i, original)
      if (base && moving.has(base.id)) moving.add(i.id)
    }
    const others = d.items.filter(i => !moving.has(i.id) && !i.hidden)
    by = snapAxis(members, others, getHouse(d.house), axis, by, 80)
  }
  translate(ids, axis === 'x' ? by : 0, axis === 'y' ? by : 0, axis === 'z' ? by : 0)
}

export function moveItem(id: string, x: number, y: number, reach: number) {
  const d = design(), item = d.items.find(i => i.id === id)
  if (!item) return
  const { selection } = get()
  const group = expand(selection.includes(id) ? selection : [id], d.items, true)
  const others = d.items.filter(i => !group.includes(i.id) && !i.hidden)
  const candidate = { ...item, x, y }
  if (reach && group.length === 1 && portable(item)) {
    // A tray or a floating shelf can cover another counter in plan.
    for (const base of others.filter(worktop).sort((a,b) => b.z+b.h-a.z-a.h)) {
      const pos = fitTop(candidate,base)
      if (pos) return translate(group, pos.x-item.x, pos.y-item.y, topZ(item,base)-item.z)
    }
    if (support(item, others)) candidate.z = 0
  }
  const p = snap(candidate, getHouse(d.house), others, id, reach)
  translate(group, p.x - item.x, p.y - item.y, candidate.z - item.z)
}
export const rotateItem = (id: string, by: number) => {
  const i = design().items.find((x) => x.id === id); if (i) patchItem(id, { rot: (((i.rot + by) % 360) + 360) % 360 })
}
/** Turns an item to an angle that comes from a drag. */
export const turnItem = (id: string, deg: number, fine: boolean) => patchItem(id, { rot: snapAngle(deg, fine) })
export function removeSelection() {
  end()
  const members = selectionMembers(design().items, get().selection)
  if (!members.length || !editable()) return
  if (members.some(i => i.locked)) return toast('Deblochează piesele înainte de a șterge selecția.')
  const ids = new Set(members.map(i => i.id))
  change(d => ({ ...d, items: d.items.filter(i => !ids.has(i.id)) }))
  select(null)
}
export function removeItem(id: string) {
  if (design().items.find(i => i.id === id)?.locked) return toast('Deblochează poziția din panoul obiectului.')
  if (!editable()) return
  change((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }))
  if (get().selection.includes(id)) set(validSelection(design()))
}
export function duplicateItem(id: string) {
  const i = design().items.find((x) => x.id === id); if (!i) return
  const { id: _, ...rest } = i; addItem({ ...rest, locked: false, x: i.x + 150, y: i.y + 150 })
}
export const setFinish = (room: RoomId, patch: Partial<Finish>) =>
  change((d) => ({ ...d, finishes: { ...d.finishes, [room]: { ...d.finishes[room], ...patch } } }))
/** Paints the floor, all walls (clearing single-wall colours) or one wall; null returns that wall to the room colour. */
export function paint(room: RoomId, surface: Surface, id: string | null) {
  if (surface === 'floor') return setFinish(room, { floor: id! })
  if (surface === 'walls') return setFinish(room, { walls: id!, sides: undefined })
  const sides: Partial<Record<Side, string>> = { ...design().finishes[room].sides }
  if (id) sides[surface] = id; else delete sides[surface]
  setFinish(room, { sides: Object.keys(sides).length ? sides : undefined })
}
/** Measured dimensions describe the real apartment, so they apply to every saved variant. */
export function setDimension(key: keyof Overrides, mm: number | null) {
  end()
  if (!editable()) return
  const apply = (h: Overrides): Overrides => { const n = { ...h }; if (mm === null) delete n[key]; else n[key] = mm; return n }
  set((s) => ({ past: [], future: [], variants: s.variants.map((v) => sync({ ...v, design: { ...v.design, house: apply(v.design.house) } })) }))
}

/* ---------- variants ---------- */
const clean = { preview: null, past: [], future: [], selection: [], multi: false, replacing: false, details: null }
export const openVariant = (id: string) => { end(); set({ activeId: id, incoming: null, ...clean }) }
export function createVariant(name: string, from: Design) {
  end()
  if (get().cloud) return
  const id = uid(), a = apartment(id, name.trim().slice(0, 60) || 'Configurație nouă', from)
  const base = get().variants.find(v => v.design === from)
  if (base) a.layouts = a.layouts.map(l => ({ ...l, name: base.layouts.find(x => x.active && x.room === l.room)!.name }))
  set(s => ({ variants: [...s.variants, a], activeId: id, incoming: null, ...clean }))
  return id
}
export const renameVariant = (id: string, name: string) => set((s) => ({ variants: s.variants.map((v) => (v.id === id ? { ...v, name: name.trim().slice(0, 60) || v.name } : v)) }))
export function deleteVariant(id: string) {
  end()
  set((s) => { const rest = s.variants.filter((v) => v.id !== id); return rest.length ? { variants: rest, activeId: s.activeId === id ? rest[0].id : s.activeId, ...clean } : s })
}
export const blankDesign = (): Design => ({ ...emptyDesign(), house: design().house })
export function receive(incoming: State['incoming']) {
  end()
  if (incoming?.room) {
    const room = incoming.room, base = get().variants.find(v => v.id === get().activeId)!
    const data = capture(incoming.design, room)
    incoming = { ...incoming, design: replaceRoom(base.design, room, data) }
  }
  set({ incoming, ...clean })
}

// Keep cloud data out of the local apartment collection. The original local
// project, including its undo stack, survives connecting and disconnecting.
let local: Pick<State, 'variants' | 'activeId' | 'past' | 'future' | 'saving'> | null = null
export function enterCloud(project: Variant) {
  end()
  const { variants, activeId, past, future } = get()
  if (!local) {
    if (timer) { clearTimeout(timer); persist() }
    local = { variants, activeId, past, future, saving: get().saving }
  }
  clipboard = []
  set({ ...clean, cloud: true, incoming: null, copied: 0, variants: [project], activeId: project.id, saving: 'saved', panel: null })
}

export function receiveCloud(project: Variant) {
  const s = get()
  if (!s.cloud || s.activeId !== project.id || s.dragging || s.preview || s.incoming) return false
  // Local undo must not revert a collaborator's work.
  set({ variants: [project], past: [], future: [], ...validSelection(project.design) })
  return true
}

export function leaveCloud(copy?: Variant) {
  if (!local) return
  end()
  const back = local
  clipboard = []
  const duplicate = copy && { ...copy, id: uid(), name: (copy.name + ' · copie').slice(0, 60) }
  set({
    ...clean, ...back, cloud: false, copied: 0, incoming: null, panel: null,
    ...(duplicate && { variants: [...back.variants, duplicate], activeId: duplicate.id, past: [], future: [] }),
  })
  local = null
}
