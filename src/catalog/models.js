import { retail, retailModel } from './retail.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
// Stable IDs are referenced by saved projects. Sizes are in cm.
/** @type {Array<[string,string,number,number,number,string]>} */
const rows = [
  ['shelf', 'Etajeră îngustă', 40, 28, 202, 'raft'],
  ['library', 'Bibliotecă albă', 80, 28, 237, 'raft'],
  ['oak', 'Bibliotecă stejar', 80, 35, 180, 'raft'],
  ['cube', 'Etajeră joasă', 120, 35, 80, 'raft'],
  ['dresser', 'Comodă cu sertare', 120, 45, 78, 'corp'],
  ['bedside', 'Noptieră', 45, 36, 54, 'corp'],
  ['wardrobe', 'Dulap dublu', 100, 60, 220, 'corp'],
  ['shoes', 'Pantofar', 80, 25, 100, 'corp'],
  ['media', 'Consolă TV', 160, 40, 48, 'corp'],
  ['desk', 'Birou compact', 120, 60, 74, 'masă'],
  ['wide', 'Birou dublu', 180, 80, 74, 'masă'],
  ['dining', 'Masă de dining', 140, 80, 75, 'masă'],
  ['round', 'Masă rotundă', 90, 90, 75, 'rotund'],
  ['coffee', 'Măsuță joasă', 80, 80, 38, 'rotund'],
  ['side', 'Masă laterală', 42, 42, 50, 'rotund'],
  ['console', 'Consolă hol', 110, 32, 78, 'masă'],
  ['arm', 'Fotoliu salvie', 82, 82, 84, 'canapea'],
  ['love', 'Canapea crem', 170, 90, 84, 'canapea'],
  ['long', 'Canapea verde', 220, 95, 84, 'canapea'],
  ['chair', 'Scaun', 46, 50, 84, 'scaun'],
  ['bench', 'Bancă', 110, 40, 45, 'masă'],
  ['pouf', 'Puf teracotă', 55, 55, 40, 'puf'],
  ['single', 'Pat simplu', 100, 210, 90, 'pat'],
  ['queen', 'Pat dublu', 170, 210, 90, 'pat'],
  ['king', 'Pat mare', 190, 210, 90, 'pat'],
  ['rug', 'Covor nisip', 160, 230, 1, 'covor'],
  ['smallrug', 'Covor oliv', 80, 160, 1, 'covor'],
  ['runner', 'Traversă', 70, 240, 1, 'covor'],
  ['lamp', 'Lampadar', 45, 45, 155, 'lampă'],
  ['paper', 'Lampă de podea', 36, 36, 80, 'lampă'],
  ['plant', 'Plantă în ghiveci', 60, 60, 108, 'plantă'],
  ['fern', 'Ferigă', 44, 44, 55, 'plantă'],
]
export const products = rows.map(([id, name, w, d, h, type]) => ({
  id,
  name,
  w: w / 100,
  d: d / 100,
  h: h / 100,
  type,
}))
products.unshift(...retail)
const oak = 0xb88b60,
  dark = 0x433830,
  linen = 0xe6dccc,
  green = 0x78846c,
  white = 0xf5f2e9
