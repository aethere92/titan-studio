/** Tells a mouse wheel notch from two fingers on a touchpad, and from a pinch. */
let lastPad = 0
export function wheelKind(e: WheelEvent): 'pinch' | 'pad' | 'wheel' {
  if (e.ctrlKey) return 'pinch'
  const ticks = Math.abs((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? e.deltaY * 1.2)
  const notch = e.deltaMode !== 0 || (!e.deltaX && ticks >= 120 && ticks % 120 === 0)
  if (notch && e.timeStamp - lastPad > 250) return 'wheel'
  lastPad = e.timeStamp; return 'pad'
}
