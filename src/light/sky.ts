import type { Sky } from './describe'
const unit = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }
/** Clear morning: low enough for the sun to reach well into the rooms. */
export const DAY: Sky = { sun: unit(-0.42, 0.62, 0.95), sunColor: [10, 8.5, 6.6], sky: [1.15, 1.5, 2.1], horizon: [2.3, 2.4, 2.5], ground: [0.55, 0.56, 0.42], lamps: 1 }
/** The view from above, with the ceiling lifted off. */
export const ABOVE: Sky = { sun: unit(-0.4, 1, 0.62), sunColor: [3.4, 3.05, 2.6], sky: [0.95, 1.0, 1.08], horizon: [0.8, 0.8, 0.8], ground: [0.4, 0.38, 0.35], lamps: 0.25 }
