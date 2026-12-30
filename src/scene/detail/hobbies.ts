import * as T from 'three'
import { BRASS, INK, Kit, PORCELAIN, shade, STEEL, type Draw, type V3 } from './kit'

const ebony = '#1c1b1d', cord = '#423734'
const path = (n: number, at: (t: number) => V3) => Array.from({ length: n + 1 }, (_, i) => at(i / n))

export const swing: Draw = (k, _p, _w, _d, _h, cushion) => {
  k.tube(path(24, t => [525 + 502 * Math.cos(2 * Math.PI * t), 525 + 502 * Math.sin(2 * Math.PI * t), 22]).slice(1), 22, ebony, 'metal', true)
  k.tube([[525, 23, 24], [525, 105, 474], [525, 38, 1080], [525, 90, 1530], [525, 282, 1850], [525, 572, 1976]], 24, INK)
  for (const x of [217, 833]) k.rod([x, 130, 23], [525, 98, 335], 14, INK)
  k.tube(path(55, t => [525 + 13 * Math.cos(15 * Math.PI * t), 560 + 13 * Math.sin(15 * Math.PI * t), 1960 - t * 88]), 4, STEEL)
  for (let i = 0; i < 6; i++) {
    k.tube(path(10, t => {
      const x = 10 * Math.cos(t * Math.PI * 2)
      return [525 + (i % 2 ? x : 0), 560 + (i % 2 ? 0 : x), 1867 - i * 22 + 15 * Math.sin(t * Math.PI * 2)]
    }).slice(1), 3.5, STEEL, 'metal', true)
  }
  // Loft the wicker from the hook, around the back of the seat and up to the front lip.
  const contour = new T.CatmullRomCurve3([
    [0, 560, 1745], [223, 536, 1530], [339, 540, 1200], [407, 621, 905],
    [429, 818, 712], [334, 930, 527], [0, 980, 431],
  ].map(p => new T.Vector3(...p)))
  const weave = (u: number, v: number): V3 => {
    const { x, y, z } = contour.getPoint(v)
    const a = u * Math.PI, bow = Math.sin(a) * Math.sin(Math.PI * v) ** 0.73
    return [525 + x * Math.cos(a), y - bow * (327 + 200 * v), z - bow * 238]
  }
  for (let i = 0; i <= 16; i++) {
    const rim = i === 0 || i === 16
    k.tube(path(14, t => weave(i / 16, t)), rim ? 21 : 6, rim ? ebony : cord, 'plastic', false, rim ? 76 : 44)
  }
  for (let i = 1; i < 28; i++) k.tube(path(12, t => weave(t, i / 28)), i % 4 ? 4 : 7, cord, 'plastic', false, 28)
  k.tube([[120, 690, 810], [158, 887, 580], [322, 961, 461], [525, 980, 431], [728, 961, 461], [892, 887, 580], [930, 690, 810]], 18, cord, 'plastic')
  k.pillow(525, 657, 528, 735, 642, 195, cushion, 0.08)
  k.pillow(525, 393, 820, 673, 769, 202, cushion, -1.32)
  k.pillow(525, 366, 1240, 470, 240, 135, shade(cushion, 1.09), -1.28)
  for (const s of [-1, 1]) {
    k.pillow(525 + s * 311, 653, 693, 384, 574, 154, shade(cushion, 0.96), -1.3, -s * 1.13)
    for (const h of [695, 900]) k.dial(525 + s * 143, 493 - (h - 820) * 0.25, h, 13, 9, shade(cushion, 0.77), 'fabric')
  }
}

export const dobson: Draw = k => {
  for (const z of [0, 32]) {
    k.cyl(260, 260, z, 260, 27, ebony)
    k.cyl(260, 260, z + 24, 256, 6, PORCELAIN)
  }
  k.box(97, 81, 62, 326, 21, 308, PORCELAIN)
  for (const s of [-1, 1]) {
    const x = 260 + 154 * s
    // Rocker cheeks narrow towards the two altitude bearings.
    k.vessel(x, 260, 62, 22, 355, [[1, 1, 0], [1, 1, 85], [1, 0.55, 454], [1, 0.49, 523], [1, 0.37, 553], [1, 0.18, 573], [0, 0, 578]], PORCELAIN, 'plastic', 9)
    k.dial(x - s * 22, 260, 554, 72, 32, INK, 'plastic', true)
    k.dial(x + s * 21, 260, 554, 37, 25, INK, 'plastic', true)
    k.dial(x + s * 47, 260, 554, 16, 44, ebony, 'plastic', true)
    for (const y of [125, 395]) for (const z of [112, 177]) k.dial(x + s * 11, y, z, 6, 4, INK, 'metal', true)
  }
  k.cyl(260, 260, 158, 119.5, 1076, PORCELAIN, { m: 'gloss' })
  for (const z of [158, 1218]) k.cyl(260, 260, z, 124, 32, INK)
  k.cyl(260, 260, 1249, 111, 1, ebony)
  k.cyl(260, 260, 1213, 121, 5, STEEL)
  k.box(341, 215, 1031, 49, 90, 84, INK, { r: 5 })
  for (const [x, r, len, c] of [[406, 34, 41, STEEL], [438, 27, 24, INK], [468, 18, 40, ebony]] as const) {
    k.dial(x, 260, 1074, r, len, c, 'metal', true)
  }
  for (const y of [197, 323]) k.dial(387, y, 1077, 18, 18, INK)
  k.rod([260, 372, 1074], [260, 435, 1074], 18, INK)
  k.cyl(260, 435, 985, 25, 197, PORCELAIN)
  for (const z of [982, 1062, 1158]) k.cyl(260, 435, z, 29, 29, INK)
  k.cyl(260, 435, 1186, 25, 2, '#233444')
}

