import { expect, it } from 'vitest'
import { bake } from '../src/light/bake'
import { describe as input } from '../src/light/describe'
import { DAY, lightAt } from '../src/light/sky'
import { buildHouse } from '../src/model/house'
import { exampleDesign } from '../src/state/seed'

const h = buildHouse(), d = exampleDesign()
it('lumina: camerele cu geam sunt luminate de afară, cu mai multă lumină lângă fereastră', () => {
  const t = performance.now(), q = bake(input(h, d.items, d.finishes, false, { ...DAY, lamps: 0 }, { rays: 128, spacing: 0.25 }))
  console.log('ms', Math.round(performance.now() - t), q.size.join('×'), q.regions.map((r, i) => h.rooms[i].id + ' ' + r.mean.toFixed(3)).join(', '))
  expect(q.data.every((v) => Number.isFinite(v) && v >= 0)).toBe(true)
  const g = q.regions[0], up = (k: number) => q.data[(g.x + 6 + q.size[0] * (3 + q.size[1] * (k + (q.size[2] / 6) * 2))) * 4]
  expect(up(g.res[2] - 3)).toBeGreaterThan(up(2) * 1.5)
  expect(g.mean).toBeGreaterThan(0.02)
})

it('ora schimbă direcția umbrelor, intensitatea cerului și iluminatul interior', () => {
  for (const walk of [true, false]) {
    const a = lightAt(600, walk), b = lightAt(960, walk), dark = lightAt(1320, walk)
    expect(a.sky.sun[0]).toBeCloseTo(-b.sky.sun[0])
    expect(a.daylight).toBeGreaterThan(dark.daylight)
    expect(a.sky.lamps).toBeLessThan(dark.sky.lamps)
    expect(lightAt(0, walk)).toEqual(dark)
    for (let t = 0; t < 1440; t += 15) expect(Math.hypot(...lightAt(t, walk).sky.sun)).toBeCloseTo(1)
  }
})
