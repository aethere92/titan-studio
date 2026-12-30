/** @type {Array<{id:string,name:string,color:string,category:string,kind:string,w:number,h:number,accent?:string}>} */
// Tile and board sizes are specified in cm. The texture atlas spans an
// integral repeat so adjacent wall and floor sections share the same joints.
export const finishes = []
function family(category, kind, w, h, rows) {
  for (const [id, name, color, accent] of rows)
    finishes.push({ id, name, color, accent, category, kind, w, h })
}
family('Vopsea', 'paint', 0, 0, [
  ['chalk', 'Alb cald', '#fff8e9'],
  ['oyster', 'Scoică', '#eeeae2'],
  ['rice', 'Hârtie de orez', '#f1eada'],
  ['milk', 'Lapte de ovăz', '#e5d6bf'],
  ['wool', 'Lână', '#d9d3c7'],
  ['linen', 'In natural', '#ccbeab'],
  ['cashmere', 'Cașmir', '#c6afa2'],
  ['almond', 'Migdale', '#c6aa89'],
  ['cocoa', 'Cacao', '#82675a'],
  ['clay', 'Argilă', '#bd886f'],
  ['terra', 'Teracotă', '#a65940'],
  ['blush', 'Trandafir pudrat', '#e4c4b8'],
  ['apricot', 'Caisă pală', '#f4cba8'],
  ['ochre', 'Ocru', '#cc994e'],
  ['mint', 'Eucalipt', '#b9cac0'],
  ['sage', 'Salvie', '#9daa92'],
  ['olive', 'Măslin', '#8a8864'],
  ['matcha', 'Matcha', '#a8ae7b'],
  ['moss', 'Mușchi', '#68745d'],
  ['fir', 'Brad', '#374e42'],
  ['mist', 'Ceață', '#bac6c7'],
  ['fjord', 'Fiord', '#72939e'],
  ['petrol', 'Petrol', '#395d60'],
  ['indigo', 'Indigo', '#34465f'],
  ['lilac', 'Glicină', '#b5a7b6'],
  ['plum', 'Prună', '#634454'],
  ['greige', 'Gri piatră', '#aaa59c'],
  ['charcoal', 'Cărbune', '#484540'],
])
const woods = [
  ['ash', 'Frasin alb', '#dfc8a4'],
  ['birch', 'Mesteacăn', '#ead7b7'],
  ['linenOak', 'Stejar spălat', '#d7c6ad'],
  ['oak', 'Stejar natur', '#cda373'],
  ['honey', 'Stejar miere', '#c28c54'],
  ['hazel', 'Alun', '#b38865'],
  ['teak', 'Teak', '#a0653e'],
  ['walnut', 'Nuc american', '#95684b'],
  ['smoked', 'Stejar afumat', '#76563d'],
  ['coffee', 'Nuc espresso', '#523d35'],
  ['greyOak', 'Stejar cenușiu', '#a1907f'],
  ['ebony', 'Abanos', '#403834'],
]
family('Parchet', 'plank', 18, 120, woods)
family(
  'Parchet',
  'herringbone',
  12,
  60,
  woods.map(([id, n, c]) => [id + '-spic', n, c]),
)
family('Gresie', 'stone', 60, 120, [
  ['sand', 'Beton bej', '#d5c5ae'],
  ['mistStone', 'Ciment perlat', '#cecbc2'],
  ['dune', 'Dună', '#ccb091'],
  ['greystone', 'Gri urban', '#978e85'],
  ['mocha', 'Mocca', '#887463'],
  ['lava', 'Lavă', '#574f49'],
])
family('Gresie', 'stone', 60, 60, [
  ['slate', 'Bazalt', '#676a69'],
  ['tuff', 'Tuf vulcanic', '#b6ad98'],
  ['sienna', 'Siena', '#bb7b5b'],
  ['porcelain', 'Crema', '#efe5d6'],
])
family('Gresie', 'veins', 60, 120, [
  ['carrara', 'Carrara', '#f2f1e9', '#747779'],
  ['goldVein', 'Calacatta auriu', '#eee6d9', '#aa7d42'],
  ['travertine', 'Travertin', '#d7bf9c', '#876a48'],
  ['jadeStone', 'Verde alpin', '#44645c', '#d6e7d6'],
  ['nero', 'Nero', '#363637', '#f8edda'],
])
family('Gresie', 'terrazzo', 60, 60, [
  ['shell', 'Terrazzo scoică', '#efe6d9', '#b7765a'],
  ['pesto', 'Terrazzo salvie', '#b9c7af', '#495947'],
  ['confetti', 'Terrazzo caise', '#dfb394', '#a25245'],
  ['salt', 'Sare și piper', '#d3cfc6', '#373737'],
  ['night', 'Terrazzo grafit', '#494745', '#f2cfac'],
])
family('Gresie', 'check', 25, 25, [
  ['noir', 'Șah clasic', '#eee9db', '#403c38'],
  ['checkTea', 'Șah matcha', '#f6e8d1', '#8d9474'],
  ['checkRose', 'Șah argilă', '#edd9c4', '#bc7a63'],
  ['checkSand', 'Șah nisip', '#eee9de', '#b9a998'],
])
family('Faianță', 'glaze', 10, 10, [
  ['blue', 'Cer albastru', '#627f91'],
  ['lagoon', 'Lagună', '#3d7679'],
  ['sake', 'Porțelan', '#ece8df'],
  ['rosa', 'Pudră', '#dbafa2'],
  ['aqua', 'Apă de mare', '#92bdb7'],
  ['spice', 'Scorțișoară', '#b87350'],
  ['leaf', 'Frunze de ceai', '#567760'],
  ['cobalt', 'Cobalt', '#364d83'],
])
family('Faianță', 'glaze', 15, 15, [
  ['ivory', 'Fildeș', '#e9dfcb'],
  ['azur', 'Azur', '#7294ab'],
  ['snow', 'Nea', '#fffaf2'],
  ['rust', 'Oxid', '#9b5038'],
])
family('Faianță', 'metro', 20, 10, [
  ['jade', 'Jad', '#70958a'],
  ['creamTile', 'Unt', '#ece1bf'],
  ['chalkTile', 'Alb lucios', '#f2f2ef'],
  ['metroBlack', 'Cerneală', '#3d4143'],
  ['latte', 'Latte', '#c3ac98'],
  ['pistachio', 'Fistic', '#adb88c'],
  ['navy', 'Bleumarin', '#334861'],
  ['copper', 'Cupru', '#b66845'],
])
family('Faianță', 'flute', 5, 20, [
  ['kitkat', 'Bambus', '#ad9979'],
  ['reed', 'Stuf', '#d7c8aa'],
  ['flutedWhite', 'Nori', '#f5eee2'],
  ['pine', 'Pin', '#315649'],
  ['sea', 'Ocean', '#3b707c'],
  ['toffee', 'Caramel', '#ac6536'],
  ['celadon', 'Celadon', '#abcdbe'],
  ['carbon', 'Antracit', '#3b3937'],
])
export const categories = ['Parchet', 'Gresie', 'Vopsea', 'Faianță']
export function description(f) {
  if (!f.w) return 'Mată'
  return (f.kind === 'herringbone' ? 'Spic · ' : '') + f.w + ' × ' + f.h + ' cm'
}
const thumbs = new Map()
export function swatch(f) {
  if (f.kind === 'paint') return f.color
  if (!thumbs.has(f.id))
    thumbs.set(
      f.id,
      'center / cover url(' +
        textureCanvas(f, 192).canvas.toDataURL('image/webp', 0.9) +
        ')',
    )
  return thumbs.get(f.id)
}
export function textureCanvas(f, size = 512) {
  const { kind, color, accent } = f
  const wood = kind === 'plank' || kind === 'herringbone'
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  let seed = 8141
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const span =
    kind === 'herringbone'
      ? 120
      : kind === 'plank'
        ? 144
        : kind === 'flute'
          ? 40
          : kind === 'metro'
            ? 60
            : f.w * (f.w >= 60 ? 2 : 4)
  const rise =
    kind === 'plank' || kind === 'veins' || (kind === 'stone' && f.h === 120)
      ? 240
      : span
  g.scale(size / span, size / rise)
  g.fillStyle = wood
    ? '#71523e'
    : kind === 'flute' || kind === 'glaze' || kind === 'metro'
      ? '#ddd7c9'
      : '#a3998a'
  g.fillRect(0, 0, span, rise)
  const line = (x, y, w, h, fill) => {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  const gap = wood ? 0.16 : f.w >= 60 ? 0.35 : 0.18
  function tile(x, y, a, b, shade, vertical = false) {
    g.save()
    g.translate(x, y)
    if (vertical) {
      g.translate(a, 0)
      g.rotate(Math.PI / 2)
      ;[a, b] = [b, a]
    }
    g.beginPath()
    g.rect(0, 0, a - gap, b - gap)
    g.clip()
    line(0, 0, a, b, shade)
    line(
      0,
      0,
      a,
      b,
      'rgba(48,27,8,' +
        rand() * (kind === 'glaze' ? 0.18 : wood ? 0.12 : 0.06) +
        ')',
    )
    if (wood) {
      const knot = rand() * a,
        mid = rand() * b
      for (let i = 0; i < 130; i++) {
        const u = rand() * a,
          start = rand() * b * 0.95,
          len = b * (0.13 + rand() * 0.82)
        g.lineWidth = 0.04 + rand() * 0.18
        g.strokeStyle =
          rand() < 0.67 ? 'rgba(58,30,10,.16)' : 'rgba(255,235,201,.24)'
        g.beginPath()
        for (let j = 0; j <= 12; j++) {
          const v = start + (len * j) / 12
          const offset =
            (u - knot) *
            0.35 *
            Math.exp(-((v - mid) ** 2) / 64 - (u - knot) ** 2 / 18)
          g.lineTo(u + offset + 0.24 * Math.sin(v * 0.12 + u * 0.36), v)
        }
        g.stroke()
      }
    } else if (kind === 'veins') {
      for (let j = 0; j < 20; j++) {
        let u = rand() * a,
          v = rand() * b
        g.beginPath()
        g.moveTo(u, v)
        for (let i = 0; i < 36; i++) {
          u += (rand() - 0.28) * 3
          v += (rand() - 0.15) * 3
          g.lineTo(u, v)
        }
        g.strokeStyle = accent
        g.lineWidth = 0.11 + rand() * 0.23
        g.globalAlpha = 0.42
        g.stroke()
        g.lineWidth = 1.6
        g.globalAlpha = 0.08
        g.stroke()
        g.globalAlpha = 1
      }
    } else if (kind === 'terrazzo') {
      for (let i = 0; i < 480; i++) {
        const u = rand() * a,
          v = rand() * b,
          r = 0.18 + rand() ** 3 * 1.6
        g.fillStyle = [accent, '#fff7e2', '#514c43', '#bd995f', accent][i % 5]
        g.globalAlpha = 0.24 + rand() * 0.68
        g.beginPath()
        for (let j = 0; j < 6; j++) {
          const t = j * 1.047
          g.lineTo(
            u + r * Math.sin(t) * (0.4 + rand()),
            v + r * Math.cos(t) * (0.5 + rand() * 0.4),
          )
        }
        g.fill()
      }
    } else if (kind !== 'check') {
      for (let i = 0; i < (kind === 'stone' ? 170 : 14); i++) {
        const u = rand() * a,
          v = rand() * b,
          r = rand() * a * 0.37 + 0.2
        const grad = g.createRadialGradient(u, v, 0, u, v, r)
        grad.addColorStop(0, rand() < 0.5 ? '#fff5db19' : '#58351c12')
        grad.addColorStop(1, '#ffffff00')
        line(u - r, v - r, r * 2, r * 2, grad)
      }
      if (kind !== 'stone') {
        line(0, 0, a, 0.23, '#ffffff66')
        line(0, 0, 0.2, b, '#ffffff44')
        line(0, b - gap - 0.22, a, 0.23, '#342b2244')
        line(a - gap - 0.2, 0, 0.22, b, '#342b2244')
        if (kind === 'flute') {
          const shine = g.createLinearGradient(0, 0, a, 0)
          shine.addColorStop(0, '#00000026')
          shine.addColorStop(0.38, '#ffffff38')
          shine.addColorStop(1, '#00000024')
          line(0, 0, a, b, shine)
        }
      }
    }
    g.restore()
  }
  if (kind === 'herringbone') {
    // Two interlocking 5:1 boards per diagonal step.
    for (let i = -5; i < 10; i++)
      for (let j = -5; j < 10; j++)
        if ((i + j + 10) % 10 === 0) {
          tile(i * 12, j * 12, 60, 12, color, true)
          tile((i + 5) * 12, j * 12, 12, 60, color)
          if (i + 5 >= 10) tile((i - 5) * 12, j * 12, 12, 60, color)
        }
  } else {
    for (let x = 0; x < span; x += f.w)
      for (let y = 0; y < rise; y += f.h) {
        const u = x + (kind === 'metro' && (y / f.h) % 2 ? f.w / 2 : 0)
        const v = y + (wood && (x / f.w) % 2 ? f.h / 2 : 0)
        const s = kind === 'check' && (x / f.w + y / f.h) % 2 ? accent : color
        const start = seed
        tile(u, v, f.w, f.h, s)
        if (u + f.w > span) {
          seed = start
          tile(u - span, v, f.w, f.h, s)
        }
        if (v + f.h > rise) {
          seed = start
          tile(u, v - rise, f.w, f.h, s)
        }
      }
  }
  const img = g.getImageData(0, 0, size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * (wood ? 9 : kind === 'stone' ? 13 : 5)
    for (let k = 0; k < 3; k++) img.data[i + k] += n
  }
  g.putImageData(img, 0, 0)
  return { canvas: c, w: span / 100, h: rise / 100 }
}
