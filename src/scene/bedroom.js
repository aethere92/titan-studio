import * as T from 'three'
export function setupBedroom({
  mark,
  timber,
  decor,
  high,
  box,
  cyl,
  detail,
  footprint,
  place,
  pillow,
  textile,
  cotton,
  mat,
  ink,
  linen,
  white,
  glow,
  refresh,
}) {
  const q = Math.PI / 2,
    zc = 3.93
  const wood = mat({ map: timber }),
    leaf = mat(0x536345),
    fabric = textile(0x747c5c),
    green = textile(0x4f6348)
  const room = new T.Group()
  decor.add(room)
  // MALM lift-up bed, including the headboard. X is the long axis.
  let done = mark('bed', 'Pat MALM')
  footprint(0.03, 3.055, 2.1, 1.75)
  place('70404804', 1.08, 0, zc, q)
  box(0.1, 3.13, 2, 1.6, 0.24, 0.335, cotton, 0.055)
  for (let z of [3.55, 4.31]) {
    let p = pillow(0.429, 0.765, z, 0.6, 0.224, 0.5, cotton, 0.74)
    p.rotation.order = 'YXZ'
    p.rotation.y = q
    let b = pillow(0.67, 0.78, z, 0.49, 0.185, 0.492, green, 1.14)
    b.rotation.order = 'YXZ'
    b.rotation.y = q
  }
  for (let j = 0; j < 2; j++) {
    let geo = new T.PlaneGeometry(1, 1, 118, 110),
      p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      let a = p.getX(i) * 2,
        b = p.getY(i),
        x = (j ? 1.683 : 1.393) + b * (j ? 0.592 : 1.533)
      let e = Math.max(Math.abs(a) - 0.79, 0),
        wr =
          0.008 * Math.cos(a * 24 + x * 4) +
          0.007 * Math.sin(x * 21 + a * 17) +
          0.004 * Math.sin(52 * a + 5 * x)
      let y =
        0.672 +
        j * 0.057 +
        wr +
        0.013 * Math.sin(9 * a + 5 * x) -
        e * (j ? 1.55 : 1.29) -
        Math.max(0, x - 2.031) * 1.46
      p.setXYZ(
        i,
        x + 0.018 * Math.sin(9 * a),
        y,
        zc + a * (0.99 - 0.49 * e) + e * 0.033 * Math.sin(47 * x),
      )
    }
    geo.computeVertexNormals()
    let o = new T.Mesh(geo, j ? fabric : cotton)
    o.castShadow = o.receiveShadow = true
    decor.add(o)
  }
  done()
  done = mark('pax', 'PAX')
  // PAX / MEHAMN. Two sliding leaves, two rails and eight fixed shelves.
  footprint(0.025, 1.925, 2, 0.66)
  box(0.025, 1.925, 2, 0.012, 2.36, 0, linen)
  for (let x of [0.025, 1.016, 2.007])
    box(x, 1.93, 0.018, 0.575, 2.36, 0, linen)
  for (let y of [0.062, 2.34]) box(0.025, 1.936, 2, 0.57, 0.02, y, linen)
  box(0.025, 2.45, 2, 0.06, 0.062, 0, white)
  for (let x of [0.043, 1.034]) {
    for (let y of [0.65, 1.88, 2.11])
      box(x, 1.944, 0.973, 0.559, 0.018, y, linen)
    let bar = cyl(x + 0.487, 2.223, 0.012, 0.975, 1.24, mat(0x827667))
    bar.rotation.z = q

    box(x, 1.944, 0.973, 0.559, 0.018, 0.357, linen)
  }
  let slide = []
  for (let i = 0; i < 2; i++) {
    let start = decor.children.length,
      x = 0.028 + i * 0.992,
      z = 2.514 + i * 0.039
    for (let n = 0; n < 4; n++)
      box(
        x + 0.01,
        z,
        0.978,
        0.019,
        0.55,
        0.09 + n * 0.563,
        n === 0 ? wood : linen,
        0.002,
      )
    for (let n = 0; n < 5; n++)
      box(x, z - 0.002, 0.999, 0.029, 0.012, 0.078 + n * 0.563, white, 0.002)
    for (let a of [x, x + 0.983])
      box(a, z - 0.001, 0.015, 0.033, 2.266, 0.075, white, 0.003)
    let g = new T.Group()
    for (let obj of decor.children.slice(start)) g.add(obj)
    decor.add(g)
    slide.push(g)
  }
  done()
  done = mark('bedBilly', 'BILLY dormitor')
  // Tall bookcases with extensions
  footprint(2.05, 1.925, 0.4, 0.28)
  place('59581884', 2.25, 0, 2.065)
  for (let y of [0.09, 0.414, 0.738])
    for (let n = 0; n < 2; n++) storage(2.25, y + n * 0.081, 2.066, false)
  ivy(2.247, 1.714, 2.126)
  done()
  done = mark('bedTv', 'TV + BESTÅ + BILLY')
  // TV wall. 136 cm clear between the towers, display centred on the mattress.
  for (let z of [3.05, 4.81]) {
    footprint(3.1, z - 0.2, 0.28, 0.4)
    place('59581884', 3.24, 0, z, -q)
  }
  footprint(2.96, 3.33, 0.42, 1.2)
  for (let y of [0.22, 1.99]) {
    box(2.981, 3.33, 0.399, 1.2, 0.38, y, white, 0.002)
    for (let z of [3.332, 3.932])
      box(2.96, z, 0.02, 0.596, 0.376, y + 0.002, linen, 0.002)
  }
  box(3.343, 3.72, 0.056, 0.42, 0.29, 1.085, ink, 0.003)
  box(3.299, 3.316, 0.0469, 1.228, 0.706, 0.877, ink, 0.006)
  box(3.383, 3.917, 0.015, 0.026, 0.29, 0.6, white, 0.003)
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 540
  const ctx = canvas.getContext('2d'),
    sky = ctx.createLinearGradient(0, 0, 0, 540)
  sky.addColorStop(0, '#a2b3ad')
  sky.addColorStop(0.6, '#ffdeae')
  sky.addColorStop(1, '#e1b992')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 960, 540)
  ctx.fillStyle = '#fff4d3'
  ctx.beginPath()
  ctx.arc(632, 185, 63, 0, 7)
  ctx.fill()
  ;['#bcb294', '#909c86', '#5f7768', '#384f45', '#1f3531'].forEach(
    (colour, i) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(0, 540)
      for (let x = 0; x <= 960; x++)
        ctx.lineTo(
          x,
          233 +
            62 * i +
            56 * Math.sin(x * 0.006 + i * 3) +
            23 * Math.sin(x * 0.015 + i) +
            6 * Math.sin(x * 0.065 + i) +
            2 * Math.cos(x * 0.17),
        )
      ctx.lineTo(960, 540)
      ctx.fill()
    },
  )
  const art = new T.CanvasTexture(canvas)
  art.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(
    new T.PlaneGeometry(1.218, 0.685),
    new T.MeshStandardMaterial({
      map: art,
      emissiveMap: art,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.24,
    }),
  )
  panel.rotation.y = -q
  panel.position.set(3.298, 1.23, zc)
  decor.add(panel)
  function storage(x, y, z, turned) {
    let w = turned ? 0.26 : 0.18,
      d = turned ? 0.18 : 0.26
    box(x - w / 2, z - d / 2, w, d, 0.076, y, linen, 0.005)
    box(x - w / 2, z - d / 2, w, d, 0.009, y + 0.071, white, 0.004)
    box(
      x - (turned ? 0.131 : 0.033),
      z - (turned ? 0.033 : 0.131),
      turned ? 0.002 : 0.066,
      turned ? 0.066 : 0.002,
      0.012,
      y + 0.038,
      mat(0x827666),
      0.001,
    )
  }
  for (let z of [3.05, 4.81])
    for (let y of [0.09, 0.414, 0.738])
      for (let n = 0; n < 2; n++) storage(3.24, y + n * 0.081, z, true)
  function ivy(x, y, z) {
    cyl(x, z, 0.058, 0.099, y, mat(0x413b32))
    for (let a = 0; a < 6; a++)
      for (let n = 0; n < 10; n++) {
        let t = n / 9,
          u = a * 1.03,
          dist = 0.035 + 0.116 * Math.sin(t * 1.8)
        let m = new T.Mesh(new T.SphereGeometry(1, 9, 7), leaf)
        m.scale.set(0.028, 0.009, 0.038)
        m.position.set(
          x + dist * Math.cos(u) + 0.018 * Math.cos(n * 4),
          y + 0.135 + 0.062 * Math.sin(t * 4) - Math.pow(t, 3) * 0.258,
          z + dist * Math.sin(u) + 0.011 * Math.cos(n),
        )
        m.rotation.set(t * 0.8, u, t * 1.25)
        decor.add(m)
      }
  }
  ivy(3.18, 1.388, 4.81)
  done()
  // Reading and ambient light
  for (let z of [2.91, 4.95]) {
    let lamp = cyl(0.075, z, 0.041, 0.09, 1.26, ink)
    lamp.rotation.z = q
    let head = cyl(0.122, z, 0.039, 0.135, 1.151, ink)
    head.rotation.z = 0.345
    detail(cyl(0.145, z, 0.032, 0.006, 1.153, glow))
    let l = new T.PointLight(0xffcc88, 0.28, 1.12)
    l.position.set(0.182, 1.087, z)
    high.add(l)
  }
  detail(box(0.024, 3.073, 0.01, 1.71, 0.011, 0.987, glow))

  const c = document.createElement('canvas')
  c.width = 512
  c.height = 100
  const context = c.getContext('2d'),
    colors = context.createLinearGradient(0, 0, 0, 100)
  colors.addColorStop(0, '#ffd7a100')
  colors.addColorStop(0.6, '#ffd79855')
  colors.addColorStop(0.96, '#ffdea6ff')
  context.fillStyle = colors
  context.fillRect(0, 0, 512, 100)
  const aura = new T.Mesh(
    new T.PlaneGeometry(1.76, 0.35),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  )
  aura.rotation.y = q
  aura.position.set(0.008, 1.166, zc)
  high.add(aura)
  for (let z of [3.39, 3.93, 4.47]) {
    let l = new T.PointLight(0xffb661, 0.15, 0.95)
    l.position.set(0.28, 1.082, z)
    high.add(l)
  }
  const image = new T.TextureLoader().load('BED_ART', refresh)
  image.colorSpace = T.SRGBColorSpace
  image.offset.set(0.021, 0.31)
  image.repeat.set(0.958, 0.38)
  let painting = new T.Mesh(new T.PlaneGeometry(1.4, 0.56), mat({ map: image }))
  painting.rotation.y = q
  painting.position.set(0.027, 1.623, zc)
  painting.receiveShadow = true
  high.add(painting)
  detail(box(0.002, zc - 0.7, 0.023, 1.4, 0.56, 1.343, linen))
  // Small woven pendant
  detail(cyl(1.7, 3.68, 0.005, 0.215, 2.385, ink))
  for (let n = 0; n < 18; n++) {
    let t = n / 17,
      r = 0.058 + 0.074 * Math.sin(t * 2.08)
    let ring = new T.Mesh(new T.TorusGeometry(r, 0.004, 6, 56), wood)
    ring.rotation.x = q
    ring.position.set(1.7, 2.39 - t * 0.24, 3.68)
    high.add(ring)
  }
  for (let n = 0; n < 22; n++) {
    let a = (n * Math.PI) / 11
    let pts = Array.from({ length: 9 }, (_, i) => {
      let r = 0.058 + 0.074 * Math.sin((i / 8) * 2.08)
      return new T.Vector3(
        1.7 + r * Math.cos(a),
        2.39 - i * 0.03,
        3.68 + r * Math.sin(a),
      )
    })
    high.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.002, 5, false),
        wood,
      ),
    )
  }
  const bulb = new T.Mesh(new T.SphereGeometry(0.044, 24, 16), glow)
  bulb.position.set(1.7, 2.25, 3.68)
  high.add(bulb)
  const bulbLight = new T.PointLight(0xffdcad, 1.95, 3.2)
  bulbLight.position.set(1.7, 2.217, 3.68)
  high.add(bulbLight)
  return {
    open(state) {
      slide[0].position.x = state === 1 ? 0.975 : 0
      slide[1].position.x = state === 2 ? -0.975 : 0
    },
  }
}
