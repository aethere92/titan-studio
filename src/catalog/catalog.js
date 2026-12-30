import { footprint } from './retail.js'
import * as T from 'three'
import { products, model } from './models.js'

export function registerCatalogue(decor, items, movable) {
  for (const product of products) {
    const { id, name, w, d, type } = product
    for (let n = 1; n <= 8; n++) {
      const rects = footprint(product).map((r) => ({ ...r, hidden: true }))
      movable.push({
        id: 'extra-' + id + '-' + n,
        name:
          name +
          (product.brand
            ? ' · ' +
              Math.round(w * 1000) / 10 +
              '×' +
              Math.round(d * 1000) / 10 +
              ' cm'
            : '') +
          ' · ' +
          n,
        product,
        nodes: [],
        rects,
        soft: type === 'covor',
        build() {
          if (!this.nodes.length) {
            const root = new T.Group()
            this.nodes.push(root)
            this.transforms = [new T.Matrix4()]
            this.visibility = [true]
            decor.add(root)
            if (type !== 'covor') items.push(...rects)
            const mesh = model(product)
            mesh.position.set(w / 2, 0.002, d / 2)
            root.add(mesh)
          }
        },
      })
    }
  }
}

export function nearestSpace(product, center, walls, items) {
  const { w, d, type } = product
  const available = type === 'covor' ? [] : items.filter((i) => !i.hidden)
  const parts = footprint(product)
  const { px, pz } = center
  const [left, top, right, bottom] =
    px == null
      ? [0, 0, 9.28, 6.9]
      : px >= 7
        ? pz >= 3.7
          ? [7.08, 3.71, 9.28, 6.65]
          : [7.08, 0, 9.28, 3.64]
        : pz >= 5.5
          ? [0, 5.6, 6.94, 6.9]
          : px > 3.4
            ? [3.54, 0, 6.94, 5.35]
            : pz > 1.88
              ? [0, 1.905, 3.4, 5.35]
              : [0, 0, 3.4, 1.835]
  const x0 = Math.round((center.x - w / 2) * 100),
    z0 = Math.round((center.z - d / 2) * 100)
  let best
  const edge = (start, end, near) => {
    const a = Math.ceil(start * 100),
      b = Math.floor(end * 100 + 0.00001)
    if (a > b) return []
    const choices = new Set([a, b, Math.max(a, Math.min(b, near))])
    for (let i = a + 4; i < b; i += 5) choices.add(i)
    return choices
  }
  // Prefer a free footprint, even if it needs to turn along a wall.
  // Moves are offsets from the original centre, including after a turn.
  for (const turn of type === 'covor' || w === d ? [0] : [0, 1, 3]) {
    const width = turn ? d : w,
      depth = turn ? w : d
    const rectangles = parts.map((r) =>
      turn === 0
        ? r
        : {
            x: turn === 1 ? r.z : d - r.z - r.d,
            z: turn === 1 ? w - r.x - r.w : r.x,
            w: r.d,
            d: r.w,
          },
    )
    const xs = edge(left, right - width, x0 + (w - width) * 50),
      zs = edge(top, bottom - depth, z0 + (d - depth) * 50)
    for (const i of xs)
      for (const j of zs) {
        const x = i / 100,
          z = j / 100,
          dx = i + (width - w) * 50,
          dz = j + (depth - d) * 50
        const dist = (dx - x0) ** 2 + (dz - z0) ** 2 + (turn ? 1600 : 0)
        if (best && dist >= best.score) continue
        const overlaps = (r) =>
          rectangles.some(
            (p) =>
              x + p.x < r.x + r.w - 0.0001 &&
              x + p.x + p.w > r.x + 0.0001 &&
              z + p.z < r.z + r.d - 0.0001 &&
              z + p.z + p.d > r.z + 0.0001,
          )
        if ((x + width > 6.94 && z + depth > 6.65) || walls.some(overlaps))
          continue
        if (
          px != null &&
          type !== 'covor' &&
          overlaps({ x: px - 0.16, z: pz - 0.16, w: 0.32, d: 0.32 })
        )
          continue
        let score = dist
        for (const r of available) {
          if (!overlaps(r)) continue
          score += 1e7
          for (const p of rectangles) {
            const area =
              Math.max(
                0,
                Math.min(x + p.x + p.w, r.x + r.w) - Math.max(x + p.x, r.x),
              ) *
              Math.max(
                0,
                Math.min(z + p.z + p.d, r.z + r.d) - Math.max(z + p.z, r.z),
              )
            score += area * 1e6
          }
        }
        if (!best || score < best.score)
          best = { x: dx / 100, z: dz / 100, turn, score }
      }
    if (best && best.score < 1e7) break
  }
  return best
}

export function previews() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(200, 148)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1.35, 1.35, 1, -1, 0.01, 30)
  const sun = new T.DirectionalLight(0xffefd6, 2.4)
  sun.position.set(3, 5, 4)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xdfd5c6, 1.8))
  for (const p of products) {
    const mesh = model(p)
    mesh.position.y = -p.h / 2
    scene.add(mesh)
    camera.position.set(4, 3.2, 6)
    camera.lookAt(0, 0, 0)
    camera.zoom =
      1.48 / Math.max(0.7, p.h + 0.38 * (p.w + p.d), p.w * 0.85 + p.d * 0.5)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    p.image = renderer.domElement.toDataURL('image/webp', 0.81)
    scene.remove(mesh)
    mesh.traverse((o) => o.geometry?.dispose())
  }
  renderer.dispose()
  renderer.forceContextLoss()
}
