import { INK, STEEL, BRASS, PORCELAIN, type Draw, type Kit, type V3 } from './kit'

const black = '#131519', steel = { m: 'metal' } as const
function feet(k: Kit, r: number, h: number, depth = k.d) {
  for (const x of [36, k.w - 36]) for (const y of [34, depth - 34]) {
    k.cyl(x, y, 0, r, h, black)
    k.cyl(x, y, h / 3, r + 1, h / 4, '#6d6f70', steel)
  }
}

export const vinyl: Draw = k => {
  feet(k, 24, 21)
  k.box(0, 0, 21, 450, 352, 32, INK, { r: 7 })
  k.box(0, 0, 52, 450, 352, 32, STEEL, { r: 5, ...steel })
  const platter = (z: number, r: number, h: number, c: string) => k.cyl(177, 174, z, r, h, c, steel)
  platter(84, 156, 12, INK)
  for (const z of [86, 90, 94]) platter(z, 157, 1.5, STEEL)
  platter(96, 151, 3, black)
  for (const r of [62, 81, 103, 116, 135, 148]) k.lathe(177, 174, 99.3, [[r, 0], [r - 1.3, 0]], '#434347', 'gloss')
  platter(99, 50, 1, '#c67546'); platter(100, 15, 1, '#f2dcbc'); platter(101, 3, 9, STEEL)
  // Gimbal, rear counterweight, bent tonearm and cartridge.
  k.cyl(367, 88, 84, 42, 17, INK)
  k.cyl(367, 88, 101, 26, 19, STEEL, steel)
  k.rod([367, 26, 122], [367, 100, 122], 7, INK)
  k.rod([367, 21, 122], [367, 52, 122], 17, INK)
  k.tube([[367, 88, 122], [364, 148, 120], [370, 215, 117], [319, 263, 115], [285, 270, 114]], 5, STEEL, 'chrome')
  k.box(266, 259, 105, 37, 19, 13, black); k.box(270, 264, 100, 17, 12, 6, '#2b7752')
  k.box(409, 146, 84, 6, 146, 2, INK); k.box(397, 207, 86, 30, 13, 9, INK)
  for (let i = 0; i < 15; i++) k.box(397, 149 + i * 10, 84, i % 7 ? 5 : 10, 1, 1, INK)
  k.cyl(32, 270, 84, 16, 16, INK); k.cyl(32, 270, 100, 14, 1, STEEL)
  k.box(15, 305, 84, 39, 32, 5, INK)
  for (const x of [67, 90, 113]) k.box(x, 321, 84, 19, 12, 4, '#606267')
  for (const x of [50, 370]) k.box(x, 1, 82, 30, 11, 23, INK)
  k.box(3, 3, 85, 444, 346, 72, STEEL, { m: 'glass', r: 5 })
}

export const cdplayer: Draw = k => {
  feet(k, 20, 10)
  k.box(3, 0, 10, 424, 268, 84, '#333438', { r: 3 })
  k.box(0, 266, 10, 430, 14, 85, INK, { r: 2 })
  k.box(46, 280, 60, 190, 2, 22, black)
  k.box(48, 282, 62, 186, 1, 18, '#363639')
  k.box(57, 280, 21, 172, 2, 31, '#090e13', { m: 'gloss' })
  for (const x of [87, 97, 125, 135, 150, 160]) {
    for (const z of [30, 36, 42]) k.box(x, 282, z, 7, 1, 1, '#87c8ca')
    k.box(x + 6, 282, 30, 1, 1, 13, '#87c8ca')
  }
  for (const x of [257, 283, 309, 335]) k.box(x, 280, 54, 22, 5, 15, '#494a4d')
  for (let j = 0; j < 8; j++) k.box(254 + 13 * j, 280, 27, 10, 3, 7, '#64656a')
  k.dial(389, 283, 53, 24, 6, black); k.dial(389, 286, 53, 21, 8, '#67686a', 'metal')
  k.dial(23, 281, 44, 9, 5, '#66676b'); k.dial(23, 281, 60, 2, 3, '#cb633b')
}

