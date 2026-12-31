import { useMemo } from 'react'
import { circulation, operatingZones } from '../model/validation'
import type { House, Item } from '../model/types'
import { useDesign, useHouse, useStore } from './store'

// The plan, 3D canvas and panel share a single result per immutable revision.
function cached<T>(compute: (h: House, items: Item[]) => T[]) {
  let prev: { h: House; items: Item[]; value: T[] } | undefined
  return (h: House, items: Item[]) => {
    if (!prev || prev.h !== h || prev.items !== items) prev = { h, items, value: compute(h, items) }
    return prev.value
  }
}
const zonesFor = cached(operatingZones),
  mapFor = cached(circulation)
export function useChecks() {
  const h = useHouse(),
    items = useDesign().items
  const active = useStore(s => s.panel === 'checks' && !s.tourFull)
  const heat = useStore(s => s.heat),
    volumes = useStore(s => s.volumes)
  const dragging = useStore(s => s.dragging)
  return useMemo(
    () => ({
      zones: active && volumes ? zonesFor(h, items) : [],
      strips: active && heat && !dragging ? mapFor(h, items) : [],
    }),
    [active, heat, volumes, dragging, h, items],
  )
}
