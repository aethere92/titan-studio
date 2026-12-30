import { lens, useWalker } from './walker'
import type { View } from './store'

export const editingControl = (e: KeyboardEvent) =>
  e.defaultPrevented || e.isComposing || (e.target as Element).closest?.('input,textarea,select,[contenteditable],[role=menu],[role=dialog]')

export const stepMm = (e: Pick<KeyboardEvent, 'altKey' | 'shiftKey'>) => e.altKey ? 1 : e.shiftKey ? 100 : 10

/** Use the nearest plan axis to the screen direction. Even after orbiting, each
 *  step stays an exact number of millimetres. Split follows the visible plan. */
export function arrowDelta(e: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey'>, view: View) {
  const right = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
  const down = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
  const angle = view === 'walk' ? useWalker.getState().yaw + Math.PI : view === '3d' ? lens.azimuth : 0
  const axis = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2)
  const c = Math.round(Math.cos(axis)), s = Math.round(Math.sin(axis)), step = stepMm(e)
  return { x: (right * c + down * s) * step, y: (down * c - right * s) * step }
}
