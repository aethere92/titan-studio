import type { Sky } from './describe'
const unit = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }
/** Clear morning: low enough for the sun to reach well into the rooms. */
export const DAY: Sky = { sun: unit(-0.42, 0.62, 0.95), sunColor: [10, 8.5, 6.6], sky: [1.15, 1.5, 2.1], horizon: [2.3, 2.4, 2.5], ground: [0.55, 0.56, 0.42], lamps: 1 }
/** The view from above, with the ceiling lifted off. */
export const ABOVE: Sky = { sun: unit(-0.4, 1, 0.62), sunColor: [3.4, 3.05, 2.6], sky: [0.95, 1.0, 1.08], horizon: [0.8, 0.8, 0.8], ground: [0.4, 0.38, 0.35], lamps: 0.25 }

// Studio lighting, not a solar survey. Mirror the 10:00 setup in the afternoon.
// Interpolate linear light, including the sky sampled by the bounce worker.
const night: Sky = {
  sun: unit(0, 0.62, 1), sunColor: [0.08, 0.13, 0.29], sky: [0.034, 0.06, 0.14],
  horizon: [0.07, 0.09, 0.18], ground: [0.025, 0.025, 0.046], lamps: 1.65,
}
const golden: Sky = {
  sun: unit(-1, 0.22, 0.65), sunColor: [6.8, 3.2, 1.4], sky: [0.65, 0.61, 0.78],
  horizon: [2.4, 1.2, 0.68], ground: [0.41, 0.29, 0.21], lamps: 1.18,
}
const noon: Sky = {
  sun: unit(0, 1, 0.65), sunColor: [11, 10.6, 9.9], sky: [1.65, 1.95, 2.45],
  horizon: [2.5, 2.65, 2.75], ground: [0.72, 0.72, 0.63], lamps: 0.6,
}

export function lightAt(minutes: number, walking: boolean, sun = 100, lamps = 100) {
  const hour = minutes / 60, morning = Math.min(hour, 26 - hour)
  const keys: [number, Sky, number][] = [[5, night, 0.035], [7, golden, 0.58], [10, DAY, 1], [13, noon, 1.16]]
  const i = Math.max(1, keys.findIndex(([time]) => time >= morning))
  const [start, a, lo] = keys[i - 1], [end, b, hi] = keys[i]
  const t = Math.max(0, (morning - start) / (end - start))
  const mix = (x: number, y: number) => x + (y - x) * t
  const rgb = (k: Exclude<keyof Sky, 'lamps'>): Sky['sky'] => a[k].map((x, j) => {
    const value = mix(x, b[k][j])
    return walking ? value : value * ABOVE[k][j] / DAY[k][j]
  }) as Sky['sky']
  const [x, y, z] = rgb('sun')
  const sky: Sky = {
    sun: unit(hour > 13 ? Math.abs(x) : x, y, z), sunColor: rgb('sunColor'), sky: rgb('sky'),
    horizon: rgb('horizon'), ground: rgb('ground'), lamps: mix(a.lamps, b.lamps) * (walking ? 1 : 0.25),
  }
  const direct = sun / 100
  sky.lamps *= lamps / 100
  for (let j = 0; j < 3; j++) {
    // Overcast light reaches the whole window, without a sharp sun patch.
    const diffuse = sky.sunColor[j] * (1 - direct) * .14
    sky.sky[j] += diffuse
    sky.horizon[j] += diffuse * .65
    sky.sunColor[j] *= direct
  }
  return { sky, daylight: mix(lo, hi) }
}
