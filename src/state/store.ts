import { create } from 'zustand'
import type { Design, Finish, Item, Overrides, RoomId, Side, Surface } from '../model/types'
import { snapAngle } from '../model/geometry'
import { getHouse } from '../model/house'
import { snap, type Placed } from '../model/placement'
import { emptyDesign, sanitize, uid } from './design'
import { exampleDesign, sketchDesign } from './seed'
import { withSetup, type Setup } from './setups'

export type View = 'plan' | 'split' | '3d' | 'walk'
export type Panel = 'setups' | 'catalog' | 'finishes' | 'dims' | null
export interface Variant { id: string; name: string; design: Design; updated: number }

interface State {
  variants: Variant[]
  activeId: string
  /** A design opened from a link, shown read-only until it is saved. */
  incoming: { name: string; design: Design } | null
  past: Design[]
  future: Design[]
  selected: string | null
  room: RoomId | null
  view: View
  /** Camera used by the 3D pane in split view. */
  splitWalk: boolean
  panel: Panel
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

const KEY = 'titan-studio.v2', SEED = 3
function restore(): Pick<State, 'variants' | 'activeId'> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const variants: Variant[] = (raw?.variants ?? []).map((v: Variant) => ({
      id: String(v.id), name: String(v.name).slice(0, 60), updated: Number(v.updated) || 0, design: sanitize(v.design),
    }))
    // The example was rebuilt from the room setups: people who already have variants get it next to theirs.
    if (variants.length && raw.seed !== SEED && !variants.some((v) => v.id === 'japandi')) variants.push({ id: 'japandi', name: 'Japandi, toată casa', design: { ...exampleDesign(), house: variants[0].design.house }, updated: Date.now() })
    if (variants.length) return { variants, activeId: variants.some((v) => v.id === raw.activeId) ? raw.activeId : variants[0].id }
  } catch { /* unreadable storage: start fresh */ }
  const now = Date.now()
  return { activeId: 'exemplu', variants: [
    { id: 'schita', name: 'Ca pe schiță', design: sketchDesign(), updated: now },
    { id: 'exemplu', name: 'Exemplu mobilat', design: exampleDesign(), updated: now },
  ] }
}

export const useStore = create<State>(() => ({
  ...restore(), incoming: null, past: [], future: [], selected: null, room: null,
  view: 'walk', fly: false, splitWalk: false, panel: null, walls: 'auto', showDoors: false, pickObjects: false, help: true, paintRoom: null, surface: 'walls', dimFocus: null, showDims: true, measuring: false, dragging: false, toast: null,
}))
const { getState: get, setState: set } = useStore
const HELP = 'titan-studio.help'
try { if (localStorage.getItem(HELP) === 'off') set({ help: false }) } catch { /* private mode */ }
export function showHelp(help: boolean) { set({ help }); try { localStorage.setItem(HELP, help ? 'on' : 'off') } catch { /* private mode */ } }

const fallback = emptyDesign()
export const designOf = (s: State): Design => s.incoming?.design ?? s.variants.find((v) => v.id === s.activeId)?.design ?? fallback
export const useDesign = () => useStore(designOf)
export const useHouse = () => useStore((s) => getHouse(designOf(s).house))
export const useSelected = () => useStore((s) => (s.selected ? designOf(s).items.find((i) => i.id === s.selected) : undefined))
export const design = () => designOf(get())

let timer: ReturnType<typeof setTimeout> | undefined
function persist() {
  timer = undefined
  const { variants, activeId } = get()
  try { localStorage.setItem(KEY, JSON.stringify({ variants, activeId, seed: SEED })) }
  catch { toast('Browserul nu mai are loc pentru salvare. Descarcă variantele ca fișier.') }
}
useStore.subscribe((s, p) => {
  if (s.variants === p.variants && s.activeId === p.activeId) return
  clearTimeout(timer); timer = setTimeout(persist, 300)
})
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); persist() } })

let toastKey = 0
export const toast = (text: string) => set({ toast: { text, key: ++toastKey } })

