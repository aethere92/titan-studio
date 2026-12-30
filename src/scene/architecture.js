import * as T from 'three'
export function architecture(scene, refresh) {
  const pi = Math.PI
  const cube = new T.BoxGeometry(),
    mat = (c) =>
      new T.MeshStandardMaterial(typeof c === 'object' ? c : { color: c }),
    white = mat(0xfffaf0),
    trim = mat(0xece5d8),
    cap = mat(0x596562),
    metal = mat(0x394845)
  function block(x, z, w, d, h, y, m, parent = scene, shadow = true) {
    let o = new T.Mesh(cube, m)
    o.scale.set(w, h, d)
    o.position.set(x + w / 2, y + h / 2, z + d / 2)
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  let seed = 112
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  function tex(tile) {
    let c = document.createElement('canvas')
    c.width = c.height = 1024
    let g = c.getContext('2d')
    g.fillStyle = tile ? '#b4aa9d' : '#996f48'
    g.fillRect(0, 0, 1024, 1024)
    let w = tile ? 256 : 64,
      h = tile ? 256 : 512
    for (let x = 0; x < 1024; x += w)
      for (let y = tile ? 0 : -Math.floor(rand() * h); y < 1024; y += h) {
        let l = rand() * 8
        g.fillStyle = tile
          ? 'hsl(35 16% ' + (76 + l) + '%)'
          : 'hsl(' + (30 + rand() * 5) + ' 43% ' + (65 + l) + '%)'
        g.fillRect(x + 1, y + 1, w - 2, h - 2)
        if (!tile)
          for (let j = 0; j < 90; j++) {
            let a = x + rand() * w,
              b = y + rand() * h
            g.strokeStyle = rand() < 0.5 ? '#5c321216' : '#fff8df28'
            g.lineWidth = rand() * 2
            g.beginPath()
            g.moveTo(a, b)
            g.quadraticCurveTo(
              a + rand() * 6 - 3,
              b + 50,
              a,
              Math.min(y + h, b + rand() * 360),
            )
            g.stroke()
          }
      }
    let p = g.getImageData(0, 0, 1024, 1024)
    for (let i = 0; i < p.data.length; i += 4) {
      let n = rand() * 11 - 5
      for (let j = 0; j < 3; j++) p.data[i + j] += n
    }
    g.putImageData(p, 0, 0)
    let t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    return t
  }

  const oak = tex(false),
    stone = tex(true)
  new T.TextureLoader().load('WOOD_IMAGE', (texture) => {
    oak.image = texture.image
    scene.traverse((o) => {
      if (o.material?.map?.source === oak.source)
        o.material.map.needsUpdate = true
    })
    refresh()
  })

  function floor(x, z, w, d, t, col = 0xffffff) {
    let map = t.clone()
    map.repeat.set(w / 2.56, d / 2.56)
    map.offset.set(x / 2.56, -(z + d) / 2.56)
    map.needsUpdate = true
    let o = new T.Mesh(new T.PlaneGeometry(w, d), mat({ map, color: col }))
    o.userData.floorArea = { x, z, w, d }
    o.rotation.x = -pi / 2
    o.position.set(x + w / 2, 0.001, z + d / 2)
    o.receiveShadow = true
    scene.add(o)
  }
  block(-0.18, -0.18, 9.64, 7.26, 0.19, -0.19, mat(0xc0ad96))
  floor(2.26, 0, 1.21, 1.835, oak)
  floor(2.26, 1.835, 1.21, 3.765, oak)
  floor(3.47, 0, 3.61, 5.6, oak)
  floor(0, 1.835, 2.26, 3.765, oak)
  floor(7.08, 0, 2.2, 3.675, stone)
  floor(7.08, 3.675, 2.2, 2.975, stone)
  floor(0, 0, 2.26, 1.835, stone, 0xe3e9e3)
  floor(0, 5.6, 6.94, 1.3, stone, 0xded7cb)
  const H = 2.6,
    walls = [],
    tall = [],
    frames = [],
    glass = mat({
      color: 0xb4dcdf,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    }),
    ao = []
  let c = document.createElement('canvas')
  c.width = 2
  c.height = 128
  let g = c.getContext('2d'),
    grad = g.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, '#35271600')
  grad.addColorStop(0.7, '#35271618')
  grad.addColorStop(1, '#35271660')
  g.fillStyle = grad
  g.fillRect(0, 0, 2, 128)
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
  })
  function edge(x, z, len, angle) {
    let m = new T.Mesh(new T.PlaneGeometry(len, 0.28), shade)
    m.rotation.order = 'YXZ'
    m.rotation.set(-pi / 2, angle, 0)
    m.position.set(x, 0.006, z)
    scene.add(m)
    ao.push(m)
  }
  function wall(x, z, w, d, side = '', height = H) {
    // Each side of a shared wall gets its own material per room.
    const cuts = w > d ? [2.295, 3.47, 7.01] : [1.87, 3.675, 5.48]
    const start = w > d ? x : z
    const cut = cuts.find(
      (k) => k > start + 0.15 && k < start + Math.max(w, d) - 0.15,
    )
    if (cut) {
      if (w > d) {
        wall(x, z, cut - x, d, side, height)
        wall(cut, z, x + w - cut, d, side, height)
      } else {
        wall(x, z, w, cut - z, side, height)
        wall(x, cut, w, z + d - cut, side, height)
      }
      return
    }
    let o = block(x, z, w, d, height, 0, [
      white,
      white,
      cap,
      white,
      white,
      white,
    ])
    walls.push({ x, z, w, d, o, side, height })
    if (w > d) {
      if (side != 'N') edge(x + w / 2, z - 0.14, w, 0)
      if (side != 'S') edge(x + w / 2, z + d + 0.14, w, pi)
    } else {
      if (side != 'W') edge(x - 0.14, z + d / 2, d, pi / 2)
      if (side != 'E') edge(x + w + 0.14, z + d / 2, d, -pi / 2)
    }
    block(
      x - 0.012,
      z - 0.012,
      w + 0.024,
      d + 0.024,
      0.082,
      0,
      trim,
      scene,
      false,
    )
  }
  function door(x, z, w, d) {
    tall.push(block(x, z, w, d, 0.5, 2.1, white))
    let v = d > w
    for (let a of [0, 1])
      block(
        x + (v ? 0 : a * w) - 0.022,
        z + (v ? a * d : 0) - 0.022,
        v ? w + 0.044 : 0.044,
        v ? 0.044 : d + 0.044,
        2.1,
        0,
        trim,
        scene,
        false,
      ).userData.jamb = true
  }
  wall(-0.18, -0.18, 7.61, 0.18, 'N')
  wall(8.33, -0.18, 1.13, 0.18, 'N')
  door(7.43, -0.18, 0.9, 0.18)
  block(7.43, -0.1, 0.9, 0.06, 2.1, 0, mat(0x9c7658)).userData.opening = true
  block(7.51, -0.03, 0.15, 0.045, 0.04, 1, metal).userData.opening = true
  wall(-0.18, 0, 0.18, 5.6, 'W')
  wall(9.28, 0, 0.18, 6.9, 'E')
  wall(3.4, 0, 0.14, 0.82)
  door(3.4, 0.82, 0.14, 0.9)
  wall(3.4, 1.72, 0.14, 3.88)
  wall(0, 1.835, 2.5, 0.07)
  door(2.5, 1.835, 0.9, 0.07)
  wall(2.26, 0, 0.07, 0.29)
  door(2.26, 0.29, 0.07, 0.7)
  wall(2.26, 0.99, 0.07, 0.845)
  wall(6.94, 0, 0.14, 2.1)
  door(6.94, 2.1, 0.14, 0.9)
  wall(6.94, 3, 0.14, 2.6)
  wall(8.56, 0, 0.07, 1.08)
  door(8.56, 1.08, 0.07, 0.7)
  wall(8.56, 1.78, 0.72, 0.07)
  door(8.56, 1.85, 0.07, 0.7)
  wall(8.56, 2.55, 0.07, 1.09)
  wall(7.08, 3.64, 0.55, 0.07)
  door(7.63, 3.64, 0.8, 0.07)
  wall(8.43, 3.64, 0.85, 0.07)
  wall(0, 5.35, 0.89, 0.25, 'S')
  wall(2.49, 5.35, 0.91, 0.25, 'S')
  wall(3.54, 5.35, 0.42, 0.25, 'S')
  wall(6.36, 5.35, 0.58, 0.25, 'S')
  wall(6.94, 5.6, 0.14, 1.3)
  wall(7.08, 6.65, 0.72, 0.25, 'S')
  wall(9, 6.65, 0.28, 0.25, 'S')
  function windowBay(x, z, w, bal = false) {
    let y = bal ? 0 : 0.8
    if (!bal) wall(x, z, w, 0.25, 'S', 0.8)
    const f = new T.Group()
    scene.add(f)
    frames.push(f)
    for (let a of bal ? [0, w] : [0, w / 2, w])
      block(x + a - 0.025, z + 0.09, 0.05, 0.07, 2.1 - y, y, trim, f, false)
    for (let a of [y, 2.06])
      block(x, z + 0.09, w, 0.07, 0.045, a, trim, f, false)
    if (!bal) block(x, z + 0.12, w, 0.01, 2.1 - y, y, glass, f, false)
    if (!bal)
      block(x, z - 0.045, w, 0.32, 0.04, 0.8, white).userData.opening = true
    tall.push(block(x, z, w, 0.25, 0.5, 2.1, white))
  }
  windowBay(0.89, 5.35, 1.6)
  const start = scene.children.length
  windowBay(5.56, 5.35, 0.8, true)
  const balconyDoor = scene.children.slice(start),
    pivot = scene.children.length
  windowBay(3.96, 5.35, 1.6)
  const bay = scene.children.slice(pivot),
    sill = walls.at(-1)

  windowBay(7.8, 6.65, 1.2)
  function rail(x, z, w, d) {
    for (let h of [0.08, 1.03]) block(x, z, w, d, 0.045, h, metal)
    let count = Math.ceil(Math.max(w, d) / 0.13)
    for (let i = 0; i <= count; i++)
      block(
        x + ((w - 0.02) * i) / count,
        z + ((d - 0.02) * i) / count,
        0.021,
        0.95e-1 / 4,
        1,
        0.05,
        metal,
      )
  }
  rail(-0.03, 6.87, 7, 0.045)
  rail(-0.03, 5.6, 0.045, 1.3)
  wall(3.32, 6.55, 0.3, 0.35, '', 1.08)
  const ceiling = block(-0.18, -0.18, 9.64, 5.78, 0.1, H, white, scene, false),
    extra = block(6.94, 5.6, 2.52, 1.3, 0.1, H, white, scene, false)
  const ground = new T.Mesh(
    new T.PlaneGeometry(90, 90),
    new T.ShadowMaterial({ opacity: 0.16 }),
  )
  ground.rotation.x = -pi / 2
  ground.position.y = -0.21
  ground.receiveShadow = true
  scene.add(ground)
  const fill = new T.PointLight(0xfff6e8, 0.64, 5)
  scene.add(fill)
  const vista = new T.TextureLoader().load('VISTA_JPEG', () => {
    refresh()
  })
  vista.colorSpace = T.SRGBColorSpace
  vista.mapping = T.EquirectangularReflectionMapping
  scene.environment = vista
  scene.environmentIntensity = 0.22
  const sky = new T.Mesh(
    new T.SphereGeometry(32, 32, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 v;void main(){gl_FragColor=vec4(mix(vec3(.67,.74,.66),mix(vec3(1.,.96,.86),vec3(.5,.75,.93),smoothstep(.0,.45,normalize(v).y)),smoothstep(-.14,.015,normalize(v).y)),1.);}',
    }),
  )
  scene.add(sky)
  sky.material = new T.MeshBasicMaterial({
    map: vista,
    side: T.BackSide,
    color: new T.Color(1.35, 1.3, 1.2),
  })

  return {
    block,
    mat,
    metal,
    white,
    trim,
    H,
    walls,
    tall,
    frames,
    balconyDoor,
    bay,
    sill,
    ceiling,
    extra,
    ground,
    fill,
    sky,
  }
}
