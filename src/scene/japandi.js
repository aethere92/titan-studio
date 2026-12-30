import * as T from 'three'

// x = distance along the short wall, z = door to window, y = elevation.
export function japandiCabinets({ box, cyl, blond, stone, glow, cream, dark }) {
  const group = new T.Group()
  const wood = new T.MeshStandardMaterial({ map: blond, roughness: 0.65 })
  wood.color.setRGB(1.63, 1.42, 1.17)
  const shade = new T.MeshStandardMaterial({ color: 0x73543c, roughness: 0.95 })
  const stoneware = new T.MeshStandardMaterial({
    color: 0xae9578,
    roughness: 0.75,
  })
  const splash = new T.MeshStandardMaterial({
    map: stone,
    color: 0xe6d4ba,
    roughness: 0.71,
  })
  const panel = (...args) => group.add(box(...args))
  panel(7.082, 4.12, 0.014, 2.5, 0.65, 0.914, splash)
  // One pair of fluted doors, a lit niche, and a flush hood enclosure.
  for (const [z, w] of [
    [4.12, 0.6],
    [4.72, 0.6],
    [5.72, 0.6],
    [6.32, 0.3],
  ]) {
    panel(7.09, z, 0.345, w, 0.8, 1.565, wood)
    panel(
      7.435,
      z + 0.003,
      0.019,
      w - 0.006,
      0.794,
      1.568,
      z < 5.32 ? shade : cream,
      0.002,
    )
    if (z >= 5.32) continue
    for (const dz of [0, w - 0.032])
      panel(7.454, z + dz + 0.003, 0.014, 0.026, 0.794, 1.568, wood, 0.002)
    for (const y of [1.568, 2.336])
      panel(7.454, z + 0.029, 0.014, w - 0.058, 0.026, y, wood, 0.002)
  }
  const ribs = new T.InstancedMesh(
    new T.BoxGeometry(0.019, 0.742, 0.018),
    wood,
    30,
  )
  for (let i = 0; i < 30; i++)
    ribs.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        7.464,
        1.965,
        4.167 + (i % 15) * 0.036 + Math.floor(i / 15) * 0.6,
      ),
    )
  ribs.castShadow = ribs.receiveShadow = true
  group.add(ribs)
  panel(7.09, 5.32, 0.021, 0.4, 0.8, 1.565, wood)
  for (const y of [1.565, 1.946, 2.338]) {
    panel(7.11, 5.32, 0.34, 0.4, 0.027, y, wood, 0.002)
    if (y > 1.6) panel(7.39, 5.325, 0.012, 0.39, 0.005, y - 0.005, glow)
  }
  panel(7.355, 4.124, 0.016, 2.49, 0.008, 1.554, glow)
  function turned(z, y, material, points) {
    const piece = new T.Mesh(
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        40,
      ),
      material,
    )
    piece.position.set(7.288, y, z)
    piece.castShadow = piece.receiveShadow = true
    group.add(piece)
  }
  const bowl = [
    [0, 0],
    [0.042, 0],
    [0.046, 0.009],
    [0.074, 0.039],
    [0.079, 0.062],
    [0.075, 0.064],
    [0.069, 0.044],
    [0.04, 0.012],
    [0, 0.01],
  ]
  for (let i = 0; i < 3; i++) turned(5.43, 1.592 + i * 0.025, cream, bowl)
  turned(5.61, 1.592, stoneware, [
    [0, 0],
    [0.052, 0],
    [0.065, 0.047],
    [0.062, 0.121],
    [0.037, 0.156],
    [0.028, 0.168],
    [0.028, 0.209],
    [0.022, 0.209],
    [0.022, 0.166],
  ])
  turned(5.445, 1.973, dark, bowl)
  for (let i = 0; i < 2; i++) turned(5.61, 1.973 + i * 0.023, cream, bowl)
  // Warm indirect light gradient without extra real-time shadow maps.
  const fade = new T.PlaneGeometry(1, 1, 1, 1)
  fade.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      [1, 0.57, 0.21, 1, 0.57, 0.21, 0, 0, 0, 0, 0, 0],
      3,
    ),
  )
  const wash = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.32,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const [x, z, y, w, h] of [
    [7.097, 5.37, 1.55, 2.49, 0.5],
    [7.112, 5.52, 1.945, 0.397, 0.32],
    [7.112, 5.52, 2.337, 0.397, 0.32],
  ]) {
    const light = new T.Mesh(fade, wash)
    light.position.set(x, y - h / 2, z)
    light.rotation.y = Math.PI / 2
    light.scale.set(w, h, 1)
    group.add(light)
  }
  return group
}

export function paperLamp(high, cyl, dark) {
  const group = new T.Group()
  high.add(group)
  group.add(
    cyl(8.18, 5.96, 0.004, 0.37, 2.23, dark),
    cyl(8.18, 5.96, 0.06, 0.02, 2.58, dark),
  )
  const paper = new T.MeshStandardMaterial({
    color: 0xffe6bf,
    emissive: 0xffbc69,
    emissiveIntensity: 0.75,
    roughness: 0.96,
  })
  const round = new T.Mesh(new T.SphereGeometry(0.206, 48, 32), paper)
  round.scale.y = 0.74
  round.position.set(8.18, 2.2, 5.96)
  group.add(round)
  const band = new T.MeshStandardMaterial({ color: 0xb48253 })
  for (let i = -6; i <= 6; i++) {
    const hoop = new T.Mesh(
      new T.TorusGeometry(0.206 * Math.sqrt(1 - (i / 7) ** 2), 0.0013, 5, 48),
      band,
    )
    hoop.rotation.x = Math.PI / 2
    hoop.position.set(8.18, 2.2 + (0.206 * 0.74 * i) / 7, 5.96)
    group.add(hoop)
  }
  group.visible = false
  return group
}