export const ps5: Draw = k => {
  // Two flared white fins wrap the recessed black intake. The drive bulges on the right.
  k.box(25, 16, 0, 49, 224, 371, black, { r: 13 })
  for (const side of [-1, 1]) {
    const edge = (u: number, v: number, offset = 0): V3 => {
      const flare = v ** 5 * (10 + 5 * u) + (1 - v) ** 4 * 6
      const drive = side > 0 ? 21 * Math.sin(Math.PI * Math.min(v * 1.58, 1)) ** 0.7 * u ** 1.7 : 0
      return [49 + side * (26 + flare + drive + offset), 10 + u * (236 + 14 * v ** 4) + 6 * Math.sin(v * Math.PI), (390 - 13 * (1 - u)) * v]
    }
    for (const offset of [0, 3]) k.sheet(12, 28, (u, v) => edge(u, v, offset), PORCELAIN, 'ceramic')
    k.tube(Array.from({ length: 18 }, (_, i) => edge(1, i / 17, 1.5)), 1.65, PORCELAIN, 'plastic')
    k.box(side < 0 ? 28 : 68, 238, 70, 2, 3, 287, '#4075eb', { m: 'gloss' })
    for (let y = 31; y < 227; y += 7) k.box(45 + 17 * side, y, 369, 9, 4, 6, INK)
  }
  k.box(72, 205, 18, 19, 46, 187, PORCELAIN, { r: 8 })
  k.box(78, 250, 32, 4, 3, 147, black)
  for (const z of [204, 231]) k.box(48, 240, z, 5, 2, 13, '#777a82')
  k.box(47, 240, 26, 3, 2, 22, STEEL)
}

export const grinder: Draw = k => {
  k.box(1, 4, 0, 128, 221, 12, INK, { r: 6 })
  k.box(23, 12, 12, 84, 78, 109, black, { r: 14 })
  k.rod([65, 98, 68], [65, 66, 215], 62, INK, 'plastic')
  k.rod([65, 70, 197], [65, 66, 215], 65, black)
  k.cyl(65, 66, 212, 64, 18, INK)
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20
    k.cyl(65 + 64 * Math.cos(a), 66 + 64 * Math.sin(a), 216, 0.8, i % 5 ? 5 : 11, STEEL)
  }
  for (let j = 0; j < 5; j++) {
    k.cyl(65, 66, 230 + 12 * j, 48, 6, black, { top: 56 })
    k.cyl(65, 66, 236 + 12 * j, 56, 6, INK, { top: 48 })
  }
  k.cyl(65, 66, 290, 55, 10, '#ab744e', { m: 'walnut' })
  k.rod([65, 109, 188], [65, 179, 148], 19, INK)
  k.cyl(65, 179, 128, 19, 24, black)
  for (const x of [26, 104]) k.rod([x, 118, 84], [x, 190, 84], 5, STEEL)
  k.lathe(65, 177, 12, [[0, 0], [32, 0], [37, 94], [35, 94], [30, 3], [0, 3]], STEEL, 'metal')
  k.dial(65, 158, 111, 8, 6, STEEL, 'chrome')
}

