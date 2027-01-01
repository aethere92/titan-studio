import { afterEach, expect, it } from 'vitest'
import { arrowDelta, planSide, quarter, viewAlignment } from '../src/state/keyboard'
import { lens, useWalker } from '../src/state/walker'

const right = { key: 'ArrowRight', altKey: false, shiftKey: false }
afterEach(() => { lens.azimuth = 0; useWalker.setState({ yaw: 0 }) })

it('Plan and Split keep the plan axes even when the camera is facing the other way', () => {
  lens.azimuth = Math.PI
  for (const view of ['plan', 'split'] as const) {
    expect(arrowDelta(right, view)).toEqual({ x: 10, y: 0 })
    expect(arrowDelta({ ...right, key: 'ArrowUp', altKey: true }, view)).toEqual({ x: 0, y: -1 })
  }
})

it('3D follows the closest axis after orbiting without fractional steps', () => {
  lens.azimuth = Math.PI * 0.6
  const delta = arrowDelta({ ...right, altKey: true }, '3d')
  expect(Math.abs(delta.x)).toBe(0)
  expect(delta.y).toBe(-1)
  lens.azimuth = Math.PI
  expect(arrowDelta({ ...right, shiftKey: true }, '3d').x).toBe(-100)
})

it('tour directions use the heading relative to the plan', () => {
  useWalker.setState({ yaw: -Math.PI / 2 })
  expect(arrowDelta({ ...right, key: 'ArrowUp' }, 'walk').x).toBe(-10)
  expect(arrowDelta(right, 'walk').y).toBe(-10)
})

it('matches distance labels and alignment edges to all four tour headings', () => {
  for (const [index, forward] of (['s', 'e', 'n', 'w'] as const).entries()) {
    const yaw = index * Math.PI / 2
    const turns = quarter(yaw + Math.PI)
    expect(planSide('n', turns)).toBe(forward)
    expect(planSide(forward, -turns)).toBe('n')
    expect(viewAlignment('y', 'start', turns)).toEqual([
      forward === 'e' || forward === 'w' ? 'x' : 'y',
      forward === 's' || forward === 'e' ? 'end' : 'start',
    ])
  }
  expect(planSide('w', quarter(-Math.PI / 2))).toBe('n')
  expect(viewAlignment('x', 'center', 3)).toEqual(['y', 'center'])
})
