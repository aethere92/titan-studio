import { expect, test } from 'vitest'
import { swipe, wheelKind, zoomFactor } from '../src/state/wheel'

const surface = new EventTarget()
const event = (props: Partial<WheelEvent> & { wheelDeltaY?: number }) =>
  ({ currentTarget: surface, timeStamp: 10, deltaMode: 0, deltaX: 0, deltaY: 100, ...props }) as WheelEvent

test('wheel notches, trackpad momentum and pinch stay separate per surface', () => {
  expect(wheelKind(event({}))).toBe('wheel')
  expect(wheelKind(event({ deltaY: 40, wheelDeltaY: -120 }))).toBe('pad')
  expect(wheelKind(event({ timeStamp: 100 }))).toBe('pad')
  expect(wheelKind(event({ currentTarget: new EventTarget() }))).toBe('wheel')
  expect(wheelKind(event({ timeStamp: 400 }))).toBe('wheel')
  expect(wheelKind(event({ ctrlKey: true }))).toBe('pinch')
  expect(wheelKind(event({ deltaMode: 1, deltaY: 3 }))).toBe('wheel')
})

test('fast swipes and zoom spikes are bounded, fine input stays precise', () => {
  expect(swipe(2, 1000)[0]).toBe(0)
  expect(swipe(0, -1000)[1]).toBeGreaterThan(-80)
  expect(swipe(1, 0)[0]).toBeCloseTo(1)
  expect(zoomFactor(event({ ctrlKey: true, deltaY: 500 }))).toBeLessThan(1.36)
  expect(zoomFactor(event({ deltaY: -3, deltaMode: 1 }))).toBeCloseTo(zoomFactor(event({ deltaY: -96 })))
})
