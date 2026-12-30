import { useSyncExternalStore } from 'react'
export type Tab = 'object' | 'catalog' | 'save' | 'surfaces'
export type Entry = { id: string; name: string }
export type Product = Entry & {
  type: string
  w: number
  d: number
  h: number
  url?: string
  brand?: string
  bed?: boolean
  slide?: boolean
  mirror?: boolean
  doors?: number
  drawers?: number
  short?: number
  left?: boolean
}
type Review = {
  name: string
  changes: { label: string; conflict: boolean }[] | null
}
interface Studio {
  clickWalk: boolean
  measuring: boolean
  wallHeight: number
  japandi: boolean
  received: string
  review: Review | null
  dirty: boolean
  draftName: string
  field: number
  surfaceKey: string
  surfaceKeys: string[]
  finish: string
  room: string
  mode: string
  layout: number
  three: boolean
  overview: boolean
  showcase: boolean
  tab: Tab
  saved: Entry[]
  active: string
  chosen: boolean
  nearby: Entry[]
  pieces: (Entry & { product?: Product })[]
  hidden: Entry[]
  collisions: Entry[]
  current: string
  custom: boolean
  undo: boolean
  redo: boolean
  conflict: string
  dimensions: string
  message: string
  catalogNote: string
}
let state: Studio = {
  clickWalk: false,
  measuring: false,
  wallHeight: 0,
  japandi: false,
  received: '',
  draftName: '',
  review: null,
  dirty: false,
  field: 76,
  surfaceKey: '',
  surfaceKeys: [],
  finish: 'original',
  room: 'Sufragerie',
  mode: 'model',
  layout: 3,
  three: true,
  overview: false,
  showcase: false,
  tab: 'object',
  saved: [],
  active: '',
  chosen: false,
  nearby: [],
  pieces: [],
  hidden: [],
  collisions: [],
  current: '',
  custom: false,
  undo: false,
  redo: false,
  conflict: '',
  dimensions: '',
  message: '',
  catalogNote: '',
}
const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function publish(patch: Partial<Studio>) {
  if (
    (Object.keys(patch) as (keyof Studio)[]).every((k) => state[k] === patch[k])
  )
    return
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
}
export const useStudio = () => useSyncExternalStore(subscribe, () => state)
export function tab(tab: Tab) {
  publish({ tab })
  document.getElementById('studioEdit')?.scrollTo(0, 0)
}
export const commands = {
  kitchenStyle: (on: boolean) => {},
  walkToggle: () => {},
  ruler: () => {},
  clearRuler: () => {},
  height: (cm: number) => {},
  fov: (value: number) => {},
  surface: (key: string) => {},
  finish: (id: string, all: boolean) => {},
  tool: (name: Tab, room: string) => {},
  perspective: (v: string) => {},
  layout: (id: number) => {},
  add: (product: Product) => {},
  deselect: () => {},
  select: (id: string) => {},
  hide: (id: string) => {},
  reveal: (id: string) => {},
  load: (id: string) => {},
  save: () => {},
  share: async (): Promise<{ url: string; recorded: boolean }> => {
    throw Error()
  },
  merge: (accepted: number[]) => {},
  preset: (id: number) => {},
  rename: () => {},
  remove: () => {},
}