export const anna: Draw = k => {
  feet(k, 13, 10, 288)
  k.box(0, 0, 10, 230, 288, 41, STEEL, steel)
  k.box(0, 0, 38, 230, 152, 291, STEEL, { ...steel, r: 5 })
  k.box(0, 0, 216, 230, 242, 113, STEEL, { ...steel, r: 5 })
  k.box(6, 6, 329, 218, 227, 3, '#777778', steel)
  for (const x of [6, 224]) k.rod([x, 8, 336], [x, 230, 336], 4, STEEL, 'chrome')
  k.box(9, 155, 51, 212, 125, 2, INK)
  for (let x = 14; x < 221; x += 8) k.box(x, 155, 53, 5, 125, 2, STEEL, steel)
  k.cyl(90, 200, 195, 40, 21, STEEL, { m: 'chrome' })
  k.cyl(90, 200, 181, 34, 14, '#838484', steel)
  for (const x of [79, 101]) k.cyl(x, 202, 166, 5, 16, STEEL, steel)
  k.rod([90, 220, 190], [90, 365, 175], 10, INK, 'plastic', 15)
  k.ball(90, 365, 160, 30, 29, 30, INK)
  k.tube([[194, 193, 216], [194, 196, 179], [210, 230, 142], [210, 244, 78]], 5, STEEL, 'chrome')
  k.rod([201, 212, 160], [209, 229, 142], 9, black)
  k.dial(187, 242, 275, 24, 5, INK); k.dial(187, 246, 275, 21, 4, PORCELAIN)
  for (let j = 0; j < 11; j++) {
    const a = j * 0.45 - 2.25
    k.rod([187 + 15 * Math.sin(a), 249, 275 + 15 * Math.cos(a)], [187 + 19 * Math.sin(a), 249, 275 + 19 * Math.cos(a)], 0.9, INK)
  }
  k.rod([187, 249, 275], [176, 249, 285], 1, '#af2821')
  for (const x of [28, 67, 106]) {
    k.dial(x, 244, 285, 11, 4, STEEL, 'chrome'); k.rod([x, 246, 285], [x, 261, 277], 3, INK)
    k.dial(x, 244, 306, 3, 4, BRASS)
  }
  k.box(26, 242, 232, 64, 5, 25, black)
  for (const x of [41, 54]) {
    for (const z of [238, 244, 250]) k.box(x, 247, z, 9, 1, 1.6, '#ff583a')
    k.box(x + 8, 247, 238, 1.5, 1, 13, '#ff583a'); k.box(x, 247, 244, 1.5, 1, 7, '#ff583a')
  }
  k.dial(71, 248, 249, 2, 1, '#ff583a')
}

/** Seven-segment indicators all face the front panel. */
function display(k: Kit, digits: string, x: number, y: number, z: number, color: string) {
  for (const [i, digit] of Array.from(digits).entries()) {
    const left = x + 10 * i
    if (digit === ':') {
      for (const dz of [4, 10]) k.dial(left + 3, y, z + dz, 1, 1, color, 'gloss')
      continue
    }
    const segments = digit === '1' ? 'cd' : digit === '2' ? 'acefg' : 'abcdef'
    for (const [j, [dx, dz]] of [[0, 14], [0, 7], [6, 7], [6, 0], [0, 0], [0, 0], [0, 7]].entries()) {
      if (!segments.includes('abcdefg'[j])) continue
      const flat = j === 0 || j >= 5
      k.box(left + dx, y, z + dz, flat ? 7 : 1.4, 0.8, flat ? 1.4 : 7, color, { r: 0, m: 'gloss' })
    }
  }
}

export const microwave: Draw = k => {
  feet(k, 14, 12, 326)
  k.box(0, 0, 12, 489, 298, 263, INK, { r: 9 })
  k.box(0, 295, 12, 489, 42, 263, black, { r: 6 })
  k.box(3, 336, 17, 381, 7, 254, '#111217', { m: 'gloss', r: 3 })
  k.box(35, 343, 64, 297, 1.7, 161, '#292a2e', { m: 'gloss' })
  for (let z = 66; z < 224; z += 5) k.box(39, 344.8, z, 289, 0.4, 1, '#181b1e')
  for (const z of [40, 246]) k.rod([360, 342, z], [360, 362, z], 10, INK)
  k.rod([360, 364, 37], [360, 364, 249], 10, '#404247', 'gloss')
  k.box(389, 337, 15, 97, 3, 256, '#202126')
  k.box(397, 340, 216, 80, 2, 42, black, { m: 'gloss' })
  display(k, '12:00', 414, 342, 229, '#8fdffc')
  for (const x of [398, 440]) for (const z of [25, 56, 90, 121, 152, 183]) {
    k.box(x, 340, z, 37, 2, 25, '#34353a')
    k.box(x + 11, 342, z + 12, 15, 0.5, 1.5, z === 25 ? '#7ccad5' : STEEL)
  }
  for (let j = 0; j < 17; j++) k.box(352 + j * 6, 46, 275, 3, 115, 0.5, black)
}

