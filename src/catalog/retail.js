import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import data from './retail.json'

// Outer sizes and listed seat dimensions in centimetres. Unlisted internal
// parts are estimates, shared by geometry, plan footprints and thumbnails.
export const retail = data.map((row) => {
  const { w, d, h, short } = row
  const arm = Math.min(
    w * 0.2,
    row.arm ??
      (/KIVIK/.test(row.name)
        ? 24
        : /GLOSTAD|SÖDERHAMN|ÄPPLARYD/.test(row.name)
          ? 6
          : w < 110
            ? 10
            : 15),
  )
  const seats =
    row.type === 'Fotoliu'
      ? 1
      : Math.max(
          short ? 2 : 1,
          Math.min(
            row.places || Math.round(w / 80),
            Math.round((w - arm * 2) / 50),
          ),
        )
  const chaise = short ? arm + (w - arm * 2) / seats : 0
  return {
    ...row,
    arm,
    seats,
    chaise,
    w: w / 100,
    d: d / 100,
    h: h / 100,
    brand: row.id.startsWith('i-') ? 'IKEA' : 'JYSK',
  }
})
export function footprint(p) {
  if (!p.short) return [{ x: 0, z: 0, w: p.w, d: p.d }]
  const d = p.short / 100,
    w = p.chaise / 100
  return [
    { x: 0, z: 0, w: p.w, d },
    { x: p.left ? 0 : p.w - w, z: d, w, d: p.d - d },
  ]
}
const palette = {
  white: 0xf5f2eb,
  black: 0x282626,
  coal: 0x474648,
  sage: 0x858c75,
  sand: 0xd9c8b3,
  oak: 0xc39c6e,
  brown: 0x79513d,
  blue: 0x455975,
  gold: 0xcb9138,
  rust: 0xaa563a,
  grey: 0xa7a6a4,
}
const materials = new Map()
function mat(hex, shade = 1) {
  const id = hex + '-' + shade
  if (!materials.has(id))
    materials.set(
      id,
      new T.MeshStandardMaterial({
        color: new T.Color(hex).multiplyScalar(shade),
        roughness: hex === 0xabc0c5 ? 0.22 : 0.78,
      }),
    )
  return materials.get(id)
}
export function retailModel(p) {
  const group = new T.Group()
  group.scale.setScalar(0.01)
  const w = p.w * 100,
    d = p.d * 100,
    h = p.h * 100,
    c = palette[p.color],
    ink = 0x302c28,
    oak = palette.oak
  const is = (re) => re.test(p.name)
  // Local coordinates start at the back left, y at floor level.
  function put(g, x, y, z, color, shade) {
    const mesh = new T.Mesh(g, mat(color, shade))
    mesh.position.set(x - w / 2, y, z - d / 2)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  function box(x, y, z, a, b, e, color = c, r = 0, shade = 1) {
    return put(
      r ? new RoundedBoxGeometry(a, b, e, 2, r) : new T.BoxGeometry(a, b, e),
      x + a / 2,
      y + b / 2,
      z + e / 2,
      color,
      shade,
    )
  }
  function feet(y, color = ink, inset = 5, end = d) {
    for (const x of [inset, w - inset])
      for (const z of [inset, end - inset])
        put(new T.CylinderGeometry(2.4, 1.5, y, 12), x, y / 2, z, color)
  }
  if (['Canapea', 'Colțar', 'Fotoliu'].includes(p.type)) {
    const depth = p.short || d,
      seat = p.seat || 44,
      round = is(/STADIL|ANDRUP|DYVLINGE|GLOSTRUP|LILLESÄTER/),
      wing = is(/STRANDMON|OSKARSHAMN/),
      wood = is(/POÄNG|EKENÄSET|KNUDBY|HUNDESTED|HAGESTED/),
      skirt = is(/EKTORP|HYLTARP|ROCKSJÖN/),
      low = is(/KIVIK|JÄTTEBO|FRIHETEN|KLIPPAN/),
      tuft = is(/LANDSKRONA|STRANDMON|PARADIS|NYHAMN/)
    const leg = Math.min(
      p.leg ?? (low || skirt || round ? 4 : wing || wood ? 20 : 13),
      seat - 15,
    )
    const arm = is(/HAMMARN|NYHAMN|PARADIS|HARNDRUP|ILDVED/) ? 0 : p.arm,
      armTop = Math.min(
        h - 2,
        p.rise ?? (low ? seat + 11 : round ? h - 4 : seat + 19),
      )
    const count = p.seats,
      width = (w - arm * 2) / count,
      th = Math.min(15, seat - leg - 4),
      base = seat - th
    if (is(/DYVLINGE|ONSEVIG|LILLESÄTER/)) {
      put(new T.CylinderGeometry(23, 24, 2, 32), w / 2, 1, d / 2, ink)
      put(new T.CylinderGeometry(4, 4, leg, 16), w / 2, leg / 2, d / 2, ink)
    } else feet(leg, wood || wing || skirt ? oak : ink, 6, depth)
    box(1, leg, 1, w - 2, base - leg, depth - 2, c, 3, 0.75)
    if (skirt) box(0.4, 1, 0.4, w - 0.8, base - 2, depth - 0.8, c, 1, 0.94)
    box(
      0,
      base - 1,
      0,
      w,
      Math.min(h - base - 2, seat + 21 - base),
      12,
      c,
      4,
      0.86,
    )
    if (p.short) {
      const x = p.left ? 0 : w - p.chaise
      box(x, leg, depth - 2, p.chaise, base - leg, d - depth + 1, c, 3, 0.75)
      for (const a of [x + 6, x + p.chaise - 6])
        put(new T.CylinderGeometry(2.4, 1.5, leg, 12), a, leg / 2, d - 7, ink)
    }
    for (const x of [0, w - arm]) {
      if (!arm) break
      if (wood) {
        box(x, armTop - 4, 9, arm, 4, depth - 12, oak, 1)
        box(x + 1, 0, depth - 15, arm - 2, armTop - 3, 5, oak, 1)
      } else {
        box(
          x,
          leg,
          3,
          arm,
          armTop - leg,
          depth - 3,
          c,
          round ? 10 : skirt ? 6 : 3,
        )
        if (wing) box(x, seat, 5, arm, h - seat - 3, 31, c, 5)
        if (skirt) box(x, armTop - 13, 3, arm, 14, depth - 3, c, 7)
      }
    }
    for (let i = 0; i < count; i++) {
      const ext = p.short && i === (p.left ? 0 : count - 1)
      const x = arm + i * width,
        front = ext ? d : depth
      const cushion = ext ? p.chaise : width,
        start = ext && p.left ? 0 : x
      box(start, base, 12, cushion, th, front - 12, c, round ? 7 : 4, 1.04)
      box(
        start + 0.8,
        seat - th * 0.52,
        front - 0.65,
        cushion - 1.6,
        0.45,
        0.6,
        c,
        0.2,
        0.77,
      )
      const bh = h - seat + 2,
        bd = wood ? 12 : round ? 24 : 19
      const back = box(
        x + 0.25,
        seat - 2,
        wood ? 5 : 7,
        width - 0.5,
        bh,
        bd,
        c,
        round ? 10 : 4,
        1.02,
      )
      back.rotation.x = -0.14
      const pos = back.geometry.attributes.position
      let highest = 0
      for (let j = 0; j < pos.count; j++)
        highest = Math.max(
          highest,
          pos.getY(j) * Math.cos(0.14) + pos.getZ(j) * Math.sin(0.14),
        )
      back.position.y = h - highest
      if (tuft)
        for (const u of [0.25, 0.5, 0.75])
          for (const v of [0.34, 0.68]) {
            const q = back.localToWorld(
              new T.Vector3((u - 0.5) * (width - 0.5), (v - 0.5) * bh, bd / 2),
            )
            group.worldToLocal(q)
            put(
              new T.SphereGeometry(0.92, 8, 6),
              q.x + w / 2,
              q.y,
              q.z + d / 2,
              c,
              0.6,
            )
          }
    }
  } else if (p.type === 'Birou') {
    const frame = is(/SKOVLUNDE|TRAPPEDAL|HALSTED|LINDVED/)
      ? ink
      : is(/TAMHOLT|HAGE/)
        ? oak
        : c
    box(0, h - 3, 0, w, 3, d, c, 0.55)
    for (const x of [2, w - 6]) {
      for (const z of [2, d - 6]) box(x, 0, z, 4, h - 3, 4, frame)
      if (is(/VANDBORG|ASTRUP|SKOVLUNDE|TRAPPEDAL/))
        box(x, 0, 2, 4, 3, d - 4, frame)
    }
    box(3, h - 10, 3, w - 6, 7, 3, frame)
    if (p.drawers === 4 || is(/BILLUND/)) {
      box(w - 40, 1, 1, 39, h - 4, d - 3, c, 0, 0.7)
      for (let i = 0; i < 4; i++)
        box(
          w - 39,
          4 + (i * (h - 7)) / 4,
          d - 2,
          37,
          (h - 7) / 4 - 0.6,
          2,
          c,
          0.3,
        )
    } else if (p.drawers)
      for (let i = 0; i < p.drawers; i++) {
        const a = (w - 14) / p.drawers
        box(7 + i * a, h - 14, 4, a - 0.4, 10.6, d - 5, c, 0.5, 0.94)
        box(7 + (i + 0.5) * a - 5, h - 10, d - 1, 10, 1, 1, ink)
      }
  } else {
    const tv = p.type === 'Comodă TV',
      shelf = p.type === 'Bibliotecă',
      night = p.type === 'Noptieră',
      ward = p.type === 'Dulap'
    const open =
        shelf &&
        is(/ASTRUP|VANDBORG|LINDVED|TRAPPEDAL|BROBY|LYNGERUP|GLUDSTED/),
      cube = is(/KALLAX/) && shelf
    const trim = is(/MARKSKEL|HEMNES|GULLABERG|IDANÄS|HAUGA|FJÄLLBO/),
      lip = trim ? 2.8 : 1.9
    const floor = cube
      ? 0
      : open
        ? 3
        : night || tv || is(/RÅDMANSÖ|IDANÄS/)
          ? 11
          : 5
    const frame = is(/TRAPPEDAL|VANDBORG|LYNGVIG|FJÄLLBO/) ? ink : c
    if (floor > 6) feet(floor, frame)
    else if (!open && !cube) box(1, 0, 1, w - 2, floor, d - 4, c, 0, 0.64)
    const face = shelf ? d : d - 4
    for (const x of [0, w - lip]) {
      if (open) {
        for (const z of [0, d - lip]) box(x, 0, z, lip, h, lip, frame)
      } else box(x, floor, 0, lip, h - floor, face, frame)
    }
    if (!cube && !open) box(0, floor, 0, w, h - floor, 1, c, 0, 0.65)
    box(0, h - lip, 0, w, lip, d, trim && is(/MARKSKEL|FJÄLLBO/) ? oak : c)
    box(0, floor, 0, w, lip, shelf ? d : d - 2, c, 0, 0.93)
    const y = floor + lip,
      H = h - lip - y
    function front(x, b, a, height, drawer = false, mirror = false, i = 0) {
      const color = mirror ? 0xabc0c5 : c,
        z = p.slide && i % 2 === 1 ? d - 3.95 : d - 2.2
      box(x + 0.16, b + 0.16, z, a - 0.32, height - 0.32, 1.7, color, 0.15)
      if ((trim || mirror || is(/GRIMO/)) && height > 15) {
        for (const xx of [x + 0.2, x + a - 3.7])
          box(xx, b + 0.15, z + 1.7, 3.5, height - 0.3, 0.4, c)
        for (const yy of [b + 0.2, b + height - 3.7])
          box(x + 0.2, yy, z + 1.7, a - 0.4, 3.5, 0.4, c)
      }
      if (p.slide) {
        for (const xx of [x + 0.2, x + a - 1])
          box(xx, b + 0.2, z + 1.7, 0.8, height - 0.4, 0.4, ink)
        if (is(/AULI|MEHAMN/))
          for (let j = 1; j < 4; j++)
            box(x, b + (j * height) / 4, z + 1.7, a, 0.7, 0.4, ink)
      } else if (
        !is(/STORKLINTA|LILLBERGET|BYÅS|BESTÅ|VIHALS|GURSKEN|KILBERGET/)
      ) {
        const pull = drawer ? Math.min(a * 0.4, trim ? 2 : 13) : 1.6,
          len = drawer ? 1.4 : Math.min(height / 3, trim ? 3 : 18)
        box(
          x + (drawer ? a / 2 - pull / 2 : i % 2 ? 3 : a - 4.6),
          b + height * 0.48 - len / 2,
          d - 0.5,
          pull,
          len,
          0.5,
          ink,
          0.2,
        )
      }
    }
    if (shelf) {
      const cols = cube
        ? Math.round(w / 36)
        : is(/BILLY/) && w > 81
          ? Math.ceil(w / 80)
          : 1
      const rows = cube ? Math.round(h / 36) : p.shelves || Math.round(h / 34)
      for (let i = 1; i < cols; i++) box((w * i) / cols - 1, y, 0, 2, H, d)
      for (let i = 1; i < rows; i++) box(0, y + (i * H) / rows - 1, 0, w, 2, d)
      if (p.drawers)
        for (let i = 0; i < p.drawers; i++)
          front(lip, y + (i * H) / rows, w - 2 * lip, H / rows, true)
    } else if (tv) {
      const slots = is(/LACK|ASTRUP|EJDRUP/)
        ? 1
        : is(/KALLAX/)
          ? 4
          : is(/LYNGVIG/)
            ? 2
            : 3
      for (let i = 1; i < slots; i++)
        box((w * i) / slots - 1, y, 1, 2, H, d - 2)
      for (let i = 0; i < slots; i++) {
        const a = (w - 2 * lip) / slots,
          x = lip + i * a
        if (is(/FJÄLLBO/)) {
          box(x, y, d - 2, a, H, 1, ink, 0, 0.4)
          for (let j = 0; j < a; j += 2)
            box(x + j, y, d - 1, 0.55, H, 1, 0x444444)
          box(x, y + H / 2, d - 2, a, 1.5, 2, ink)
        } else if (is(/BRIMNES|HEMNES/)) {
          box(x, y + H / 2, 1, a, 2, d - 2)
          front(x, y, a, H / 2, true)
        } else if (is(/BESTÅ|STOCKHOLM|LYNGVIG/) || (slots === 3 && i !== 1))
          front(x, y, a, H, false, false, i)
        else if (slots === 3) box(x, y + H / 2, 1, a, 2, d - 2)
      }
    } else if (ward || p.doors) {
      const n = p.doors,
        dh = p.drawers ? Math.min(H * 0.4, 18 * p.drawers) : 0
      for (let i = 0; i < n; i++) {
        const a = w / n,
          lower = i < 2 ? dh : 0
        front(
          i * a,
          y + lower,
          a,
          H - lower,
          false,
          p.mirror && (i === 1 || is(/AULI/)),
          i,
        )
      }
      for (let i = 0; i < p.drawers; i++)
        front(
          0,
          y + (i * dh) / p.drawers,
          w * Math.min(2 / n, 1),
          dh / p.drawers,
          true,
        )
    } else {
      const count = p.drawers || 3,
        cols = w > 100 ? 2 : 1,
        rows = count === 8 ? 3 : Math.ceil(count / cols)
      const rh = night && count === 1 ? H * 0.44 : H / rows
      for (let i = 0; i < rows; i++) {
        const n = count === 8 && i === 0 ? 4 : cols
        for (let j = 0; j < n; j++)
          front((w * j) / n, y + H - (i + 1) * rh, w / n, rh, true)
      }
    }
  }
  return group
}
