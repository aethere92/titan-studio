import { create } from 'zustand'
import type { Side } from '../model/types'
import { lens, useWalker } from './walker'
import type { View } from './store'

export const editingControl = (e: KeyboardEvent) =>
  e.defaultPrevented ||
  e.isComposing ||
  (e.target as Element).closest?.('input,textarea,select,[contenteditable],[role=menu],[role=dialog]')

export const stepMm = (e: Pick<KeyboardEvent, 'altKey' | 'shiftKey'>) => (e.altKey ? 1 : e.shiftKey ? 100 : 10)

// Subscribe only when orbiting crosses a plan axis boundary.
export const useOrbitAngle = create<number>(() => 0)
export function quarter(angle: number) {
  return ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4
}
export function useViewQuarter(view: View, rotation = 0) {
  const offset = (rotation * Math.PI) / 180
  const orbit = useOrbitAngle(angle => (view === '3d' ? quarter(angle + offset) : 0))
  const walk = useWalker(w => (view === 'walk' ? quarter(w.yaw + Math.PI + offset) : 0))
  return view === '3d' ? orbit : view === 'walk' ? walk : quarter(offset)
}
const sides: Side[] = ['n', 'e', 's', 'w']
export function planSide(screen: Side, turns: number) {
  return sides[(sides.indexOf(screen) - turns + 4) % 4]
}
export function viewAlignment(axis: 'x' | 'y', how: 'start' | 'center' | 'end', turns: number) {
  const start = planSide(axis === 'x' ? 'w' : 'n', turns)
  const reversed = start === 'e' || start === 's'
  return [start === 'w' || start === 'e' ? 'x' : 'y', how === 'center' || !reversed ? how : how === 'start' ? 'end' : 'start'] as const
}

/** Use the nearest plan axis to the screen direction. Even after orbiting, each
 *  step stays an exact number of millimetres. Split follows the visible plan. */
export function arrowDelta(e: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey'>, view: View) {
  const right = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
  const down = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
  const angle = view === 'walk' ? useWalker.getState().yaw + Math.PI : view === '3d' ? lens.azimuth : 0
  const axis = quarter(angle) * (Math.PI / 2)
  const c = Math.round(Math.cos(axis)),
    s = Math.round(Math.sin(axis)),
    step = stepMm(e)
  return { x: (right * c + down * s) * step, y: (down * c - right * s) * step }
}
