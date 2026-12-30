import * as T from 'three'
export function bath({
  mark,
  decor,
  high,
  box,
  cyl,
  detail,
  footprint,
  mat,
  ink,
  linen,
  white,
  glow,
  ash,
  chrome,
  cotton,
}) {
  const pi = Math.PI,
    porcelain = mat({ color: 0xfffdf7, roughness: 0.21 }),
    brass = mat(0xb59869),
    rubber = mat(0x252524)
  function light(x, y, z, p, d) {
    let o = new T.PointLight(0xffd49d, p, d)
    o.position.set(x, y, z)
    high.add(o)
  }
  function pipe(points, r, m = ink) {
    let mesh = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
        36,
        r,
        12,
        false,
      ),
      m,
    )
    decor.add(mesh)
  }
  function vessel(x, z, w, d, profile, n = 4, m = porcelain) {
    let vs = [],
      ids = [],
      N = 96,
      pow = (a) => Math.sign(a) * Math.abs(a) ** (2 / n)
    profile.forEach(([a, b, y], j) => {
      for (let i = 0; i < N; i++) {
        let t = (i * 2 * pi) / N,
          k = j * N + i,
          l = j * N + ((i + 1) % N)
        vs.push(
          x + w * 0.5 * a * pow(Math.cos(t)),
          y,
          z + d * 0.5 * b * pow(Math.sin(t)),
        )
        if (j) ids.push(k - N, k, l, l, l - N, k - N)
      }
    })
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
    g.setIndex(ids)
    g.computeVertexNormals()
    let obj = new T.Mesh(g, m)
    obj.receiveShadow = obj.castShadow = true
    decor.add(obj)
  }
  const c = document.createElement('canvas')
  c.width = c.height = 512
  let ctx = c.getContext('2d')
  ctx.fillStyle = '#d5c4ad'
  ctx.fillRect(0, 0, 512, 512)
  let seed = 716,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let s of [8, 32, 128, 512]) {
    let tmp = document.createElement('canvas')
    tmp.width = tmp.height = s
    let t = tmp.getContext('2d')
    for (let i = 0; i < s * s; i++) {
      t.fillStyle = rand() < 0.5 ? '#674e37' : '#fff9ee'
      t.fillRect(i % s, Math.floor(i / s), 1, 1)
    }
    ctx.globalAlpha = s === 512 ? 0.065 : 0.038
    ctx.drawImage(tmp, 0, 0, 512, 512)
  }
  let map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const tile = mat({ map, roughness: 0.73, bumpMap: map, bumpScale: 0.0015 })
  function skin(...args) {
    const o = box(...args),
      [x, z, w, d, h] = args
    o.userData.cover =
      'Baie · ' +
      (h < 0.01
        ? 'Podea'
        : 'Perete ' +
          (w > d ? (z < 1 ? 'nord' : 'sud') : x < 1 ? 'vest' : 'est'))
    return o
  }
  // Centred cuts, 2 mm joints. Wall skins only in the walkthrough.
  for (let x of [-0.07, 1.13])
    for (let z of [-0.2825, 0.3175, 0.9175, 1.5175]) {
      let a = Math.max(0, x),
        b = Math.max(0, z)
      skin(
        a + 0.001,
        b + 0.001,
        Math.min(x + 1.2, 2.26) - a - 0.002,
        Math.min(z + 0.6, 1.835) - b - 0.002,
        0.006,
        0.003,
        tile,
      )
    }
  for (let j = 0; j < 5; j++) {
    let y = 0.01 + j * 0.6,
      h = Math.min(0.598, 2.598 - y)
    for (let x of [0, 1.13])
      for (let z of [0.002, 1.821])
        detail(skin(x + 0.001, z, 1.128, 0.012, h, y, tile))
    for (let z of [0, 0.9175])
      detail(skin(0.001, z + 0.001, 0.012, 0.9155, h, y, tile))
    for (let [z, d] of [
      [0.014, 0.263],
      [1.005, 0.813],
    ])
      detail(skin(2.246, z, 0.012, d, h, y, tile))
  }
  const tubEnd = mark('tub', 'Cadă și duș')
  footprint(0.015, 0.016, 0.7, 1.6)
  vessel(
    0.365,
    0.816,
    0.7,
    1.6,
    [
      [1, 1, 0.52],
      [1, 1, 0.548],
      [0.99, 0.995, 0.555],
      [0.83, 0.91, 0.555],
      [0.8, 0.9, 0.54],
      [0.74, 0.81, 0.21],
      [0.64, 0.72, 0.16],
      [0, 0, 0.16],
    ],
    5,
  )
  // Apron surrounds an empty basin.
  box(0.697, 0.017, 0.016, 1.596, 0.514, 0.009, tile)
  box(0.016, 1.616, 0.698, 0.204, 0.545, 0.009, tile)
  cyl(0.365, 0.286, 0.034, 0.007, 0.16, chrome)
  detail(
    box(
      0.705,
      0.024,
      0.009,
      0.768,
      1.47,
      0.556,
      mat({
        color: 0xa7cec9,
        transparent: true,
        opacity: 0.115,
        depthWrite: false,
      }),
    ),
  ).castShadow = false
  detail(box(0.701, 0.015, 0.017, 0.018, 1.48, 0.55, ink))
  detail(box(0.707, 0.791, 0.006, 0.004, 1.47, 0.556, mat(0x81958d)))
  pipe(
    [
      [0.36, 1, 0.07],
      [0.36, 2.03, 0.07],
      [0.36, 2.105, 0.1],
      [0.36, 2.11, 0.41],
    ],
    0.012,
  )
  cyl(0.36, 0.41, 0.111, 0.019, 2.077, ink)
  cyl(0.36, 0.41, 0.009, 0.025, 2.092, ink)
  for (let i = 0; i < 32; i++)
    cyl(
      0.36 + 0.085 * Math.cos((i * pi) / 16),
      0.41 + 0.085 * Math.sin((i * pi) / 16),
      0.0025,
      0.005,
      2.073,
      rubber,
    )
  box(0.217, 0.04, 0.286, 0.055, 0.05, 0.956, ink, 0.02)
  pipe(
    [
      [0.28, 0.97, 0.077],
      [0.255, 0.68, 0.155],
      [0.17, 0.73, 0.19],
      [0.16, 1.32, 0.11],
    ],
    0.006,
  )
  pipe(
    [
      [0.16, 1.31, 0.11],
      [0.16, 1.51, 0.138],
    ],
    0.018,
  )
  box(0.015, 0.55, 0.105, 0.776, 0.027, 1.047, ash, 0.004)
  box(0.015, 0.55, 0.105, 0.776, 0.025, 1.472, tile)
  detail(box(0.087, 0.55, 0.008, 0.774, 0.005, 1.465, glow))
  light(0.152, 1.38, 0.94, 0.18, 0.8)
  function soap(x, z, y, h) {
    cyl(x, z, 0.035, h, y, mat(0x644331))
    cyl(x, z, 0.0355, h * 0.47, y + 0.031, linen)
    cyl(x, z, 0.013, 0.028, y + h, ink)
    box(x - 0.009, z - 0.034, 0.018, 0.045, 0.009, y + h + 0.025, ink)
  }
  soap(0.072, 0.68, 1.074, 0.159)
  soap(0.072, 0.776, 1.074, 0.117)
  // Floating ribbed vanity and ceramic bowl
  tubEnd()
  const sinkEnd = mark('vanity', 'Lavoar și oglindă')
  footprint(0.752, 1.371, 0.6, 0.45)
  box(0.752, 1.395, 0.6, 0.426, 0.405, 0.28, ash, 0.009)
  for (let i = 0; i < 40; i++)
    box(0.754 + i * 0.015, 1.374, 0.011, 0.025, 0.397, 0.284, ash, 0.005)
  box(0.747, 1.37, 0.61, 0.45, 0.035, 0.687, tile, 0.006)
  vessel(
    1.05,
    1.57,
    0.385,
    0.354,
    [
      [0.54, 0.54, 0.722],
      [0.81, 0.81, 0.756],
      [0.99, 0.99, 0.834],
      [1, 1, 0.862],
      [0.93, 0.93, 0.862],
      [0.88, 0.88, 0.818],
      [0.61, 0.61, 0.767],
      [0, 0, 0.756],
    ],
    2,
  )
  cyl(1.05, 1.57, 0.02, 0.006, 0.756, chrome)
  pipe(
    [
      [1.05, 1.044, 1.821],
      [1.05, 1.044, 1.608],
      [1.05, 1, 1.59],
    ],
    0.013,
  )
  box(1.176, 1.754, 0.035, 0.067, 0.035, 1.025, ink, 0.012)
  soap(1.296, 1.73, 0.722, 0.115)
  detail(box(0.784, 1.768, 0.537, 0.045, 0.947, 1.158, ink, 0.022))
  detail(
    box(
      0.794,
      1.763,
      0.517,
      0.008,
      0.927,
      1.168,
      mat({ color: 0xb8b3a5, metalness: 0.64, roughness: 0.18 }),
      0.004,
    ),
  )
  for (let y of [1.145, 2.112, 0.276]) {
    detail(box(0.8, y < 1 ? 1.43 : 1.785, 0.51, 0.008, 0.005, y, glow))
    light(1.05, y, y < 1 ? 1.48 : 1.717, 0.23, 0.95)
  }
  // Concealed cistern and Connect E803501
  sinkEnd()
  const toiletEnd = mark('toilet', 'WC și bideu')
  footprint(1.57, 1.125, 0.47, 0.7)
  box(1.387, 1.666, 0.854, 0.151, 1.183, 0.01, tile, 0.004)
  box(1.382, 1.65, 0.864, 0.17, 0.025, 1.194, ash, 0.005)
  box(1.691, 1.653, 0.229, 0.013, 0.142, 0.863, ink, 0.005)
  for (let x of [1.756, 1.858])
    box(x - 0.04, 1.646, 0.08, 0.008, 0.065, 0.9, metallic(), 0.003)
  function metallic() {
    return mat(0x53504b)
  }
  vessel(
    1.805,
    1.396,
    0.36,
    0.54,
    [
      [0.04, 0.04, 0.07],
      [0.58, 0.63, 0.084],
      [0.94, 0.97, 0.19],
      [1, 1, 0.37],
      [0.99, 0.99, 0.41],
      [0, 0, 0.41],
    ],
    2.65,
  )
  box(1.67, 1.462, 0.27, 0.206, 0.26, 0.115, porcelain, 0.045)
  vessel(
    1.805,
    1.396,
    0.375,
    0.52,
    [
      [0.97, 0.99, 0.413],
      [1, 1, 0.435],
      [0.98, 0.986, 0.45],
      [0.96, 0.97, 0.457],
      [0.91, 0.939, 0.477],
      [0, 0, 0.478],
    ],
    2.4,
  )
  box(1.62, 1.503, 0.37, 0.155, 0.16, 0.414, porcelain, 0.043)
  box(1.994, 1.297, 0.095, 0.323, 0.044, 0.424, porcelain, 0.02)
  for (let i = 0; i < 6; i++)
    box(
      2.023,
      1.33 + i * 0.04,
      0.036,
      0.022,
      0.004,
      0.468,
      i === 0 ? brass : chrome,
      0.002,
    )
  // Laundry on north wall of the small passage
  toiletEnd()
  const washEnd = mark('laundry', 'LG + ENHET')
  footprint(2.77, 0.1, 0.6, 0.627)
  box(2.77, 0.1, 0.6, 0.565, 0.85, 0.009, white, 0.014)
  box(2.784, 0.665, 0.572, 0.006, 0.696, 0.027, linen, 0.003)
  function disc(x, y, z, r, h, m) {
    let o = cyl(x, z, r, h, y - h / 2, m)
    o.rotation.x = pi / 2
  }
  disc(3.07, 0.399, 0.679, 0.236, 0.026, rubber)
  disc(3.07, 0.399, 0.697, 0.22, 0.022, chrome)
  disc(3.07, 0.399, 0.709, 0.211, 0.024, ink)
  disc(
    3.07,
    0.399,
    0.723,
    0.166,
    0.008,
    mat({ color: 0x192329, metalness: 0.53, roughness: 0.145 }),
  )
  box(2.782, 0.664, 0.186, 0.014, 0.094, 0.743, linen, 0.004)
  box(2.796, 0.678, 0.149, 0.004, 0.012, 0.762, chrome)
  disc(3.06, 0.788, 0.683, 0.047, 0.034, chrome)
  disc(3.06, 0.788, 0.703, 0.04, 0.009, linen)
  box(3.161, 0.665, 0.191, 0.013, 0.077, 0.749, ink, 0.004)
  for (let i = 0; i < 7; i++)
    box(3.175 + i * 0.025, 0.679, 0.01, 0.002, 0.003, 0.763, white)
  for (let x of [2.77, 3.349])
    box(x, 0.015, 0.021, 0.3, 0.75, 1.185, white, 0.002)
  for (let y of [1.185, 1.55, 1.914])
    box(2.79, 0.015, 0.56, 0.3, 0.021, y, white, 0.002)
  for (let i = 0; i < 3; i++)
    soap(2.87 + i * 0.09, 0.2, 1.206, 0.16 + i * 0.031)
  for (let i = 0; i < 3; i++)
    box(3.051, 0.045, 0.276, 0.242, 0.067, 1.572 + i * 0.068, cotton, 0.022)
  washEnd()
  light(2.888, 2.32, 0.74, 2.35, 2.2)
  light(1.72, 2.3, 1.27, 1.65, 2.32)
}
