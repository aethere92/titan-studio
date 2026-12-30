import { useSyncExternalStore } from 'react'
import { useStore } from '../state/store'

const phone = matchMedia('(max-width: 820px), (max-height: 480px) and (orientation: landscape)')
export const isPhone = () => phone.matches
const watch = (fn: () => void) => { phone.addEventListener('change', fn); return () => phone.removeEventListener('change', fn) }

/** Which panes are on screen. A phone in split view shows only the relevant one while a panel is open. */
export function useStage() {
  const small = useSyncExternalStore(watch, isPhone)
  const view = useStore((v) => v.view), panel = useStore((v) => v.panel), selected = useStore((v) => v.selection.length)
  const replacing = useStore(v => v.replacing)
  const one = small && view === 'split' && (replacing || (panel && !selected))
  const plan = view === 'plan' || (view === 'split' && (!one || panel === 'dims'))
  const scene = view === '3d' || view === 'walk' || (view === 'split' && (!one || panel !== 'dims'))
  return { plan, scene, split: plan && scene }
}
