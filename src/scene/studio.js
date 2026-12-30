import { collectors } from './collectors.js'
import * as T from 'three'
export function studio({
  register,
  refresh,
  timber,
  veneer,
  items,
  decor,
  box,
  cyl,
  mat,
  footprint,
  place,
  ink,
  linen,
  metal,
  ash,
  white,
  cream,
  olive,
  paper,
  tv,
}) {
  const pi = Math.PI,
    iron = mat(0x171818),
    gold = mat(0xd19b56),
    cone = mat(0x383937)
  // A continuous landscape across three bezels.
  const paperSky = document.createElement('canvas')
  paperSky.width = 1920
  paperSky.height = 360
  const ctx = paperSky.getContext('2d'),
    g = ctx.createLinearGradient(0, 0, 0, 360)
  g.addColorStop(0, '#859c9b')
  g.addColorStop(1, '#ffe2b7')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1920, 360)
  ctx.fillStyle = '#ffedc4'
  ctx.beginPath()
  ctx.arc(1030, 133, 51, 0, pi * 2)
  ctx.fill()
  ;['#acaaa0', '#788d82', '#506e67', '#2c4441'].forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(0, 360)
    for (let x = 0; x <= 1920; x++)
      ctx.lineTo(
        x,
        164 +
          i * 47 +
          39 * Math.sin(x * 0.009 + i * 2) +
          12 * Math.sin(x * 0.033 + i) +
          3 * Math.sin(x * 0.103 + i),
      )
    ctx.lineTo(1920, 360)
    ctx.fill()
  })

  const workStart = decor.children.length,
    workItem = items.length
  // MITTZON, independent telescoping columns supporting one moving assembly.
  footprint(4.44, 0.015, 1.6, 0.8)
  for (let x of [4.55, 5.93]) {
    box(x - 0.04, 0.064, 0.08, 0.7, 0.037, 0.005, white, 0.009)
    box(x - 0.036, 0.378, 0.072, 0.076, 0.626, 0.04, white, 0.004)
  }
  const start = decor.children.length
  for (let x of [4.55, 5.93]) {
    box(x - 0.03, 0.384, 0.06, 0.064, 0.49, 0.205, linen, 0.004)
    box(x - 0.045, 0.11, 0.09, 0.606, 0.032, 0.674, white, 0.005)
  }
  box(4.55, 0.381, 1.38, 0.07, 0.057, 0.639, white, 0.004)
  box(4.44, 0.015, 1.6, 0.8, 0.024, 0.706, white, 0.004)
  box(4.47, 0.115, 1.54, 0.004, 0.001, 0.73, metal)
  box(5.83, 0.77, 0.13, 0.06, 0.022, 0.687, ink, 0.004)
  for (let i = 0; i < 4; i++)
    box(5.85 + i * 0.026, 0.817, 0.011, 0.014, 0.002, 0.709, linen)
  for (let j of [-1, 0, 1]) {
    let a = -j * 0.81,
      x = 5.24 + j * 0.524,
      z = 0.218 + Math.abs(j) * 0.226
    let g = new T.Group()
    g.position.set(x, 1.075, z)
    g.rotation.y = a
    decor.add(g)
    function screen(w, h, d, y, b, m) {
      let o = box(0, 0, w, d, h, 0, m, 0.004)
      g.add(o)
      o.position.set(0, y, b)
    }
    screen(0.61, 0.355, 0.029, 0, 0, ink)
    const map = new T.CanvasTexture(paperSky)
    map.colorSpace = T.SRGBColorSpace
    map.repeat.x = 1 / 3
    map.offset.x = (j + 1) / 3
    screen(
      0.598,
      0.336,
      0.005,
      0.003,
      0.016,
      mat({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: 0.31,
        roughness: 0.33,
      }),
    )
    screen(0.025, 0.19, 0.026, -0.23, -0.032, metal)
    screen(0.22, 0.012, 0.16, -0.338, 0, metal)
  }
  box(5.01, 0.544, 0.42, 0.121, 0.016, 0.732, ink, 0.006)
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 4; j++)
      box(
        5.02 + i * 0.026,
        0.554 + j * 0.026,
        0.023,
        0.021,
        0.005,
        0.748,
        metal,
      )
  box(5.51, 0.59, 0.055, 0.086, 0.029, 0.732, ink, 0.014)
  const lift = new T.Group()
  for (let obj of decor.children.slice(start)) lift.add(obj)
  decor.add(lift)
  const chair = place('80510639', 5.24, 0.005, 1.245, pi)
  footprint(4.895, 0.92, 0.69, 0.65)
  const collection = collectors({ decor, box, mat, veneer, ink, refresh })
  const work = new T.Group()
  for (const o of decor.children.slice(workStart)) work.add(o)
  decor.add(work)
  const chairBase = new T.Group()
  chairBase.add(chair)
  decor.add(chairBase)
  const [desk, seat] = items.slice(workItem),
    towers = []
  // BILLY 80 × 28 × 237. Single atlas for both libraries.
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 1024
  const a = atlas.getContext('2d'),
    palette = [
      '#314249',
      '#8b4937',
      '#dac592',
      '#616c58',
      '#35405a',
      '#bf874f',
      '#dcd2ba',
      '#563833',
      '#a7aaa0',
      '#2c3430',
      '#62526b',
      '#827256',
    ]
  const bindings = palette.map((c) => mat(c))
  for (let i = 0; i < 64; i++) {
    const u = (i % 16) * 64,
      v = Math.floor(i / 16) * 256
    a.save()
    a.translate(u, v)
    a.fillStyle = palette[i % 12]
    a.fillRect(0, 0, 64, 256)
    const shade = a.createLinearGradient(0, 0, 64, 0)
    shade.addColorStop(0, '#0006')
    shade.addColorStop(0.24, '#fff2')
    shade.addColorStop(0.76, '#fff0')
    shade.addColorStop(1, '#0007')
    a.fillStyle = shade
    a.fillRect(0, 0, 64, 256)
    a.fillStyle = [2, 6, 8].includes(i % 12) ? '#302a26' : '#eddbad'
    for (let y of i % 3 ? [18, 23, 219] : [39, 195, 231])
      a.fillRect(6, y, 52, 2)
    a.font = 'bold 14px Georgia'
    a.textAlign = 'center'
    a.fillText(['I', 'II', 'III', 'IV', 'V'][i % 5], 32, 210)
    a.translate(32, 115)
    a.rotate(-pi / 2)
    a.font = 'bold 16px Georgia'
    a.fillText(
      [
        'ATLAS',
        'ORBITA',
        'DUNE',
        'COSMOS',
        'NORD',
        'SOLARIS',
        'ISTORIA',
        'ARTA',
      ][i % 8],
      0,
      5,
      129,
    )
    a.restore()
  }
  const cover = new T.CanvasTexture(atlas)
  cover.colorSpace = T.SRGBColorSpace
  cover.anisotropy = 8
  const bindingsFront = mat({ map: cover, roughness: 0.72 })
  for (const x of [3.99, 6.49]) {
    const begin = decor.children.length
    footprint(x - 0.4, 0.025, 0.8, 0.28)
    box(x - 0.4, 0.025, 0.8, 0.006, 2.37, 0, white)
    for (const a of [-0.4, 0.382])
      box(x + a, 0.031, 0.018, 0.274, 2.37, 0, white, 0.001)
    box(x - 0.382, 0.264, 0.764, 0.018, 0.08, 0, white)
    for (const [row, y] of [
      0.08, 0.4, 0.72, 1.04, 1.36, 1.68, 2, 2.351,
    ].entries()) {
      box(x - 0.382, 0.032, 0.764, 0.273, 0.019, y, white, 0.001)
      if (row === 7) break
      const sign = (x < 5 ? 1 : -1) * (row % 2 ? -1 : 1)
      let pos = x - sign * 0.374
      const count = [16, 12, 15, 9, 14, 13, 10][row]
      for (let j = 0; j < count; j++) {
        let n = (row * 17 + j * 7 + (x < 5 ? 0 : 29)) % 64,
          w = 0.024 + 0.017 * (0.5 + 0.5 * Math.sin(n * 1.63)),
          h = 0.195 + 0.082 * (0.5 + 0.5 * Math.cos(n * 4.32)),
          z = 0.233 + 0.039 * Math.cos(n * 2.7)
        let cx = pos + (sign * w) / 2
        pos += sign * (w + 0.002)
        box(cx - w / 2, 0.055, w, z - 0.055, h, y + 0.019, bindings[n % 12])
        const geo = new T.PlaneGeometry(w, h),
          uv = geo.attributes.uv
        for (let k = 0; k < 4; k++)
          uv.setXY(
            k,
            ((n % 16) + 0.02 + 0.96 * uv.getX(k)) / 16,
            1 - (Math.floor(n / 16) + 0.99 - 0.98 * uv.getY(k)) / 4,
          )
        const spine = new T.Mesh(geo, bindingsFront)
        spine.position.set(cx, y + 0.019 + h / 2, z + 0.0008)
        spine.receiveShadow = true
        decor.add(spine)
      }
      if (row === 3 || row === 6)
        for (let k = 0; k < 3; k++)
          box(
            x + sign * 0.232 - 0.113,
            0.072,
            0.226,
            0.173,
            0.033,
            y + 0.019 + 0.034 * k,
            bindings[(k + row) % 12],
            0.002,
          )
    }
    const group = new T.Group()
    for (let obj of decor.children.slice(begin)) group.add(obj)
    decor.add(group)
    towers.push({ group, x, rect: items.at(-1) })
  }
  const first = decor.children.length,
    firstItem = items.length
  const colors = [paper, ash, olive, ink, cream, mat(0x784132), mat(0x26373e)]
  place('50263838', 6.76, 0.005, 1.675, -pi / 2)
  footprint(6.62, 1.475, 0.28, 0.4)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++)
      box(
        6.65,
        1.525 + 0.041 * j,
        0.18,
        0.039,
        0.192 + 0.036 * Math.cos(i + j),
        0.102 + 0.317 * i,
        colors[(j + i) % 7],
      )
  const narrow = new T.Group()
  for (const o of decor.children.slice(first)) narrow.add(o)
  decor.add(narrow)
  const narrowBounds = items[firstItem]
  const albertStart = decor.children.length
  // ALBERT, open pine frame; stylised spines for the collector boxes.
  footprint(7.11, 1.38, 0.28, 0.64)
  for (let x of [6.62, 6.869])
    for (let z of [0.765, 1.373]) box(x, z, 0.031, 0.032, 1.59, 0, ash, 0.003)
  for (let i = 0; i < 5; i++) {
    let y = 0.063 + i * 0.375
    box(6.62, 0.765, 0.28, 0.64, 0.019, y, ash)
    if (i === 4) break
    if (i < 2)
      for (let j = 0; j < 2; j++)
        box(
          6.647,
          0.81 + j * 0.28,
          0.222,
          0.265,
          0.205,
          y + 0.019,
          linen,
          0.006,
        )
  }
  const rack = new T.Group()
  for (const o of decor.children.slice(albertStart)) rack.add(o)
  rack.rotation.y = pi
  rack.position.set(14.01, 0, 2.785)
  decor.add(rack)
  register('office', 'Birou + WoW', [work], [desk])
  register('chair', 'Scaun birou', [chairBase], [seat])
  towers.forEach(({ group, rect }, i) =>
    register('tower' + i, 'BILLY 80 · ' + (i + 1), [group], [rect]),
  )
  register('small', 'BILLY 40', [narrow], [narrowBounds])
  register('albert', 'ALBERT', [rack], [items.at(-1)])
  function layout(id, three) {
    const side = id === 2,
      dx = id === 1 ? 0.85 : 0
    work.rotation.set(0, side ? -pi / 2 : 0, 0)
    if (side) work.position.set(6.94, 0, 1.19 - 5.24)
    else work.position.set(dx, 0, 0)
    Object.assign(
      desk,
      side
        ? { x: 6.125, z: 0.39, w: 0.8, d: 1.6 }
        : { x: 4.44 + dx, z: 0.015, w: 1.6, d: 0.8 },
    )
    const tuck = id === 3 ? 0.1 : 0
    chair.position.z = -tuck
    Object.assign(
      seat,
      side
        ? { x: 5.37 + tuck, z: 0.845, w: 0.65, d: 0.69 }
        : { x: 4.895 + dx, z: 0.92, w: 0.69, d: 0.65 },
    )
    if (id === 3) {
      // Keep the entire workstation behind the sofa, facing the bedroom wall.
      work.rotation.set(0, pi / 2, 0)
      work.position.set(3.54, 0, 4.145 + 5.24)
      Object.assign(desk, { x: 3.555, z: 3.345, w: 0.8, d: 1.6 })
      Object.assign(seat, { x: 4.36, z: 3.8, w: 0.65, d: 0.69 })
    }
    const centers = [
      [3.99, 6.49],
      [3.99, 4.81],
      [4.19, 5.01],
      [0, 0],
      [3.99, 6.49],
    ][id]
    towers.forEach(({ group, x, rect }, i) => {
      group.rotation.set(0, id === 3 ? -pi / 2 : 0, 0)
      if (id === 3) {
        let z = 3.49 + i * 0.82
        group.position.set(6.94, 0, z - x)
        Object.assign(rect, { x: 6.635, z: z - 0.4, w: 0.28, d: 0.8 })
      } else {
        group.position.set(centers[i] - x, 0, 0)
        Object.assign(rect, { x: centers[i] - 0.4, z: 0.025, w: 0.8, d: 0.28 })
      }
    })
    const front = three && id === 2
    const x = three ? (front ? 5.43 : 3.57) : 7.11,
      z = three ? (front ? 0.025 : 1.86) : 3.116
    narrow.rotation.set(0, front ? pi / 2 : pi, 0)
    if (front) narrow.position.set(x - 1.475, 0, z + 6.9)
    else narrow.position.set(x + 6.9, 0, z + 1.875)
    Object.assign(narrowBounds, {
      x,
      z,
      w: front ? 0.4 : 0.28,
      d: front ? 0.28 : 0.4,
    })
    if (three && id === 3) {
      narrow.rotation.set(0, 0, 0)
      narrow.position.set(0.015, 0, 4.73 - 1.475)
      Object.assign(narrowBounds, { x: 6.635, z: 4.73, w: 0.28, d: 0.4 })
    }
    chairBase.position.copy(work.position)
    chairBase.rotation.copy(work.rotation)
    return { desk, seat, towers, narrowBounds }
  }
  // Balcony, observing position only
  const scopeStart = decor.children.length
  const x = 6.565,
    z = 6.347
  footprint(x - 0.285, z - 0.285, 0.57, 0.57)
  cyl(x, z, 0.283, 0.027, 0.02, iron)
  cyl(x, z, 0.28, 0.027, 0.05, white)
  for (let a of [-1, 1]) {
    box(
      x + a * 0.167 - 0.012,
      z - 0.162,
      0.024,
      0.324,
      0.554,
      0.074,
      white,
      0.012,
    )
    let disc = cyl(x + a * 0.17, z, 0.128, 0.03, 0.61, white)
    disc.rotation.z = pi / 2
    let knob = cyl(x + a * 0.196, z, 0.041, 0.063, 0.593, iron)
    knob.rotation.z = pi / 2
  }
  cyl(x, z, 0.119, 1.12, 0.131, white)
  for (let y of [0.125, 1.221]) cyl(x, z, 0.125, 0.035, y, iron)
  cyl(x, z, 0.112, 0.005, 1.255, cone)
  box(x + 0.085, z - 0.015, 0.085, 0.03, 0.041, 1.115, ink)
  cyl(x + 0.163, z, 0.023, 0.171, 1.041, white)
  cyl(x + 0.163, z, 0.028, 0.045, 1.184, iron)
  let focus = cyl(x, z + 0.145, 0.035, 0.092, 1.043, iron)
  focus.rotation.x = pi / 2
  register('scope', 'Sky-Watcher', decor.children.slice(scopeStart), [
    items.at(-1),
  ])
  const sound = [],
    soundItem = items.length
  // VASAGLE LET41X: single mesh shelf and four L-section legs.
  const meshCanvas = document.createElement('canvas')
  meshCanvas.width = meshCanvas.height = 128
  const ctxMesh = meshCanvas.getContext('2d')
  ctxMesh.clearRect(0, 0, 128, 128)
  ctxMesh.strokeStyle = 'white'
  ctxMesh.lineWidth = 7
  for (let n = -128; n <= 128; n += 64) {
    ctxMesh.beginPath()
    ctxMesh.moveTo(n, 0)
    ctxMesh.lineTo(n + 128, 128)
    ctxMesh.moveTo(n, 128)
    ctxMesh.lineTo(n + 128, 0)
    ctxMesh.stroke()
  }
  const meshMap = new T.CanvasTexture(meshCanvas)
  meshMap.wrapS = meshMap.wrapT = T.RepeatWrapping
  meshMap.repeat.set(6, 9)
  meshMap.anisotropy = 8
  const steel = mat({ color: 0x282625, metalness: 0.32, roughness: 0.43 })
  const meshSteel = mat({
    map: meshMap,
    color: 0x383531,
    alphaTest: 0.01,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.54,
  })
  const rustic = mat({ map: timber, roughness: 0.52 })
  rustic.color.setRGB(1.83, 1.55, 1.18)
  for (const side of [-1, 1]) {
    const soundStart = decor.children.length
    const center = 4.15 + side * 0.975,
      edge = center - 0.225,
      front = 6.38
    footprint(front, edge, 0.45, 0.45)
    box(front, edge, 0.45, 0.45, 0.018, 0.532, rustic, 0.002)
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const X = front + 0.006 + i * 0.402,
          Z = edge + 0.006 + j * 0.402
        box(X + i * 0.032, Z, 0.004, 0.036, 0.52, 0.012, steel, 0.001)
        box(X, Z + j * 0.032, 0.036, 0.004, 0.52, 0.012, steel, 0.001)
        cyl(X + 0.018, Z + 0.018, 0.013, 0.012, 0, iron)
      }
    for (const y of [0.088, 0.507]) {
      for (const X of [front + 0.011, front + 0.425])
        box(X, edge + 0.014, 0.014, 0.422, 0.024, y, steel, 0.001)
      for (const Z of [edge + 0.011, edge + 0.425])
        box(front + 0.026, Z, 0.398, 0.014, 0.024, y, steel, 0.001)
    }
    const grille = new T.Mesh(new T.PlaneGeometry(0.401, 0.401), meshSteel)
    grille.position.set(front + 0.225, 0.109, center)
    grille.rotation.x = -pi / 2
    grille.receiveShadow = true
    decor.add(grille)
    const z = center + side * 0.025
    box(6.4375, z - 0.125, 0.335, 0.25, 0.4, 0.55, ink, 0.009)
    function disk(x, r, m) {
      let o = cyl(x, z, r, 0.008, 0.681, m)
      o.rotation.z = pi / 2
    }
    disk(6.434, 0.107, iron)
    disk(6.429, 0.094, cone)
    disk(6.424, 0.047, iron)
    box(6.429, z - 0.096, 0.012, 0.192, 0.098, 0.81, iron, 0.006)
    for (let i = 0; i < 13; i++)
      box(6.421, z - 0.031 + i * 0.005, 0.009, 0.002, 0.037, 0.844, gold)
    sound.push(decor.children.slice(soundStart))
  }
  return {
    collection,
    lift,
    layout,
    sound,
    soundBounds: items.slice(soundItem),
  }
}
