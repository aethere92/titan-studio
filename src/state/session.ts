import { readLighting } from '../light/settings'
import { categories, type Category } from '../catalog/products'
import { getHouse } from '../model/house'
import type { Design, RoomId } from '../model/types'
import { sanitize, uid } from './design'
import { previewSetup } from './layoutActions'
import { setups } from './setups'
import { receive, useStore } from './store'
import { lens, useWalker } from './walker'

const key = 'titan-studio.workspace.v1'
type State = ReturnType<typeof useStore.getState>
interface Cameras {
  plan?: { room: RoomId | null; x: number; y: number; k: number }
  orbit?: { room: RoomId | null; eye: number[]; target: number[] }
  resumeWalk?: boolean
  fov?: number
}
export const cameras: Cameras = {}
export interface CatalogFilters {
  q: string
  cat: Category | 'device' | null
  fits: boolean
  limit: number
  top: number
  source?: string
  brand?: string
  sort?: string
  mode?: '' | 'favorites' | 'recent'
  layout?: 'grid' | 'list'
  w?: string
  d?: string
  h?: string
}
export const filters: { catalog?: CatalogFilters; replacement?: CatalogFilters } = {}

// Only durable tools and preferences. Never resume a pointer gesture or a route.
function workspace(s: State) {
  const { activeId, view, room, panel, walls, showDoors, splitWalk, pickObjects, fly, paintRoom, surface,
    showDims, measuring, selection, multi, replacing, details, incoming, preview } = s
  const active = s.variants.find(v => v.id === activeId)!
  return {
    activeId, list: s.list, heat: s.heat, volumes: s.volumes, axes: s.axes, updated: active.updated, minutes: s.minutes, lighting: s.lighting, help: s.help, view, room, panel, walls, showDoors, splitWalk, pickObjects, fly, paintRoom, surface,
    showDims, measuring, selection, multi, replacing, details, incoming,
    preview: preview && { id: preview.setup.id, keepOwned: preview.keepOwned, origin: preview.origin },
    ids: active.design.items.map(i => i.id), filters, plan: cameras.plan, orbit: cameras.orbit,
    pose: { ...useWalker.getState(), path: [] }, fov: lens.fov,
  }
}

function save() {
  const s = useStore.getState()
  const state = workspace(s)
  if (s.cloud) {
    // Restore only this tab's tools and viewpoint. Never replay a stale
    // selection, undo stack or preview over a newer shared revision.
    try {
      sessionStorage.setItem(key + '.cloud', JSON.stringify({
        ...state, ids: [], selection: [], incoming: null, preview: null, details: null,
      }))
    } catch { /* storage disabled */ }
    return
  }
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...state, past: s.past, future: s.future }))
  } catch {
    // Large undo stacks can exceed a tab's quota. Preserve the workspace first.
    try { sessionStorage.setItem(key, JSON.stringify(state)) } catch { /* storage disabled */ }
  }
}

function restore() {
  const data = sessionStorage.getItem(useStore.getState().cloud ? key + '.cloud' : key)
  if (!data || location.hash.startsWith('#plan=')) return
  const saved = JSON.parse(data) as ReturnType<typeof workspace> & Pick<State, 'past' | 'future'>
  const s = useStore.getState(), active = s.variants.find(v => v.id === s.activeId)!
  if (saved.activeId !== active.id || !['walk', 'split', '3d', 'plan'].includes(saved.view)) return
  const rooms = getHouse(active.design.house).rooms
  const validRoom = (id: RoomId | null) => rooms.some(r => r.id === id) ? id : null
  const { view, panel, walls, showDoors, splitWalk, pickObjects, fly, surface, showDims, measuring, details, pose } = saved
  useStore.setState({
    list: !!saved.list, heat: !!saved.heat, volumes: saved.volumes ?? true, axes: !!saved.axes,
    help: saved.help ?? s.help,
    lighting: readLighting(saved.lighting),
    minutes: Number.isInteger(saved.minutes) && saved.minutes >= 0 && saved.minutes < 1440 ? saved.minutes : 600,
    view, room: validRoom(saved.room), panel, walls, showDoors, splitWalk, pickObjects, fly,
    paintRoom: validRoom(saved.paintRoom), surface, showDims, measuring, details: details === 2 || details === 1 ? details : null,
  })
  // Local designs get fresh object IDs on import. Rebind history and selection
  // only if another tab hasn't changed the apartment since this snapshot.
  if (!s.cloud && saved.updated === active.updated && saved.ids.length === active.design.items.length) {
    const ids = new Map(saved.ids.map((id, i) => [id, active.design.items[i].id]))
    const selection = saved.selection.flatMap(id => ids.has(id) ? [ids.get(id)!] : [])
    const rebind = (raw: Design) => {
      const d = sanitize(raw, Infinity)
      d.items.forEach((item, index) => {
        const old = raw.items[index].id
        if (!ids.has(old)) ids.set(old, uid())
        item.id = ids.get(old)!
      })
      return d
    }
    useStore.setState({
      selection, multi: !!selection.length && saved.multi, replacing: selection.length === 1 && saved.replacing,
      past: saved.past?.map(rebind) ?? [], future: saved.future?.map(rebind) ?? [],
    })
    if (saved.incoming) receive({ ...saved.incoming, design: sanitize(saved.incoming.design) })
    const template = setups.find(x => x.id === saved.preview?.id)
    if (template && saved.preview && !saved.incoming) {
      previewSetup(template, saved.preview.keepOwned)
      useStore.setState({ preview: { ...useStore.getState().preview!, origin: saved.preview.origin } })
    }
  }
  for (const mode of ['catalog', 'replacement'] as const) {
    const value = saved.filters?.[mode]
    if (value && (!value.cat || value.cat === 'device' || categories.includes(value.cat))) filters[mode] = value
  }
  if (pose && [pose.x, pose.y, pose.z, pose.yaw, pose.pitch].every(Number.isFinite)) {
    useWalker.setState({ ...pose, path: [] })
    cameras.resumeWalk = view === 'walk' || (view === 'split' && splitWalk)
    if (saved.fov >= 30 && saved.fov <= 90) cameras.fov = saved.fov
  }
  const { plan, orbit } = saved
  if (plan && [plan.x, plan.y, plan.k].every(Number.isFinite) && plan.k > 0) cameras.plan = plan
  if (orbit && orbit.eye.length === 3 && orbit.target.length === 3 && [...orbit.eye, ...orbit.target].every(Number.isFinite)) cameras.orbit = orbit
}

export function restoreWorkspace() {
  try { restore() } catch { /* a stale tab must never block the apartment */ }
}

export function installSession() {
  restoreWorkspace()
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => { if (document.hidden) save() })
}
