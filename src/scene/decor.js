import { studio } from './studio.js'
import { bath } from './bath.js'
import { setupBedroom } from './bedroom.js'
import { buildKitchen } from './kitchen.js'
import { arrange } from './furniture.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export function setupDecor({ scene, refresh, block, mat, metal, white, trim }) {
  const decor = new T.Group(),
    items = []
  scene.add(decor)

  const timber = new T.TextureLoader().load('TIMBER_IMAGE', refresh)
  timber.colorSpace = T.SRGBColorSpace
  const honey = mat({ map: timber }),
    dark = mat(0x48362c),
    sage = mat(0x63877a),
    linen = mat(0xf8f2e7),
    clay = mat(0xc9744a),
    sand = mat(0xdac6a0),
    leaf = mat(0x477854),
    cream = mat(0xe4ddca)
  function box(x, z, w, d, h, y, m, rad = 0) {
    if (!rad) return block(x, z, w, d, h, y, m, decor)
    let mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), m)
    mesh.position.set(x + w / 2, y + h / 2, z + d / 2)
    mesh.castShadow = mesh.receiveShadow = true
    decor.add(mesh)
    return mesh
  }
  function cyl(x, z, r, h, y, m) {
    let mesh = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), m)
    mesh.position.set(x, y + h / 2, z)
    mesh.castShadow = mesh.receiveShadow = true
    decor.add(mesh)
    return mesh
  }
  const high = new T.Group()
  decor.add(high)
  const movable = []
  function register(id, name, nodes, rects, soft = false) {
    movable.push({ id, name, nodes, rects, soft })
  }
  function mark(id, name) {
    const index = items.length,
      d = decor.children.length,
      h = high.children.length
    return () =>
      register(
        id,
        name,
        [...decor.children.slice(d), ...high.children.slice(h)],
        items.slice(index),
      )
  }
  function footprint(x, z, w, d) {
    items.push({ x, z, w, d })
  }

  const { place, ready } = arrange(decor, refresh),
    q = Math.PI / 2
  function plant(x, z, y, r) {
    place('70600862', x, y, z, 3 * x, Math.min(0.94, r * 3.1))
  }
  function table(x, z, w, d, h, m) {
    footprint(x, z, w, d)
    box(x, z, w, d, 0.039, h - 0.039, m, 0.009)
    for (let a of [x + 0.025, x + w - 0.075])
      for (let b of [z + 0.025, z + d - 0.075])
        box(a, b, 0.05, 0.05, h - 0.039, 0, m, 0.009)
  }
  function chair(x, z) {
    footprint(x, z, 0.43, 0.42)
    place('00457235', x + 0.215, 0, z + 0.21, Math.PI)
  }
  const ink = mat(0x242522),
    ash = mat(0xc69e70),
    paper = mat(0xffefd6),
    olive = mat(0x777e61)
  // Each arrangement moves visual parts and the corresponding floor obstacles together.
  function cluster(children, bounds, parent = decor) {
    const root = new T.Group()
    for (let obj of children) root.add(obj)
    parent.add(root)
    const base = bounds.map((b) => ({ ...b }))
    const change = (angle = 0, fromX = 0, fromZ = 0, toX = 0, toZ = 0) => {
      const c = Math.round(Math.cos(angle)),
        s = Math.round(Math.sin(angle))
      const tx = toX - c * fromX - s * fromZ,
        tz = toZ + s * fromX - c * fromZ
      root.rotation.set(0, angle, 0)
      root.position.set(tx, 0, tz)
      base.forEach(({ x, z, w, d }, i) => {
        let a = c * w + s * d,
          b = -s * w + c * d
        Object.assign(bounds[i], {
          x: c * x + s * z + tx + Math.min(0, a),
          z: -s * x + c * z + tz + Math.min(0, b),
          w: Math.abs(a),
          d: Math.abs(b),
        })
      })
    }
    change.root = root
    return change
  }
  const sofaStart = items.length
  const sofa = place('29517045', 4.345, 0.003, 3.56, q)
  sofa.position.z = 7.12
  sofa.scale.z = -1
  footprint(3.59, 2.41, 0.88, 2.3)
  footprint(4.47, 2.41, 0.63, 0.82)
  const tvStart = decor.children.length
  place('90339290', 6.56, 0, 4.15, -q)
  footprint(6.38, 3.4, 0.36, 1.5)
  const tv = mat({ color: 0x192323, roughness: 0.22, metalness: 0.65 })
  box(6.81, 3.285, 0.065, 1.73, 0.985, 0.67, ink, 0.013)
  box(6.806, 3.298, 0.008, 1.70461, 0.95884, 0.683, tv, 0.003)
  box(6.427, 3.7, 0.095, 0.9, 0.061, 0.54, ink, 0.011)
  const media = decor.children.slice(tvStart)
  const veneer = new T.TextureLoader().load('BED_OAK', refresh)
  veneer.colorSpace = T.SRGBColorSpace
  veneer.anisotropy = 8
  const { collection, lift, layout, sound, soundBounds } = studio({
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
  })
  const rugStart = decor.children.length
  box(4.11, 2.61, 1.96, 2.23, 0.013, 0.003, mat(0xdacdb6), 0.006)
  const weave = new T.InstancedMesh(
    new T.BoxGeometry(0.005, 0.001, 2.2),
    cream,
    90,
  )
  for (let i = 0; i < 90; i++)
    weave.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(4.1225 + i * 0.0215, 0.0165, 3.72),
    )
  weave.receiveShadow = true
  decor.add(weave)
  const moveRug = cluster(decor.children.slice(rugStart), []),
    tableStart = decor.children.length
  cyl(5.09, 3.97, 0.335, 0.043, 0.346, ash)
  cyl(5.09, 3.97, 0.168, 0.327, 0.019, honey)
  footprint(4.755, 3.635, 0.67, 0.67)
  place('90590490', 5.17, 0.392, 4.04, 0, 0.64)
  box(4.9, 3.84, 0.184, 0.128, 0.018, 0.39, linen).rotation.y = 0.3
  const tableRect = items.at(-1),
    moveTable = cluster(decor.children.slice(tableStart), [tableRect])
  box(4.84, 5.115, 0.88, 0.211, 0.285, 2.19, white, 0.043)
  box(4.888, 5.107, 0.78, 0.022, 0.046, 2.226, metal, 0.008)
  for (let i = 0; i < 3; i++)
    box(4.9, 5.101, 0.75, 0.014, 0.006, 2.229 + i * 0.014, trim)
  function textile(color) {
    let data = new Uint8Array(256 * 256 * 4)
    for (let i = 0; i < data.length; i += 4) {
      let a = 170 + Math.random() * 65 + (i % 8 ? 18 : 0)
      data.set([a, a, a, 255], i)
    }
    let map = new T.DataTexture(data, 256, 256)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(6, 5)
    map.generateMipmaps = true
    map.minFilter = T.LinearMipMapLinearFilter
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return mat({
      color,
      map,
      bumpMap: map,
      bumpScale: 0.00015,
      roughness: 1,
      side: T.DoubleSide,
    })
  }
  const cotton = textile(0xffefd7),
    velvet = textile(0x729283)
  function pillow(x, y, z, w, h, d, m, rot) {
    let geo = new T.SphereGeometry(1, 72, 48),
      p = geo.attributes.position
    const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.39)
    for (let i = 0; i < p.count; i++) {
      let a = f(p.getX(i)),
        b = f(p.getY(i)),
        c = f(p.getZ(i))
      p.setXYZ(
        i,
        (a * w) / 2,
        (b * h) / 2 + 0.011 * Math.sin(16 * a + 3 * c) * Math.cos(c * 4),
        (c * d) / 2 + 0.008 * Math.sin(11 * a + 4 * b),
      )
    }
    geo.computeVertexNormals()
    let o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.rotation.x = rot
    o.castShadow = o.receiveShadow = true
    decor.add(o)
    return o
  }
  const cushions = decor.children.length
  for (let z of [2.91, 4.26])
    pillow(
      4.04,
      0.688,
      z,
      0.43,
      0.42,
      0.17,
      z < 4 ? velvet : cotton,
      -0.24,
    ).rotation.y = q
  const moveSofa = cluster(
    [sofa, ...decor.children.slice(cushions)],
    items.slice(sofaStart, sofaStart + 2),
  )
  const moveTV = cluster(media, [items[sofaStart + 2]])
  const moveSound = sound.map((objects, i) =>
    cluster(objects, [soundBounds[i]]),
  )
  moveSound.forEach((g, i) =>
    register(
      'sound' + i,
      'LET41X + T8V ' + (i + 1),
      [g.root],
      [soundBounds[i]],
    ),
  )
  register(
    'sofa',
    'Colțar',
    [moveSofa.root],
    items.slice(sofaStart, sofaStart + 2),
  )
  register('coffee', 'Măsuță', [moveTable.root], [tableRect])
  const rugRect = {}
  register('rug', 'Covor', [moveRug.root], [rugRect], true)

  // bathroom and balcony
  const potMark = mark('plant', 'Plantă balcon')
  for (let x of [0.36]) {
    plant(x, 6.22, 0, 0.18)
    footprint(x - 0.18, 6.04, 0.36, 0.36)
  }

  potMark()
  const balconySet = [
    place('90095428', 1.24, 0.005, 6.32, q),
    place('90095428', 2.73, 0.005, 6.32, -q),
    place('00469021', 1.99, 0.005, 6.32),
  ]
  footprint(1.03, 6.1, 0.39, 0.45)
  footprint(2.54, 6.1, 0.39, 0.45)
  footprint(1.49, 6.05, 1, 0.54)
  balconySet.forEach((o, i) =>
    register(
      'terrace' + i,
      ['Scaun balcon 1', 'Scaun balcon 2', 'Masă balcon'][i],
      [o],
      [items.at(i - 3)],
    ),
  )
  function detail(o) {
    high.add(o)
    return o
  }
  const glow = mat({
    color: 0xffe6bd,
    emissive: 0xffce88,
    emissiveIntensity: 1.55,
  })
  function print(x, z, a, w, h, y, i) {
    let group = new T.Group()
    group.position.set(x, y, z)
    group.rotation.set(0, a, 0)
    high.add(group)
    let c = document.createElement('canvas')
    c.width = 512
    c.height = 640
    let g = c.getContext('2d')
    g.fillStyle = '#efe4ce'
    g.fillRect(0, 0, 512, 640)
    g.fillStyle = ['#a95732', '#bf8d50', '#38534d'][i % 3]
    g.beginPath()
    g.arc(i % 2 ? 175 : 322, 213, 116, 0, 7)
    g.fill()
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ['#ceaa74', '#91755c', '#30433e'][j]
      g.beginPath()
      g.moveTo(0, 640)
      for (let k = 0; k <= 512; k++)
        g.lineTo(k, 340 + j * 76 + 55 * Math.sin(k * 0.009 + i + j))
      g.lineTo(512, 640)
      g.fill()
    }
    let tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    group.add(box(-w / 2, -h / 2, w, 0.035, h, 0, dark))
    group.children[0].position.set(0, 0, 0)
    let sheet = new T.Mesh(new T.PlaneGeometry(w - 0.028, h - 0.028), linen)
    sheet.position.z = 0.019
    group.add(sheet)
    let art = new T.Mesh(
      new T.PlaneGeometry(w - 0.105, h - 0.105),
      mat({ map: tex }),
    )
    art.position.z = 0.022
    group.add(art)
  }
  const artStart = high.children.length
  for (let i = 0; i < 3; i++)
    print(3.564, 4.38 - i * 0.66, q, 0.56, 0.77, 1.56, i)
  const pictures = high.children.slice(artStart)

  for (let [x, z, width] of [
    [0.89, 5.19, 1.6],
    [3.96, 5.19, 2.4],
  ]) {
    detail(box(x - 0.25, z, width + 0.5, 0.03, 0.032, 2.46, metal))
    if (x > 3) {
      detail(box(6.51, z, 0.026, 0.145, 0.032, 2.46, metal))
      detail(box(6.51, 5.305, 0.37, 0.03, 0.032, 2.46, metal))
    }
    for (let i of [0, 1]) {
      let geometry = new T.PlaneGeometry(1, 1, 120, 28),
        p = geometry.attributes.position
      for (let k = 0; k < p.count; k++) {
        let a = p.getX(k),
          b = p.getY(k),
          t = a * 29 + 0.44 * Math.sin(4 * b)
        const behindSpeaker = x > 3 && i === 1
        p.setXYZ(
          k,
          behindSpeaker
            ? 6.88 + a * 0.09
            : x + width * i + (i ? 1 : -1) * 0.025 + a * (0.44 - b * 0.12),
          1.25 + 2.42 * b,
          behindSpeaker
            ? 5.267 + 0.038 * Math.cos(t)
            : z + 0.061 * Math.cos(t) + 0.018 * Math.sin(2 * t),
        )
      }
      geometry.computeVertexNormals()
      let curtain = new T.Mesh(geometry, cotton)
      curtain.castShadow = curtain.receiveShadow = true
      high.add(curtain)
    }
  }
  for (let [x, z] of [
    [5.24, 2.96],
    [8.46, 5.3],
  ]) {
    detail(cyl(x, z, 0.075, 0.045, 2.55, metal))
    detail(cyl(x, z, 0.005, 0.35, 2.21, metal))
    let lamp = new T.Mesh(
      new T.CylinderGeometry(0.13, 0.236, 0.19, 48, 1, true),
      mat({ side: T.DoubleSide, color: 0x43504c }),
    )
    lamp.position.set(x, 2.19, z)
    high.add(lamp)
    detail(cyl(x, z, 0.215, 0.014, 2.09, glow))
  }
  for (let [x, z] of [
    [4.13, 3.48],
    [7.65, 5.13],
    [7.86, 1.61],
    [1.24, 0.82],
  ]) {
    let light = new T.PointLight(0xffcd93, 1.85, 2.85, 2)
    light.position.set(x, 2.3, z)
    high.add(light)
    detail(cyl(x, z, 0.065, 0.016, 2.58, glow))
  }
  const slatStart = high.children.length
  for (let i = 0; i < 36; i++)
    detail(box(6.896, 3.18 + i * 0.052, 0.038, 0.041, 2.59, 0.005, ash, 0.004))

  const chrome = mat({ color: 0xbfc6bf, roughness: 0.18, metalness: 0.89 })
  const slats = cluster(high.children.slice(slatStart), [], high)
  register(
    'media',
    'TV + FJÄLLBO',
    [moveTV.root, slats.root],
    [items[sofaStart + 2]],
  )
  bath({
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
  })
  const benchEnd = mark('bench', 'Bancă hol')
  box(7.14, 0.29, 0.315, 1.04, 0.37, 0, ash, 0.02)
  box(7.135, 0.28, 0.33, 1.06, 0.064, 0.37, cotton, 0.022)
  footprint(7.14, 0.29, 0.315, 1.04)
  detail(box(7.094, 0.25, 0.016, 1.1, 1.65, 0.45, honey))
  for (let i = 0; i < 21; i++)
    detail(box(7.11, 0.26 + i * 0.052, 0.023, 0.033, 1.65, 0.45, ash))
  for (let z of [0.48, 0.87, 1.26])
    detail(box(7.13, z, 0.075, 0.025, 0.04, 1.7, metal))
  benchEnd()
  box(7.61, 0.39, 0.78, 2.72, 0.013, 0.004, velvet)
  for (let z of [0.44, 0.48, 3, 3.04])
    box(7.61, z, 0.78, 0.015, 0.003, 0.018, cream)
  function livingLayout(id, three) {
    const sets = layout(id, three)
    const cinema = id === 3,
      island = id === 4
    const a = cinema
      ? [q, 4.345, 3.56, 4.77, 2.545]
      : island
        ? [Math.PI, 4.345, 3.56, 5.235, 3.49]
        : []
    const b = cinema
      ? [q, 6.94, 4.15, 4.85, 0]
      : island
        ? [Math.PI, 6.94, 4.15, 3.54, 3.55]
        : [0, 0, 0, 0, -0.02]
    moveSofa(...a)
    moveTV(...b)
    slats(...b)
    moveSound.forEach((g) => g(...b))
    Object.assign(
      rugRect,
      cinema
        ? { x: 3.655, z: 1.16, w: 2.23, d: 1.96 }
        : island
          ? { x: 3.9, z: 2.375, w: 1.96, d: 2.23 }
          : { x: 4.11, z: 2.61, w: 1.96, d: 2.23 },
    )
    moveRug(
      ...(cinema
        ? [q, 5.09, 3.725, 4.77, 2.14]
        : island
          ? [Math.PI, 5.09, 3.725, 4.88, 3.49]
          : []),
    )
    const tx = cinema ? 5.15 : island ? 4.575 : 5.09,
      tz = cinema ? 1.44 : island ? 3.11 : 3.97
    moveTable(0, 5.09, 3.97, tx, tz)
    for (let obj of pictures) obj.visible = !island && !cinema
    return {
      ...sets,
      sofaRects: items.slice(sofaStart, sofaStart + 2),
      consoleRect: items[sofaStart + 2],
      soundBounds,
      tx,
      tz,
    }
  }
  const bedroom = setupBedroom({
    mark,
    timber: veneer,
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
  })
  // Keep hall furniture visible through the kitchen doorway.
  const remote = []
  for (const parent of [decor, high]) {
    const group = new T.Group()
    for (const o of parent.children.slice()) {
      if (o === high) continue
      if (o.position.x >= 7 && o.position.z < 3.65) continue
      group.add(o)
    }
    parent.add(group)
    remote.push(group)
  }
  const kitchen = buildKitchen({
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
  })
  decor.visible = false
  return {
    movable,
    collection,
    items,
    decor,
    high,
    livingLayout,
    lift,
    remote,
    bedroom,
    kitchen,
    ready: ready(),
  }
}
