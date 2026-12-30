import { japandiCabinets, paperLamp } from './japandi.js'
import { coffee } from './coffee.js'
import { finishes } from './finishes.js'
import * as T from 'three'
export function buildKitchen({
  mark,
  decor,
  items,
  box,
  cyl,
  mat,
  plant,
  linen,
  ink,
  metal,
  cream,
  high,
  detail,
  glow,
  ash,
  chrome,
}) {
  const { oak, brass, wall, floor, setFinish, blond, stone } = finishes()
  const skin = box(9.269, 3.722, 0.009, 2.923, 2.59, 0.005, wall)
  skin.userData.cover = 'Bucătărie · Perete est'
  detail(skin)
  box(7.085, 3.715, 2.19, 2.93, 0.003, 0.0015, floor).userData.cover =
    'Bucătărie · Podea'
  const porcelain = mat(0xe9e2d5),
    taupe = mat(0xb9ac94),
    dark = mat({ color: 0x202221, metalness: 0.45, roughness: 0.36 }),
    glass = mat({ color: 0x101517, metalness: 0.5, roughness: 0.14 }),
    black = mat(0x171917)
  function rect(x, z, w, d) {
    let o = { x, z, w, d }
    items.push(o)
    return o
  }
  function move(g, m) {
    g.attach(m)
    return m
  }
  function label(text, x, y, z, angle, w, h) {
    let c = document.createElement('canvas')
    c.width = 512
    c.height = 100
    let ctx = c.getContext('2d')
    ctx.fillStyle = '#fffcf0'
    ctx.font = 'bold 75px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 77)
    let o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(c),
        transparent: true,
      }),
    )
    o.position.set(x, y, z)
    o.rotation.y = angle
    decor.add(o)
    return o
  }
  // Wall on the living-room side. Worktop depth 63.5 cm, 87.5 cm appliance opening.
  // Keep the movable parent separate from the appliance's animated hinges.
  function appliance(id, name) {
    const from = decor.children.length,
      end = mark(id, name)
    return (block) => {
      const parent = new T.Group()
      parent.add(...decor.children.slice(from))
      decor.add(parent)
      const base = { ...block }
      parent.userData.syncDoor = () => {
        parent.updateMatrix()
        const box = new T.Box3(
          new T.Vector3(base.x, 0, base.z),
          new T.Vector3(base.x + base.w, 0, base.z + base.d),
        ).applyMatrix4(parent.matrix)
        Object.assign(block, {
          x: box.min.x,
          z: box.min.z,
          w: box.max.x - box.min.x,
          d: box.max.z - box.min.z,
          hidden: !parent.visible,
        })
      }
      end()
    }
  }
  const pendant = paperLamp(high, cyl, dark)
  const kitchenEnd = appliance('kitchenRun', 'Blat, chiuvetă, MSV și cuptor')
  rect(7.08, 4.12, 0.635, 2.5)
  box(7.084, 4.12, 0.55, 2.5, 0.075, 0.002, dark)
  let counter = (x, z, w, d) => box(x, z, w, d, 0.038, 0.875, oak, 0.004)
  counter(7.08, 4.12, 0.635, 0.04)
  counter(7.08, 4.68, 0.635, 1.94)
  counter(7.08, 4.16, 0.105, 0.52)
  counter(7.602, 4.16, 0.113, 0.52)
  function front(z, d, y, h, m) {
    box(7.674, z + 0.002, 0.02, d - 0.004, h - 0.004, y, m, 0.003)
    box(
      7.695,
      z + d / 2 - 0.078,
      0.021,
      0.156,
      0.009,
      y + h - 0.042,
      brass,
      0.003,
    )
  }
  for (let [z, w] of [
    [4.12, 0.6],
    [5.32, 0.4],
    [5.72, 0.6],
    [6.32, 0.3],
  ]) {
    for (let pos of [z, z + w - 0.018])
      box(7.087, pos, 0.585, 0.018, 0.8, 0.075, linen)
    if (z === 4.12) {
      front(z, w, 0.075, 0.8, porcelain)
    }
    if (w <= 0.4) {
      front(z, w, 0.075, 0.6, porcelain)
      front(z, w, 0.675, 0.2, porcelain)
    }
  }
  // recessed Franke basin and tap
  const rim = (x, z, w, d) => box(x, z, w, d, 0.015, 0.912, black, 0.005)
  rim(7.145, 4.14, 0.075, 0.56)
  rim(7.615, 4.14, 0.03, 0.56)
  for (let z of [4.14, 4.67]) rim(7.21, z, 0.41, 0.03)
  box(7.2, 4.157, 0.425, 0.526, 0.016, 0.716, ink, 0.006)
  for (let x of [7.202, 7.605]) box(x, 4.16, 0.014, 0.52, 0.193, 0.727, black)
  for (let z of [4.157, 4.669]) box(7.21, z, 0.4, 0.014, 0.193, 0.727, black)
  cyl(7.29, 4.42, 0.049, 0.004, 0.733, chrome)
  cyl(7.29, 4.42, 0.036, 0.004, 0.737, dark)
  cyl(7.177, 4.42, 0.027, 0.118, 0.927, black)
  cyl(7.177, 4.42, 0.014, 0.147, 1.04, black)
  let path = new T.CatmullRomCurve3(
    [
      [0, 0],
      [0.016, 0.052],
      [0.092, 0.084],
      [0.168, 0.052],
      [0.19, -0.016],
    ].map(([x, y]) => new T.Vector3(7.177 + x, 1.187 + y, 4.42)),
  )
  let tap = new T.Mesh(new T.TubeGeometry(path, 42, 0.014, 18, false), black)
  decor.add(tap)
  tap.castShadow = true
  box(7.17, 4.435, 0.012, 0.055, 0.014, 1.006, black, 0.005)
  cyl(7.176, 4.485, 0.006, 0.089, 1, black)
  // Bosch 815 x 598 x 550 mm, 1150 mm rear to outer edge with door lowered
  box(7.125, 4.721, 0.55, 0.598, 0.815, 0.06, dark, 0.004)
  const panel = new T.Group()
  panel.position.set(7.675, 0.135, 5.02)
  decor.add(panel)
  move(panel, box(7.675, 4.722, 0.019, 0.596, 0.733, 0.136, porcelain, 0.004))
  move(panel, box(7.696, 4.92, 0.024, 0.2, 0.012, 0.81, brass, 0.004))
  move(panel, box(7.674, 4.722, 0.02, 0.596, 0.058, 0.078, porcelain))
  move(panel, box(7.672, 4.751, 0.003, 0.54, 0.64, 0.18, chrome))
  box(7.674, 4.75, 0.002, 0.54, 0.67, 0.15, black)
  for (let y of [0.23, 0.52, 0.73])
    for (let i = 0; i < 5; i++)
      box(7.677, 4.77, 0.004, 0.5, 0.003, y + 0.012 * i, metal)
  const openExtent = { x: 7.715, z: 4.72, w: 0.694, d: 0.6 }
  // Oven and ceramic induction placeholder
  front(5.72, 0.6, 0.075, 0.2, porcelain)
  box(7.137, 5.723, 0.567, 0.594, 0.595, 0.278, glass, 0.007)
  box(7.703, 5.73, 0.003, 0.58, 0.085, 0.781, dark)
  box(
    7.706,
    5.75,
    0.003,
    0.54,
    0.34,
    0.334,
    mat({ color: 0x262727, metalness: 0.6, roughness: 0.19 }),
    0.001,
  )
  for (let z of [5.812, 6.228]) {
    let knob = cyl(7.722, z, 0.025, 0.031, 0.806, chrome)
    knob.rotation.z = 1.5708
  }
  box(7.742, 5.78, 0.024, 0.48, 0.024, 0.735, chrome, 0.005)
  for (let z of [5.785, 6.24]) box(7.7, z, 0.049, 0.012, 0.018, 0.737, chrome)
  label('12:40', 7.71, 0.82, 6.02, Math.PI / 2, 0.095, 0.023)
  label('beko', 7.711, 0.309, 6.02, Math.PI / 2, 0.086, 0.02)
  box(7.138, 5.725, 0.52, 0.59, 0.008, 0.913, glass, 0.004)
  for (let x of [7.27, 7.5])
    for (let z of [5.88, 6.16]) {
      let ring = new T.Mesh(
        new T.TorusGeometry(x < 7.4 ? 0.091 : 0.081, 0.0012, 6, 64),
        trimMat(),
      )
      ring.rotation.x = Math.PI / 2
      ring.position.set(x, 0.922, z)
      decor.add(ring)
    }
  function trimMat() {
    return mat(0x888a86)
  }
  for (let i = 0; i < 10; i++)
    box(7.624, 5.91 + i * 0.022, 0.006, 0.009, 0.001, 0.922, cream)
  const firstUpper = high.children.length
  // wall cabinets, integrated hood and backsplash
  for (let row = 0; row < 5; row++)
    for (let j = 0; j < 20; j++)
      detail(
        box(
          7.081,
          4.12 + j * 0.125,
          0.012,
          0.123,
          0.126,
          0.914 + row * 0.128,
          porcelain,
          0.002,
        ),
      )
  for (let [z, w] of [
    [4.12, 0.6],
    [4.72, 0.6],
    [5.32, 0.4],
    [5.72, 0.6],
    [6.32, 0.3],
  ]) {
    detail(box(7.09, z, 0.35, w, 0.8, 1.565, linen))
    detail(
      box(7.44, z + 0.002, 0.019, w - 0.004, 0.795, 1.566, porcelain, 0.002),
    )
    detail(box(7.35, z + 0.01, 0.015, w - 0.02, 0.009, 1.552, glow))
  }
  // The hood and appliances stay in place in both arrangements.
  const uppers = new T.Group(),
    original = new T.Group()
  original.add(...high.children.slice(firstUpper))
  const japandi = japandiCabinets({ box, cyl, blond, stone, glow, cream, dark })
  japandi.visible = false
  uppers.add(original, japandi)
  high.add(uppers)
  detail(box(7.1, 5.73, 0.361, 0.58, 0.062, 1.502, dark, 0.006))
  for (let i = 0; i < 13; i++)
    detail(box(7.135 + i * 0.019, 5.778, 0.009, 0.48, 0.003, 1.5, chrome))
  for (let z of [5.8, 6.24]) detail(cyl(7.42, z, 0.026, 0.008, 1.495, glow))
  for (let z of [4.47, 5.93]) {
    let lamp = new T.PointLight(0xffe0b0, 0.37, 1.12)
    lamp.position.set(7.419, 1.47, z)
    high.add(lamp)
  }
  for (let i = 0; i < 3; i++) {
    cyl(7.2, 5.335 + i * 0.123, 0.052, 0.129 + 0.017 * i, 0.913, linen)
    cyl(7.2, 5.335 + i * 0.123, 0.054, 0.014, 1.042 + 0.017 * i, ash)
  }
  plant(7.31, 6.43, 0.913, 0.093)
  // LG freestanding, rear gap 60 mm assumed
  kitchenEnd(openExtent)
  const fridgeEnd = appliance('fridge', 'Frigider LG')
  rect(8.546, 3.81, 0.674, 0.597)
  box(8.608, 3.81, 0.612, 0.597, 1.86, 0.002, dark, 0.014)
  box(8.546, 3.811, 0.063, 0.595, 0.68, 0.028, glass, 0.009)
  const hinge = new T.Group()
  hinge.position.set(8.608, 0, 4.406)
  decor.add(hinge)
  const doorStart = decor.children.length
  box(8.546, 3.811, 0.063, 0.595, 1.129, 0.725, dark, 0.008)
  label('LG', 8.544, 1.756, 4.325, -Math.PI / 2, 0.082, 0.022)
  box(8.545, 4.076, 0.003, 0.056, 0.214, 1.245, glass)
  label('03°', 8.541, 1.414, 4.103, -Math.PI / 2, 0.052, 0.017)
  for (const o of decor.children.slice(doorStart)) move(hinge, o)
  const fridgeBlock = { x: 8.013, z: 4.405, w: 0.595, d: 0.067 }
  const cold = new T.Group()
  decor.add(cold)
  cold.visible = false
  move(cold, box(8.596, 3.835, 0.012, 0.545, 1.075, 0.75, linen))
  for (let i = 0; i < 5; i++) {
    move(cold, box(8.589, 3.85, 0.012, 0.51, 0.008, 0.78 + i * 0.205, metal))
    for (let j = 0; j < 3; j++)
      move(
        cold,
        box(
          8.581,
          3.88 + j * 0.134,
          0.014,
          0.096,
          0.117,
          0.791 + i * 0.205,
          [cream, ash, linen][(i + j) % 3],
          0.005,
        ),
      )
  }

  fridgeEnd(fridgeBlock)
  // Equal base units, one uninterrupted slab.
  const sideEnd = mark('cabinets', 'Corpuri + espressor')
  const reused = rect(8.645, 4.63, 0.635, 1.6)
  function cabinet(z, w, depth) {
    let x = 9.28 - depth,
      group = new T.Group()
    decor.add(group)
    let piece = (...args) => move(group, box(...args))
    piece(x + 0.07, z, depth - 0.08, w, 0.075, 0, taupe)
    piece(x + 0.025, z, depth - 0.03, w, 0.8, 0.075, porcelain)
    for (let i = 0; i < 2; i++) {
      piece(
        x + 0.012,
        z + (i * w) / 2 + 0.002,
        0.019,
        w / 2 - 0.004,
        0.794,
        0.077,
        porcelain,
        0.002,
      )
      let h = z + w / 2 + (i ? 0.029 : -0.029)
      piece(x - 0.014, h, 0.011, 0.01, 0.154, 0.649, brass, 0.003)
      for (let y of [0.655, 0.786])
        piece(x - 0.006, h, 0.02, 0.01, 0.011, y, brass, 0.002)
    }

    return group
  }
  function run(w) {
    const pair = new T.Group()
    decor.add(pair)
    for (const z of [5.43 - w, 5.43]) pair.add(cabinet(z, w, 0.635))
    move(pair, box(8.645, 5.43 - w, 0.635, 2 * w, 0.038, 0.875, oak, 0.004))
    return pair
  }
  const narrow = run(0.6),
    wide = run(0.8)
  narrow.visible = false
  const windowLight = new T.PointLight(0xffe6c6, 1.05, 3, 2)
  windowLight.position.set(8.63, 1.76, 6.43)
  high.add(windowLight)
  coffee(decor, brass)
  sideEnd()
  for (let i = 0; i < 8; i++)
    detail(box(7.765, 6.58, 1.28, 0.032, 0.031, 2.116 - 0.041 * i, ash, 0.003))
  return {
    setFinish,
    style(on) {
      original.visible = !on
      pendant.visible = japandi.visible = on
      porcelain.map = on ? blond : null
      if (on) porcelain.color.setRGB(1.63, 1.42, 1.17)
      else porcelain.color.set(0xe9e2d5)
      porcelain.needsUpdate = true
    },
    fridge(on) {
      hinge.rotation.y = on ? Math.PI / 2 : 0
      cold.visible = on
      const i = items.indexOf(fridgeBlock)
      if (on && i < 0) items.push(fridgeBlock)
      if (!on && i >= 0) items.splice(i, 1)
    },
    changeWidth(cm) {
      wide.visible = cm === 80
      narrow.visible = !wide.visible
      reused.d = (2 * cm) / 100
      reused.z = 5.43 - cm / 100
    },
    open(on) {
      panel.rotation.z = on ? -Math.PI / 2 : 0
      const i = items.indexOf(openExtent)
      if (on && i < 0) items.push(openExtent)
      if (!on && i >= 0) items.splice(i, 1)
    },
  }
}