// A rounded, bound soundboard with separate sides. Local X runs across the strings.
function guitar(k: Kit, color: string, electric: boolean) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(-191, 0, -235, 149, -150, 247)
  if (electric) {
    shape.bezierCurveTo(-98, 330, -189, 417, -124, 492)
    shape.bezierCurveTo(-79, 546, -110, 371, 0, 412)
    shape.bezierCurveTo(93, 432, 101, 275, 136, 378)
    shape.bezierCurveTo(181, 382, 97, 298, 150, 247)
  } else {
    shape.bezierCurveTo(-86, 325, -177, 342, -146, 427)
    shape.bezierCurveTo(-119, 527, 119, 527, 146, 427)
    shape.bezierCurveTo(177, 342, 86, 325, 150, 247)
  }
  shape.bezierCurveTo(235, 149, 191, 0, 0, 0)
  const body = (depth: number, y: number, size: number, c: string) => {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelThickness: 1.4, bevelSize: 1.4, bevelSegments: 2, curveSegments: 10 })
    k.add(g.scale(size / 1000, size / 1000, 0.001), c, electric ? 'gloss' : 'wood', 0, y, 0)
  }
  body(electric ? 49 : 111, electric ? -49 : -111, 1, electric ? color : '#683721')
  body(2, 1, 1, '#eddbab'); body(2, 4, 0.984, color)
  if (electric) {
    k.ball(26, 10, 161, 160, 9, 191, PORCELAIN)
    for (const z of [200, 257, 314]) k.box(-39, 12, z, 78, 4, 14, INK)
    for (const z of [103, 138, 173]) k.dial(95, 10, z, 12, 10, STEEL, 'chrome')
  } else {
    for (const [r, c] of [[61, ebony], [57, BRASS], [53, PORCELAIN], [50, '#241512']] as const) k.dial(0, 9 - r / 30, 302, r, 2, c)
    k.ball(79, 9, 195, 66, 5, 130, '#4d261d')
  }
  k.box(-67, 8, 151, 134, 9, 25, ebony)
  k.box(-34, 16, 165, 68, 3, 6, PORCELAIN)
  k.box(-24, -23, 381, 48, 34, 521, '#724124')
  k.box(-26, 9, 371, 52, 7, 525, ebony)
  for (let j = 1; j <= 21; j++) {
    const z = 895 - 730 * (1 - 2 ** (-j / 12))
    k.box(-26, 16, z, 52, 1, 1.8, STEEL)
    if ([3, 5, 7, 9, 12, 15, 17].includes(j)) k.dial(0, 17, z + 10, 3, 1, PORCELAIN)
  }
  k.box(-33, -10, 894, 66, 24, 140, electric ? '#c39161' : '#532d1b', { r: 7 })
  for (let i = 0; i < 6; i++) {
    const sign = i < 3 ? -1 : 1, z = 922 + (i % 3) * 40
    k.dial(sign * 22, 16, z, 5, 6, STEEL, 'chrome')
    k.rod([sign * 30, 1, z], [sign * 46, 1, z], 4, STEEL)
    k.ball(sign * 48, 0, z - 10, 13, 8, 20, STEEL, 'chrome')
    k.rod([(i - 2.5) * 10, 19, 170], [(i - 2.5) * 8, 18, 895], 0.65, STEEL)
  }
}

export const guitars: Draw = (k, _p, _w, _d, _h, color) => {
  for (const x of [23, 877]) {
    k.rod([x, 18, 16], [x, 490, 16], 16, ebony)
    k.rod([x, 62, 16], [x, 96, 770], 13, INK)
  }
  for (const y of [178, 341]) k.rod([23, y, 81], [877, y, 81], 20, ebony, 'plastic')
  for (const x of [23, 877]) for (const y of [178, 341]) k.cyl(x, y, 25, 13, 57, INK)
  k.rod([23, 96, 770], [877, 96, 770], 16, ebony)
  for (let i = 0; i < 4; i++) {
    const g = new Kit(0, 0, 1040), x = 178 + i * 194
    guitar(g, ['#efbf7b', '#a85b32', '#d99449', color][i], i === 3)
    const transform = new T.Matrix4().makeRotationY(1.19).setPosition((x - 450) / 1000, 0.085, 0)
    for (const [material, builder] of g.out) k.on(material).append(builder, transform)
    for (const dx of [-51, 51]) k.rod([x + dx, 96, 770], [x + dx, 292, 770], 10, INK, 'plastic')
  }
}