/* ---------- editing ---------- */
let gesture: Design | null = null
function write(next: Design) {
  set((s) => ({ variants: s.variants.map((v) => (v.id === s.activeId ? { ...v, design: next, updated: Date.now() } : v)) }))
}
function editable() {
  if (!get().incoming) return true
  toast('Salvează varianta primită ca să o poți edita.')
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
  const before = gesture; gesture = null
  if (cancel) write(before)
  else if (before !== design()) set((s) => ({ past: [...s.past.slice(-79), before], future: [] }))
  set({ dragging: false })
}
let idle: ReturnType<typeof setTimeout> | undefined
/** Rapid small edits (scrolling over a field, dragging a slider) become one undo step. */
export function nudge(fn: () => void) { clearTimeout(idle); begin(); fn(); idle = setTimeout(() => end(), 450) }
export function undo() {
  end()
  const { past, future, selected } = get(); if (!past.length || !editable()) return
  const prev = past[past.length - 1]
  set({ past: past.slice(0, -1), future: [design(), ...future], selected: prev.items.some((i) => i.id === selected) ? selected : null }); write(prev)
}
export function redo() {
  end()
  const { past, future, selected } = get(); if (!future.length || !editable()) return
  set({ past: [...past, design()], future: future.slice(1), selected: future[0].items.some((i) => i.id === selected) ? selected : null }); write(future[0])
}

export const select = (id: string | null) => { if (get().selected !== id) set({ selected: id }) }
export function addItem(p: Placed): string | null {
  if (!editable()) return null
  const id = uid(); change((d) => ({ ...d, items: [...d.items, { id, ...p }] })); set({ selected: id }); return id
}
export const patchItem = (id: string, patch: Partial<Item>) =>
  change((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))
/** Moves an item under the pointer, snapping to walls and neighbours. */
export function moveItem(id: string, x: number, y: number, reach: number) {
  const d = design(), item = d.items.find((i) => i.id === id); if (!item) return
  const p = snap({ ...item, x, y }, getHouse(d.house), d.items, id, reach)
  if (p.x !== item.x || p.y !== item.y) patchItem(id, p)
}
export const rotateItem = (id: string, by: number) => {
  const i = design().items.find((x) => x.id === id); if (i) patchItem(id, { rot: (((i.rot + by) % 360) + 360) % 360 })
}
/** Turns an item to an angle that comes from a drag. */
export const turnItem = (id: string, deg: number, fine: boolean) => patchItem(id, { rot: snapAngle(deg, fine) })
export function removeItem(id: string) { change((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })); if (get().selected === id && !get().incoming) set({ selected: null }) }
export function duplicateItem(id: string) {
  const i = design().items.find((x) => x.id === id); if (!i) return
  const { id: _, ...rest } = i; addItem({ ...rest, x: i.x + 150, y: i.y + 150 })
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
/** Rearranges one room as a single undo step. */
export const applySetup = (s: Setup) => { end(); change((d) => withSetup(d, s)); if (!get().incoming) set({ selected: null }) }
/** Measured dimensions describe the real apartment, so they apply to every saved variant. */
export function setDimension(key: keyof Overrides, mm: number | null) {
  if (!editable()) return
  const apply = (h: Overrides): Overrides => { const n = { ...h }; if (mm === null) delete n[key]; else n[key] = mm; return n }
  set((s) => ({ past: [], future: [], variants: s.variants.map((v) => ({ ...v, design: { ...v.design, house: apply(v.design.house) } })) }))
}

/* ---------- variants ---------- */
const clean = { past: [], future: [], selected: null }
export const openVariant = (id: string) => { end(); set({ activeId: id, incoming: null, ...clean }) }
export function createVariant(name: string, from: Design) {
  end(); const id = uid(); set((s) => ({ variants: [...s.variants, { id, name: name.trim().slice(0, 60) || 'Variantă nouă', design: from, updated: Date.now() }], activeId: id, incoming: null, ...clean })); return id
}
export const renameVariant = (id: string, name: string) => set((s) => ({ variants: s.variants.map((v) => (v.id === id ? { ...v, name: name.trim().slice(0, 60) || v.name } : v)) }))
export function deleteVariant(id: string) {
  set((s) => { const rest = s.variants.filter((v) => v.id !== id); return rest.length ? { variants: rest, activeId: s.activeId === id ? rest[0].id : s.activeId, ...clean } : s })
}
export const blankDesign = (): Design => ({ ...emptyDesign(), house: design().house })
export const receive = (incoming: State['incoming']) => { end(); set({ incoming, ...clean }) }
