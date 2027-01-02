/** Exposure in stops, warmth and contrast in percent, lamps relative to the time of day. */
export interface Lighting {
  exposure: number
  warmth: number
  contrast: number
  lamps: number
  /** Fraction of clear-sky direct sun. The remaining light is diffused by cloud cover. */
  sun: number
}
export const ranges = { exposure: [-1.5, 1.5], warmth: [-50, 50], contrast: [-30, 40], lamps: [0, 150], sun: [0, 100] } as const
export const defaults: Lighting = { exposure: 0, warmth: 0, contrast: 0, lamps: 35, sun: 100 }
export const presets = {
  'Morning Light': { ...defaults, minutes: 540, warmth: 9, lamps: 12, contrast: 6 },
  'Soft Daylight': { ...defaults, minutes: 720, sun: 0, lamps: 0, exposure: 0.25, contrast: -6 },
  'Golden Hour': { ...defaults, minutes: 1110, warmth: 16, contrast: 10, lamps: 22 },
  'Warm Evening': { ...defaults, minutes: 1230, lamps: 110, warmth: 8, exposure: 0.2, sun: 10 },
  'Moody Interior': { ...defaults, minutes: 1155, sun: 18, lamps: 60, exposure: -0.45, contrast: 20, warmth: 7 },
  Architectural: { ...defaults, minutes: 630, sun: 52, lamps: 0, contrast: 4, warmth: -8, exposure: 0.15 },
} satisfies Record<string, Lighting & { minutes: number }>
export function readLighting(raw?: Partial<Lighting>): Lighting {
  const result = { ...defaults }
  for (const key of Object.keys(ranges) as (keyof Lighting)[]) {
    const v = raw?.[key],
      [lo, hi] = ranges[key]
    if (typeof v === 'number' && Number.isFinite(v)) result[key] = Math.max(lo, Math.min(hi, v))
  }
  return result
}