const materials = new Map()
function mat(color) {
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }))
  return materials.get(color)
}
export function model(product) {
  if (product.brand) return retailModel(product)
  const { id, w, d, h, type } = product
  const group = new T.Group()
  function put(geometry, x, y, z, c) {
    const m = new T.Mesh(geometry, mat(c))
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    group.add(m)
    return m
  }
  const box = (x, y, z, a, b, c, color, r = 0.006) =>
    put(new RoundedBoxGeometry(a, b, c, 2, r), x, y, z, color)
  const cyl = (y, r, height, c) =>
    put(new T.CylinderGeometry(r, r, height, 40), 0, y, 0, c)
  function legs(top) {
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        box(
          i * (w / 2 - 0.055),
          top / 2,
          j * (d / 2 - 0.055),
          0.038,
          top,
          0.038,
          dark,
        )
  }
  if (type === 'raft') {
    const c = ['shelf', 'library'].includes(id) ? white : oak,
      n = Math.round(h / 0.35)
    for (const i of [-1, 1]) box(i * (w / 2 - 0.01), h / 2, 0, 0.02, h, d, c)
    box(0, h / 2, 0.01 - d / 2, w - 0.04, h, 0.015, c)
    for (let i = 0; i <= n; i++)
      box(0, 0.01 + ((h - 0.02) * i) / n, 0, w - 0.04, 0.02, d, c)
    if (id === 'cube')
      for (const i of [-1, 1]) box((i * w) / 6, h / 2, 0, 0.02, h, d, c)
  } else if (type === 'corp') {
    box(0, 0.04, 0, w - 0.08, 0.08, d - 0.06, dark)
    box(0, h / 2 + 0.04, -0.018, w, h - 0.08, d - 0.036, oak)
    const n = id === 'wardrobe' ? 1 : Math.max(1, Math.round(h / 0.25)),
      cols = w > 0.9 ? 2 : 1,
      dh = (h - 0.1) / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < cols; j++) {
        const x = ((j + 0.5) * w) / cols - w / 2,
          y = 0.085 + (i + 0.5) * dh
        box(
          x,
          y,
          d / 2 - 0.028,
          w / cols - 0.007,
          dh - 0.006,
          0.019,
          id === 'wardrobe' ? green : linen,
        )
        box(x, y, d / 2 - 0.009, 0.13, 0.014, 0.017, dark)
      }
  } else if (type === 'masă' || type === 'scaun') {
    const t = type === 'scaun' ? 0.46 : h
    legs(t - 0.04)
    box(0, t - 0.02, 0, w, 0.04, d, oak, 0.016)
    if (type === 'scaun') box(0, 0.65, 0.025 - d / 2, w, 0.38, 0.05, oak, 0.024)
  } else if (type === 'rotund') {
    cyl(0.017, w * 0.31, 0.034, dark)
    cyl(h / 2, 0.048, h - 0.035, dark)
    cyl(h - 0.02, w / 2, 0.04, oak)
  } else if (type === 'canapea') {
    legs(0.14)
    box(0, 0.22, 0, w, 0.22, d, green, 0.06)
    const c = id === 'love' ? linen : green,
      n = Math.round(w / 0.78),
      b = (w - 0.28) / n
    for (const i of [-1, 1])
      box(i * (w / 2 - 0.07), 0.41, 0, 0.14, 0.49, d, c, 0.064)
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * b
      box(x, 0.39, 0.1, b - 0.006, 0.19, d - 0.2, c, 0.075)
      box(x, 0.57, 0.125 - d / 2, b - 0.004, 0.54, 0.25, c, 0.087)
    }
  } else if (type === 'pat') {
    box(0, 0.15, 0, w, 0.3, d, oak, 0.02)
    box(0, h / 2, 0.036 - d / 2, w, h, 0.072, oak)
    box(0, 0.4, 0.04, w - 0.07, 0.24, d - 0.1, white, 0.07)
    box(0, 0.53, 0.3, w - 0.02, 0.13, d - 0.62, linen, 0.06)
    for (let i of w > 1 ? [-1, 1] : [0])
      box((i * w) / 4, 0.56, -0.72, 0.69, 0.15, 0.4, white, 0.07)
    box(0, 0.601, 0.66, w, 0.035, 0.43, green)
  } else if (type === 'covor') {
    box(0, h / 2, 0, w, h, d, id === 'smallrug' ? green : linen)
    for (const i of [-1, 1]) box(0, h, i * (d / 2 - 0.05), w, 0.002, 0.013, oak)
  } else if (type === 'puf') {
    cyl(0.19, w / 2 - 0.01, 0.38, 0xa65f44)
    cyl(0.38, w / 2, 0.04, 0xbc765b)
  } else if (type === 'lampă') {
    cyl(0.018, w * 0.34, 0.036, dark)
    cyl(h * 0.4, 0.014, h * 0.8, dark)
    cyl(h - 0.15, w / 2, 0.3, 0xffe6b5)
  } else {
    cyl(h * 0.17, w * 0.24, h * 0.34, linen)
    cyl(h * 0.34, w * 0.25, 0.025, dark)
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        r = w * 0.32 * (1 - i / 22)
      const leaf = put(
        new T.SphereGeometry(1, 10, 8),
        Math.cos(a) * r,
        h * (0.45 + i * 0.019),
        Math.sin(a) * r,
        i % 2 ? green : 0x44583e,
      )
      leaf.scale.set(w * 0.085, h * 0.23, w * 0.046)
      leaf.rotation.set(0.48 * Math.cos(a), 0, 0.46 * Math.sin(a))
    }
  }
  return group
}
