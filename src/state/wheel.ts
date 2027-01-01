// Keep gesture state scoped to the surface. Momentum can briefly produce
// exactly the same delta as a wheel notch in the middle of a swipe.
const lastPad = new WeakMap<object, number>()
export function wheelKind(e: WheelEvent): 'pinch' | 'pad' | 'wheel' {
  if (e.ctrlKey) return 'pinch'
  if (e.deltaMode !== 0) return 'wheel'
  const surface = e.currentTarget ?? e
  const ticks = Math.abs((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0)
  const dy = Math.abs(e.deltaY)
  const notch = !e.deltaX && (ticks ? ticks % 120 === 0 && ticks !== dy * 3 : dy > 0 && (dy % 100 === 0 || dy % 120 === 0))
  if (notch && e.timeStamp - (lastPad.get(surface) ?? -Infinity) > 250) return 'wheel'
  lastPad.set(surface, e.timeStamp)
  return 'pad'
}

// Keep fine movements pixel-precise, soften fast swipes and diagonal drift.
export function swipe(x: number, y: number) {
  const scale = 1 / Math.sqrt(1 + (x * x + y * y) / 6400)
  return [Math.abs(x) < Math.abs(y) * 0.08 ? 0 : x * scale, Math.abs(y) < Math.abs(x) * 0.08 ? 0 : y * scale]
}

export function zoomFactor(e: WheelEvent) {
  const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 100 : 1
  const change = e.deltaY * unit * (e.ctrlKey ? 0.009 : 0.0014)
  return Math.exp(Math.max(-0.3, Math.min(0.3, change)))
}

// Desktop Safari emits gesture events instead of Ctrl+wheel. Touchscreens
// already use the pointer handlers, so leave those gestures alone.
export function safariPinch(el: Element, zoom: (factor: number, x: number, y: number) => void) {
  if (!matchMedia('(pointer: fine)').matches) return () => {}
  let previous = 1
  const handle = (event: Event) => {
    const e = event as MouseEvent & { scale: number }
    if (!(e.scale > 0)) return
    e.preventDefault()
    if (e.type === 'gesturechange') zoom(previous / e.scale, e.clientX, e.clientY)
    previous = e.scale
  }
  const names = ['gesturestart', 'gesturechange']
  for (const name of names) el.addEventListener(name, handle, { passive: false })
  return () => {
    for (const name of names) el.removeEventListener(name, handle)
  }
}
