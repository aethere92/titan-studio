import { begin, end, enterCloud, leaveCloud, receiveCloud, useStore } from '../src/state/store'
import { expect, it } from 'vitest'
import { serialize, deserialize, diff, merge } from '../src/cloud/document'
import { apartment, makeLayout, remember, sync } from '../src/state/layouts'
import { exampleDesign } from '../src/state/seed'

const base = apartment('local', 'Exemplu', exampleDesign())
const data = serialize(base)
it('keeps stable identifiers, groups, layouts and named checkpoints across devices', () => {
  const l = base.layouts[0]
  const second = { ...makeLayout(l.room, 'Alternativă', l.data), active: false }
  const all = serialize({ ...base, layouts: [remember(l, 'Înainte'), ...base.layouts.slice(1), second] })
  const remote = deserialize('shared', JSON.parse(JSON.stringify(all)))
  expect(remote.layouts).toHaveLength(base.layouts.length + 1)
  expect(diff(all, serialize(remote))).toEqual({})
  expect(remote.design.items.map(i => i.id).sort()).toEqual(base.design.items.map(i => i.id).sort())
})
function move(index: number, delta: number) {
  const items = base.design.items.map((i, n) => (n === index ? { ...i, x: i.x + delta } : i))
  return serialize(sync({ ...base, design: { ...base.design, items } }))
}
it('merges different objects without sending unrelated furniture or room histories', () => {
  const a = move(0, 1),
    b = move(1, 1)
  expect(Object.keys(diff(data, a))).toHaveLength(1)
  const merged = merge(data, a, b)
  expect(merged.conflicts).toEqual([])
  expect(merged.data).toEqual({ ...data, ...diff(data, a), ...diff(data, b) })
})
it('flags an edit vs edit or removal and accepts a retried identical change', () => {
  const a = move(0, 1),
    b = move(0, 2),
    k = Object.keys(diff(data, a))[0]
  expect(merge(data, a, b).conflicts).toEqual([k])
  delete b[k]
  expect(merge(data, a, b).conflicts).toEqual([k])
  expect(merge(data, a, a).conflicts).toEqual([])
})
it('does not silently erase unknown objects or orphaned records', () => {
  expect(() => deserialize('x', { ...data, version: 2 })).toThrow()
  expect(() => deserialize('x', { ...data, 'item:missing:unknown': {} })).toThrow()
})

it('round trips unlocked, unhidden and duplicated objects including checkpoints', () => {
  const l = base.layouts.find(l => l.data.items.length)!
  const updated = remember(
    { ...l, data: { ...l.data, items: l.data.items.map(i => ({ ...i, locked: false, hidden: false, owned: false })) } },
    'Copie',
  )
  const encoded = serialize({ ...base, layouts: base.layouts.map(x => (x === l ? updated : x)) })
  expect(serialize(deserialize('cloud', encoded))).toEqual(encoded)
})

it('isolates the local collection and does not apply incoming changes mid-gesture', () => {
  const original = useStore.getState()
  const shared = deserialize('shared', data)
  enterCloud(shared)
  try {
    expect(useStore.getState().variants).toEqual([shared])
    begin()
    expect(receiveCloud(shared)).toBe(false)
    end()
    expect(receiveCloud({ ...shared, id: 'another' })).toBe(false)
    expect(receiveCloud(shared)).toBe(true)
  } finally {
    leaveCloud()
  }
  const restored = useStore.getState()
  expect(restored.variants).toBe(original.variants)
  expect(restored.past).toBe(original.past)
  expect(restored.activeId).toBe(original.activeId)
})
