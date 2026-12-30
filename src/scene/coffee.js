import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export function coffee(decor, brass) {
  const root = new T.Group()
  root.rotation.y = -Math.PI / 2
  root.position.set(8.99, 0.913, 5.726)
  decor.add(root)
  const mat = (color, metalness = 0, roughness = 0.55) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const graphite = mat(0x282926, 0.48, 0.29),
    gasket = mat(0x101210),
    chrome = mat(0xdce1df, 0.87, 0.19),
    silver = mat(0xb8babb, 0.68, 0.32),
    cream = mat(0xfcf3e4, 0.015, 0.25),
    nut = mat(0x774425),
    espresso = mat(0x391b0a, 0, 0.15),
    stone = mat(0xd3be9d),
    olive = mat(0x64734b),
    moss = mat(0x384d33),
    amber = mat(0x794019, 0.22, 0.23),
    sand = mat(0xb68b60),
    pi = Math.PI
  const add = (geo, m, x, y, z) => {
    let o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    root.add(o)
    return o
  }
  function block(x, y, z, w, h, d, m, r = 0.002) {
    return add(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z)
  }
  function disk(x, y, z, r, h, m) {
    return add(new T.CylinderGeometry(r, r, h, 48), m, x, y, z)
  }
  function rod(a, b, r, m, r2 = r) {
    let p = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(p),
      o = add(
        new T.CylinderGeometry(r2, r, d.length(), 20),
        m,
        ...p.addScaledVector(d, 0.5).toArray(),
      )
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    return o
  }
  function curve(pts, r, m) {
    return add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        32,
        r,
        10,
        false,
      ),
      m,
      0,
      0,
      0,
    )
  }
  function round(x, y, z, r, h, m) {
    let o = disk(x, y, z, r, h, m)
    o.rotation.x = pi / 2
    return o
  }
  function ring(x, y, z, r, t, m) {
    return add(new T.TorusGeometry(r, t, 12, 56), m, x, y, z)
  }
  function turn(x, y, z, profile, m) {
    return add(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        64,
      ),
      m,
      x,
      y,
      z,
    )
  }
  function shade(x, y, z, w, d, a) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    let g = c.getContext('2d')
    g.filter = 'blur(12px)'
    g.fillStyle = '#280f03'
    g.fillRect(24, 24, 80, 80)
    const mesh = add(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(c),
        transparent: true,
        opacity: a,
        depthWrite: false,
      }),
      x,
      y,
      z,
    )
    mesh.rotation.x = -pi / 2
    mesh.castShadow = false
    mesh.receiveShadow = false
  }
  shade(0, 0.0007, 0.03, 0.485, 0.554, 0.77)
  shade(-0.615, 0.0008, -0.091, 0.63, 0.324, 0.61)
  for (let [x, z, r] of [
    [-0.769, -0.097, 0.16],
    [-0.616, -0.119, 0.15],
    [-0.483, -0.042, 0.09],
    [-0.462, -0.154, 0.09],
  ])
    shade(x, 0.0225, z, r, r, 0.75)
  // Drip tray and back, raised feet, folded metal enclosure
  for (let x of [-0.117, 0.117])
    for (let z of [-0.105, 0.171]) disk(x, 0.011, z, 0.017, 0.02, gasket)
  block(0, 0.034, 0.032, 0.282, 0.04, 0.364, graphite, 0.014)
  block(0, 0.058, 0.116, 0.265, 0.009, 0.176, silver, 0.004)
  for (let i = 0; i < 20; i++)
    block(
      -0.121 + i * 0.0127,
      0.0628,
      0.115,
      0.006,
      0.001,
      0.142,
      gasket,
      0.0004,
    )
  block(0, 0.178, -0.059, 0.275, 0.293, 0.165, graphite, 0.02)
  block(0, 0.15, 0.024, 0.241, 0.179, 0.005, silver)
  block(0, 0.282, 0.064, 0.292, 0.112, 0.202, graphite, 0.018)
  block(0, 0.283, 0.166, 0.273, 0.087, 0.007, silver, 0.003)
  block(0, 0.34, 0.007, 0.265, 0.007, 0.275, chrome)
  for (let j = 0; j < 12; j++)
    block(0, 0.344, -0.109 + 0.019 * j, 0.22, 0.002, 0.003, gasket, 0.001)
  for (let x of [-0.147, 0.147])
    for (let j = 0; j < 7; j++)
      block(x, 0.265 + 0.007 * j, 0.01, 0.001, 0.002, 0.055, gasket, 0.0004)
  // Pressure gauge
  round(0, 0.285, 0.173, 0.035, 0.01, chrome)
  round(0, 0.285, 0.179, 0.029, 0.003, cream)
  ring(0, 0.285, 0.181, 0.031, 0.002, graphite)
  for (let i = 0; i < 25; i++) {
    let a = (i / 24 - 0.5) * 4.3,
      b = i % 4 ? 0.023 : 0.019
    rod(
      [b * Math.sin(a), 0.285 + b * Math.cos(a), 0.181],
      [0.026 * Math.sin(a), 0.285 + 0.026 * Math.cos(a), 0.181],
      0.00065,
      i > 19 ? nut : gasket,
    )
  }
  rod([0, 0.285, 0.182], [-0.016, 0.296, 0.182], 0.001, gasket)
  round(0, 0.285, 0.182, 0.003, 0.003, brass)
  for (let x of [-0.095, -0.057, 0.057, 0.095]) {
    round(x, 0.285, 0.174, 0.012, 0.009, gasket)
    round(x, 0.285, 0.179, 0.009, 0.005, chrome)
    round(
      x,
      0.307,
      0.171,
      0.002,
      0.002,
      new T.MeshBasicMaterial({ color: 0xffdf8e }),
    )
  }
  // Group head, walnut portafilter, steam wand
  for (let [y, r, h, m] of [
    [0.224, 0.052, 0.016, chrome],
    [0.211, 0.047, 0.01, gasket],
    [0.199, 0.045, 0.016, silver],
    [0.187, 0.036, 0.009, chrome],
    [0.177, 0.009, 0.014, chrome],
  ])
    disk(-0.02, y, 0.113, r, h, m)
  rod([-0.02, 0.199, 0.127], [-0.097, 0.199, 0.174], 0.009, chrome)
  rod([-0.097, 0.199, 0.174], [-0.193, 0.195, 0.226], 0.014, nut, 0.018)
  rod([-0.193, 0.195, 0.226], [-0.197, 0.195, 0.229], 0.018, brass)
  curve(
    [
      [0.099, 0.228, 0.105],
      [0.112, 0.189, 0.115],
      [0.15, 0.166, 0.151],
      [0.151, 0.092, 0.166],
    ],
    0.004,
    chrome,
  )
  rod([0.15, 0.111, 0.162], [0.151, 0.09, 0.166], 0.006, silver)
  round(0.148, 0.285, 0.085, 0.023, 0.038, graphite).rotation.set(0, 0, pi / 2)
  function cup(x, y, z, r, m, full) {
    let h = r * 1.52
    turn(
      x,
      y,
      z,
      [
        [0, 0],
        [r * 0.63, 0],
        [r * 0.69, 0.006],
        [r * 0.92, 0.024],
        [r, h - 0.002],
        [r * 0.98, h],
        [r * 0.9, h],
        [r * 0.85, 0.023],
        [0.014, 0.009],
        [0, 0.008],
      ],
      m,
    )
    curve(
      [
        [x + r * 0.94, y + h * 0.8, z],
        [x + r * 1.39, y + h * 0.78, z],
        [x + r * 1.42, y + h * 0.49, z],
        [x + r * 0.84, y + h * 0.23, z],
      ],
      0.004,
      m,
    )
    if (full) {
      disk(x, y + h - 0.009, z, r * 0.9, 0.001, espresso)
      ring(x, y + h - 0.008, z, r * 0.83, 0.0018, sand).rotation.x = pi / 2
    }
  }
  cup(-0.02, 0.064, 0.112, 0.039, cream, true)
  const trayStart = root.children.length
  // Tray, fluted glass jar, hand-thrown ceramics
  block(-0.614, 0.009, -0.092, 0.511, 0.017, 0.227, nut, 0.008)
  block(-0.614, 0.018, -0.092, 0.497, 0.008, 0.214, sand, 0.004)
  disk(-0.616, 0.102, -0.119, 0.061, 0.16, amber)
  for (let i = 0; i < 54; i++) {
    let a = (i * 2 * pi) / 54
    disk(
      -0.616 + 0.061 * Math.cos(a),
      0.103,
      -0.119 + 0.061 * Math.sin(a),
      0.0025,
      0.151,
      amber,
    )
  }
  disk(-0.616, 0.19, -0.119, 0.066, 0.016, nut)
  disk(-0.616, 0.202, -0.119, 0.014, 0.012, brass)
  cup(-0.483, 0.022, -0.042, 0.044, cream, false)
  cup(-0.462, 0.022, -0.154, 0.043, stone, false)
  turn(
    -0.769,
    0.022,
    -0.097,
    [
      [0, 0],
      [0.052, 0],
      [0.058, 0.01],
      [0.074, 0.044],
      [0.076, 0.084],
      [0.068, 0.119],
      [0.051, 0.142],
      [0.032, 0.155],
      [0.028, 0.168],
      [0.028, 0.196],
      [0.022, 0.196],
      [0.021, 0.18],
      [0.024, 0.16],
    ],
    stone,
  )
  disk(-0.769, 0.204, -0.097, 0.022, 0.005, nut)
  for (let j = 0; j < 5; j++) {
    let origin = new T.Vector3(-0.769, 0.202, -0.097),
      tip = new T.Vector3(
        -0.768 + 0.09 * (j - 2),
        0.55 - 0.029 * Math.abs(j - 2) + 0.04 * Math.sin(j * 5),
        -0.11 + 0.092 * Math.cos(j * 4),
      )
    let mid = origin.clone().lerp(tip, 0.5)
    mid.x -= 0.023
    let stem = new T.CatmullRomCurve3([origin, mid, tip])
    add(new T.TubeGeometry(stem, 18, 0.0017, 6, false), nut, 0, 0, 0)
    for (let i = 0; i < 12; i++) {
      let p = stem.getPoint(0.25 + i * 0.065),
        a = i * 2.39 + j * 0.7,
        d = new T.Vector3(
          Math.sin(a),
          0.5 + 0.45 * Math.sin(i),
          Math.cos(a),
        ).normalize()
      let o = add(
        new T.SphereGeometry(1, 12, 8),
        i % 3 ? olive : moss,
        ...p.addScaledVector(d, 0.033).toArray(),
      )
      o.scale.set(0.011, 0.038, 0.002)
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d)
    }
  }

  for (const o of root.children.slice(trayStart)) o.position.z += 0.116
}
