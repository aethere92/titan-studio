import { beforeEach, expect, it } from 'vitest'
import { addLayout, checkpoint, deleteLayout, editLayout, emptyRoom, leavePreview, previewSetup, restoreRevision, roomDesign, useLayout } from '../src/state/layoutActions'
import { capture, readApartment, remember, rooms } from '../src/state/layouts'
import { setupById } from '../src/state/setups'
import { exampleDesign } from '../src/state/seed'
import { pack, unpack } from '../src/state/share'
import { createVariant, design, nudge, openVariant, paint, patchItem, receive, removeItem, useStore } from '../src/state/store'

const state = useStore.getState
const active = () => state().variants.find(v => v.id === state().activeId)!
const living = () => active().layouts.find(l => l.room === 'living' && l.active)!
const tv = () => design().items.find(i => i.product === 'tv-77')!
const cinema = setupById('l-cinema')

beforeEach(() => {
  useStore.setState({ view: 'plan' })
  createVariant('Acasă', exampleDesign())
})

it('preserves legacy rooms and reads back inactive layouts and named checkpoints', () => {
  const { layouts: _, ...old } = active()
  const migrated = readApartment(JSON.parse(JSON.stringify(old)))
  expect(migrated.layouts).toHaveLength(rooms.length)
  expect(migrated.layouts.flatMap(l => l.data.items)).toHaveLength(old.design.items.length)
  expect(migrated.layouts.find(l => l.room === 'baie')!.data.items.some(i => i.product === 'washer-lg')).toBe(true)
  checkpoint(living().id, 'Înainte')
  addLayout('living', 'Nou')
  const reloaded = readApartment(JSON.parse(JSON.stringify(active())))
  expect(reloaded.layouts.find(l => l.history.length)?.history[0].name).toBe('Înainte')
  expect(reloaded.layouts.filter(l => l.room === 'living' && l.active).map(l => l.name)).toEqual(['Nou'])
})

it('keeps unsnapped edits and finishes when switching previews, leaving and reopening a layout', () => {
  const x = tv().x + 2, id = living().id
  nudge(() => patchItem(tv().id, { x }))
  previewSetup(cinema)
  previewSetup(setupById('l-lumina'))
  leavePreview()
  expect(tv().x).toBe(x)
  paint('living', 's', 'lut')
  const before = design()
  previewSetup(cinema)
  patchItem(tv().id, { x: 100 })
  expect(tv().x).not.toBe(100)
  expect(active().design).toBe(before)
  addLayout('living', 'Cinema')
  const other = living().id
  paint('living', 'walls', 'alb')
  paint('bucatarie', 'walls', 'salvie')
  useLayout(id)
  expect(tv().x).toBe(x)
  expect(design().finishes.living.sides?.s).toBe('lut')
  expect(design().finishes.bucatarie.walls).toBe('salvie')
  useLayout(other)
  expect(design().finishes.living.walls).toBe('alb')
  expect(design().finishes.bucatarie.walls).toBe('salvie')
})

it('protects owned and locked items, consuming matching slots once', () => {
  const initial = tv()
  patchItem(initial.id, { owned: true, x: initial.x + 10 })
  previewSetup(cinema)
  expect(design().items.filter(i => i.product === initial.product)).toEqual([{ ...initial, x: initial.x + 10, owned: true }])
  previewSetup(cinema, false)
  expect(tv().owned).toBeFalsy()
  leavePreview()
  patchItem(initial.id, { locked: true })
  patchItem(initial.id, { x: 900 })
  removeItem(initial.id)
  expect(tv().x).toBe(initial.x + 10)
  expect(emptyRoom('living').items).toEqual([tv()])
  previewSetup(cinema, false)
  expect(tv().locked).toBe(true)
})

it('restores a named revision without overwriting other rooms or losing the replaced version', () => {
  const id = living().id, x = tv().x
  checkpoint(id, 'Punct A')
  patchItem(tv().id, { x: x + 5 })
  paint('dormitor', 'walls', 'lut')
  restoreRevision(id, living().history[0])
  expect(tv().x).toBe(x)
  expect(design().finishes.dormitor.walls).toBe('lut')
  restoreRevision(id, living().history[0])
  expect(tv().x).toBe(x + 5)
  let l = living()
  for (let i = 0; i < 20; i++) l = remember(l)
  expect(l.history).toHaveLength(13)
  expect(l.history.at(-1)?.name).toBe('Punct A')
})

it('copies the current apartment independently and protects the last layout', () => {
  const id = active().id, x = tv().x
  addLayout('living', 'Birou')
  const other = living().id
  editLayout(other, l => ({ ...l, favorite: true }))
  createVariant('Copie', design())
  expect(living().name).toBe('Birou')
  patchItem(tv().id, { x: x + 15 })
  openVariant(id)
  expect(tv().x).toBe(x)
  expect(living().favorite).toBe(true)
  deleteLayout(other)
  deleteLayout(living().id)
  expect(living()).toBeDefined()
})

it('sends only one room and saves it alongside the recipient’s active room', () => {
  patchItem(tv().id, { owned: true, locked: true })
  const incoming = unpack(pack('Camera mea', roomDesign(living()), 'living'))
  expect(incoming.design.items).toHaveLength(living().data.items.length)
  expect(incoming.design.items.some(i => i.product === 'washer-lg')).toBe(false)
  const bedroom = capture(design(), 'dormitor')
  addLayout('living', 'Gol', emptyRoom('living'))
  const prev = living().id
  receive(incoming)
  expect(tv().locked && tv().owned).toBe(true)
  addLayout('living', incoming.name)
  expect(capture(design(), 'dormitor')).toEqual(bedroom)
  expect(active().layouts.find(l => l.id === prev)).toBeDefined()
  expect(state().incoming).toBeNull()
})
