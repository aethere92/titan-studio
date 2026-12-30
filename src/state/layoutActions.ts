import { useWalker } from './walker'
import { ensureStanding } from './teleport'
import { emptyDesign } from './design'
import { activate, capture, makeLayout, remember, replaceRoom, trySetup, type Contents, type Layout, type Revision } from './layouts'
import { design, editApartment, end, toast, useStore } from './store'
import type { Setup } from './setups'
import type { RoomId } from '../model/types'

const { getState: get, setState: set } = useStore
const current = () => get().variants.find(v => v.id === get().activeId)!

export function previewSetup(setup: Setup, keepOwned = true) {
  end()
  if (get().incoming) return
  const next = trySetup(current().design, setup, keepOwned)
  const origin = get().preview?.origin ?? { room: get().room, pose: useWalker.getState(), fly: get().fly }
  set({ preview: { design: next, setup, keepOwned, origin }, selection: [], multi: false, replacing: false, details: null })
}
export function leavePreview() {
  const origin = get().preview?.origin
  if (!origin) return
  const { view, splitWalk } = get()
  set({ preview: null, selection: [], multi: false, replacing: false, details: null, room: origin.room, fly: origin.fly && (view === 'walk' || (view === 'split' && splitWalk)) })
  useWalker.setState({ ...origin.pose, path: [] })
}

function checkVisitor() {
  const { view, splitWalk, fly } = get()
  if (!fly && (view === 'walk' || (view === 'split' && splitWalk))) ensureStanding(null)
}

export function useLayout(id: string) {
  end()
  const l = current().layouts.find(x => x.id === id)
  if (l && !get().incoming) editApartment(a => activate(a, l), true)
}

export function addLayout(room: RoomId, name: string, data?: Contents) {
  end()
  const l = makeLayout(room, name, data ?? capture(design(), room))
  editApartment(a => activate({ ...a, layouts: [...a.layouts, l] }, l), true)
  checkVisitor()
  if (get().saving !== 'error') toast('Amenajare nouă · ' + l.name)
}

export function emptyRoom(room: RoomId) {
  const data = capture(current().design, room)
  return { ...data, items: data.items.filter(i => i.locked) }
}

export function roomDesign(l: Layout) {
  return replaceRoom({ ...emptyDesign(), house: current().design.house }, l.room, l.data)
}

export function editLayout(id: string, fn: (l: Layout) => Layout) {
  end()
  editApartment(a => ({ ...a, layouts: a.layouts.map(l => l.id === id ? fn(l) : l) }))
}

export function checkpoint(id: string, name: string) {
  editLayout(id, l => remember(l, name.trim().slice(0, 60) || 'Punct de revenire'))
  toast('Punct de revenire creat')
}

export function restoreRevision(id: string, revision: Revision) {
  end()
  const original = current().layouts.find(l => l.id === id)
  if (!original) return
  const l = { ...remember(original), data: revision.data, updated: Date.now() }
  editApartment(a => activate({ ...a, layouts: a.layouts.map(x => x.id === id ? l : x) }, l), true)
  checkVisitor()
  toast('Versiune restaurată. Starea anterioară este în istoric.')
}

export function deleteLayout(id: string) {
  end()
  const a = current(), removed = a.layouts.find(l => l.id === id)
  if (!removed) return
  const layouts = a.layouts.filter(l => l.id !== id), other = layouts.find(l => l.room === removed.room)
  if (!other) return
  const next = { ...a, layouts }
  editApartment(() => removed.active ? activate(next, other) : next, removed.active)
  if (removed.active) checkVisitor()
}