export const dualFryer: Draw = k => {
  feet(k, 17, 8, 290)
  k.box(0, 0, 8, 384, 285, 300, INK, { r: 29 })
  k.box(4, 258, 8, 376, 42, 296, black, { r: 20 })
  k.box(10, 274, 164, 364, 29, 49, STEEL, { ...steel, r: 13 })
  k.box(10, 276, 201, 364, 28, 99, '#16171a', { m: 'gloss', r: 13 })
  for (const x of [101, 283]) {
    k.box(x - 90, 261, 15, 180, 51, 142, black, { r: 16 })
    k.box(x - 86, 272, 19, 172, 43, 134, STEEL, { ...steel, r: 16 })
    k.dial(x, 315, 132, 25, 7, INK)
    k.box(x - 19, 313, 122, 38, 61, 34, black, { r: 11 })
    k.box(x - 19, 338, 23, 38, 36, 132, INK, { r: 12 })
    k.box(x - 14, 367, 29, 28, 7, 115, STEEL, { ...steel, r: 3 })
    const centre = 192 + (x - 192) * 0.66
    display(k, '200', centre - 14, 304, 247, PORCELAIN)
    k.dial(centre + 18, 304, 261, 1.6, 1, STEEL)
    for (const dx of [-41, 41]) for (const z of [242, 263]) {
      k.dial(centre + dx, 304, z, 5, 1, STEEL)
      k.dial(centre + dx, 305, z, 4, 1, black)
      k.box(centre + dx - 2, 306, z, 4, 0.6, 0.8, PORCELAIN)
      if (z === 263) k.box(centre + dx, 306, z - 2, 0.8, 0.6, 4, PORCELAIN)
    }
    for (const dx of [-19, 19]) k.box(centre + dx - 11, 304, 216, 22, 1, 9, '#797b7f')
  }
  for (let i = -5; i <= 5; i++) k.dial(192 + i * 19, 304, 281, 2.7, 1, STEEL)
  k.dial(192, 304, 220, 6, 1, STEEL)
}

export const printer3d: Draw = k => {
  const white = '#e5e6e5', frame = '#b7b9ba'
  feet(k, 13, 9)
  k.box(0, 0, 9, 385, 410, 42, white, { r: 11 })
  k.box(80, 0, 49, 224, 410, 13, frame, { r: 6 })
  for (const x of [112, 256]) k.box(x, 5, 61, 17, 400, 7, INK)
  k.box(61, 76, 68, 263, 265, 13, INK, { r: 4 })
  k.box(63, 78, 81, 259, 260, 2, '#c7a360', steel)
  k.box(165, 337, 80, 55, 10, 3, BRASS)
  for (const x of [24, 361]) {
    k.box(x - 18, 153, 49, 36, 51, 379, white, { r: 5 })
    k.box(x - 11, 204, 59, 22, 2, 336, '#616469')
    k.cyl(x, 205, 56, 4, 343, STEEL, steel)
    k.box(x - 21, 143, 180, 42, 73, 52, frame, { r: 7 })
    for (const z of [188, 224]) k.dial(x, 216, z, 3, 2, INK)
  }
  k.box(6, 152, 399, 373, 53, 31, white, { r: 6 })
  k.box(25, 202, 190, 335, 19, 32, INK)
  k.box(25, 221, 202, 335, 4, 11, STEEL, steel)
  for (let i = 0; i < 16; i++) k.dial(42 + i * 20, 225, 207, 1.7, 1, INK)
  k.box(153, 202, 154, 80, 62, 100, white, { r: 9 })
  k.box(164, 215, 249, 57, 34, 26, INK, { r: 5 })
  k.dial(193, 265, 204, 28, 5, INK); k.dial(193, 269, 204, 20, 5, '#43494b')
  k.dial(193, 273, 204, 7, 4, white)
  for (let j = -3; j < 4; j++) k.box(174, 273, 204 + j * 5, 38, 2, 2, INK)
  k.cyl(193, 237, 138, 3, 16, BRASS, { top: 10 })
  k.tube([[193, 233, 273], [219, 218, 350], [300, 203, 371], [341, 182, 288], [361, 154, 74]], 4, '#595c5f')
  k.tube([[184, 230, 273], [155, 214, 356], [65, 171, 384], [25, 160, 414]], 3, white)
  k.box(312, 345, 43, 67, 55, 10, black, { r: 4 })
  k.box(316, 349, 53, 59, 47, 1, '#27343a', { m: 'gloss' })
  for (let i = 0; i < 3; i++) k.box(322 + i * 17, 370, 54, 13, 13, 1, i ? STEEL : '#40b277')
}
