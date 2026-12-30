import * as T from 'three'
export function collectors({ decor, box, mat, veneer, ink, refresh }) {
  const names = [
    'World of Warcraft',
    'The Burning Crusade',
    'Wrath of the Lich King',
    'Cataclysm',
    'Mists of Pandaria',
    'Warlords of Draenor',
    'Legion',
    'Battle for Azeroth',
    '15th Anniversary',
    'Shadowlands',
    'Dragonflight',
    'The War Within · 20th',
    'Midnight',
    'Forever',
  ]
  const colors = [
    0x302725, 0x293628, 0x304960, 0x261d27, 0x592e21, 0x362329, 0x253126,
    0x283241, 0xe7d8bd, 0x513b31, 0x44615d, 0x6a4626, 0x202449, 0x253232,
  ]
  // UV boundaries in a 680 x 300 reference view of the JudgeHype photograph.
  const cuts = [38, 96, 153, 209, 263, 317, 370, 422, 477, 532, 588, 644]
  const atlas = new T.TextureLoader().load('WOW_SPINES', refresh)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 8
  const shelf = box(
    4.44,
    0.002,
    1.6,
    0.32,
    0.035,
    1.895,
    mat({ map: veneer }),
    0.003,
  )
  const trim = box(
    4.455,
    0.29,
    1.57,
    0.009,
    0.005,
    1.889,
    mat({ color: 0xffe6bc, emissive: 0xffbf73, emissiveIntensity: 1.55 }),
  )
  const line = box(4.446, 0.3, 1.588, 0.006, 0.014, 1.93, ink, 0.002)
  const boxes = [],
    widths = names.map((_, i) => (i === 13 ? 0.465 : i === 12 ? 0.08 : 0.074))
  function emblem(i) {
    const wide = i === 13,
      c = document.createElement('canvas')
    c.width = wide ? 720 : 224
    c.height = 720
    const g = c.getContext('2d'),
      w = c.width,
      metal = i === 12 ? '#c9baf9' : '#eec78b'
    g.fillStyle = ['#49240f', '#101732', '#142927'][i - 11]
    g.fillRect(0, 0, w, 720)
    g.strokeStyle = metal
    g.fillStyle = metal
    g.textAlign = 'center'
    for (let n of [6, 12, 22]) g.strokeRect(n, n, w - n * 2, 720 - 2 * n)
    for (let y of [159, 540])
      for (let n of [33, 52, 68]) {
        g.beginPath()
        g.arc(w / 2, y, n, 0, Math.PI * 2)
        g.stroke()
        g.beginPath()
        g.moveTo(w / 2, y - n * 1.6)
        g.lineTo(w / 2 + n, y)
        g.lineTo(w / 2, y + n * 1.6)
        g.lineTo(w / 2 - n, y)
        g.closePath()
        g.stroke()
      }
    g.font = 'bold 17px Georgia'
    g.fillText('WORLD OF', w / 2, 298)
    g.font = 'bold ' + (wide ? 67 : 29) + 'px Georgia'
    g.fillText('WARCRAFT', w / 2, wide ? 360 : 335, w - 38)
    g.font = 'bold ' + (wide ? 33 : 19) + 'px Georgia'
    g.fillText(
      ['THE WAR WITHIN', 'MIDNIGHT', 'FOREVER'][i - 11],
      w / 2,
      wide ? 404 : 373,
      w - 42,
    )
    g.font = '14px Georgia'
    g.fillText('COLLECTOR’S EDITION', w / 2, wide ? 434 : 406, w - 42)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const photo = mat({ map: atlas, roughness: 0.55 })
  names.forEach((name, i) => {
    const w = widths[i],
      h = i === 13 ? 0.386 : i === 12 ? 0.309 : 0.306,
      d = i === 13 ? 0.437 : i === 12 ? 0.279 : 0.272
    const o = new T.Group()
    o.name = name
    decor.add(o)
    const body = box(-w / 2, 0, w, d, h, 0, mat(colors[i]), 0.002)
    o.add(body)
    const geo = new T.PlaneGeometry(w - 0.001, h - 0.002)
    if (i < 11) {
      const j = i < 8 ? i + 1 : i === 8 ? 0 : i,
        uv = geo.attributes.uv
      for (let k = 0; k < 4; k++) {
        let right = uv.getX(k),
          top = uv.getY(k),
          u =
            cuts[j + right] +
            (right ? -2 : 2) +
            (1 - top) * (j === 0 ? 5 : j === 1 ? 3 : j > 8 ? -6 : 0)
        uv.setXY(k, u / 680, 1 - (top ? 30 : 253) / 300)
      }
    }
    const face = new T.Mesh(geo, i < 11 ? photo : mat({ map: emblem(i) }))
    face.position.set(0, h / 2, d + 0.0006)
    face.receiveShadow = true
    o.add(face)
    boxes.push({ o, d, w })
  })
  function arrange(extended) {
    const depth = extended ? 0.47 : 0.32
    shelf.scale.z = depth / 0.32
    shelf.position.z = 0.002 + depth / 2
    trim.position.z = depth - 0.023
    line.position.z = depth - 0.013
    const count = extended ? 14 : 13
    let start =
      5.24 -
      (widths.slice(0, count).reduce((a, b) => a + b, 0) +
        (count - 1) * 0.004) /
        2
    boxes.forEach(({ o, d, w }, i) => {
      o.visible = i < count
      o.position.set(start + w / 2, 1.931, depth - 0.02 - d)
      start += w + 0.004
    })
  }
  arrange(false)
  return { arrange, names }
}
