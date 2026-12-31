import { create } from 'zustand'
import type { Point } from '../model/types'
export const EYE = 1600
/** Kept apart from the main store: it changes on every frame while walking. `z` is the eye height. */
export const useWalker = create<{ x: number; y: number; z: number; seated?: boolean; eye?: number; yaw: number; pitch: number; path: Point[] }>(() =>
  ({ x: 7750, y: 700, z: EYE, yaw: 0, pitch: -0.06, path: [] }))
if (typeof window !== 'undefined') Object.assign(window, { __walker: () => useWalker.getState(), __stand: (at: object) => useWalker.setState(at) }) // used by the scripts in e2e
/** Tour field of view in degrees and orbit camera azimuth in radians. */
export const lens = { fov: 66, azimuth: 0 }
/** `z` is the up and down pair shown while flying on a touch screen. */
export const joystick = { x: 0, y: 0, z: 0 }
