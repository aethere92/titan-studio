import { drawn } from './textures'

export const cane = () =>
  drawn(
    128,
    128,
    g => {
      g.fillStyle = '#775337'
      g.fillRect(0, 0, 128, 128)
      for (let i = -128; i <= 256; i += 32)
        for (const slope of [1, -1, 0, Infinity]) {
          g.strokeStyle = slope ? '#c19862' : '#e5bf88'
          g.lineWidth = 5
          g.beginPath()
          if (isFinite(slope)) {
            g.moveTo(i, 0)
            g.lineTo(i + 128 * slope, 128)
          } else {
            g.moveTo(0, i)
            g.lineTo(128, i)
          }
          g.stroke()
        }
    },
    9,
  )

export const carpet = (vintage: boolean) =>
  drawn(640, 896, (g, rnd) => {
    const cream = '#fff4df',
      ink = vintage ? '#37404a' : '#a48c73',
      rust = '#a94f38'
    g.fillStyle = vintage ? rust : cream
    g.fillRect(0, 0, 640, 896)
    function motif(x: number, y: number, r: number, c: string, n = 4) {
      g.fillStyle = c
      g.beginPath()
      for (let j = 0; j < 2 * n; j++) {
        const a = (j * Math.PI) / n,
          s = j % 2 ? r * 0.52 : r
        g.lineTo(x + s * Math.cos(a), y + s * Math.sin(a))
      }
      g.closePath()
      g.fill()
    }
    if (vintage) {
      for (const [i, c] of [ink, cream, ink, rust, cream, ink, cream, rust].entries()) {
        const a = [6, 11, 16, 46, 49, 56, 63, 68][i]
        g.fillStyle = c
        g.fillRect(a, a, 640 - a * 2, 896 - a * 2)
      }
      for (let x = 32; x < 640; x += 32)
        for (let y = 32; y < 896; y += 32) {
          const border = x === 32 || y === 32 || x === 608 || y === 864
          if (!border && (x < 80 || y < 80 || x > 560 || y > 816)) continue
          motif(x, y, border ? 15 : 11, (x + y) % 64 ? cream : border ? rust : ink, 8)
          motif(x, y, 5, '#c89452')
        }
      g.save()
      g.translate(320, 448)
      g.scale(0.86, 1.32)
      for (const [i, c] of [cream, ink, cream, rust, ink, cream, rust].entries())
        motif(0, 0, [250, 238, 172, 158, 115, 98, 51][i], c, 8)
      g.restore()
    } else {
      g.strokeStyle = ink
      g.lineWidth = 5
      for (let x = -128; x <= 768; x += 128)
        for (let y = -224; y < 1120; y += 224) {
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x + 65, y + 112)
          g.lineTo(x, y + 224)
          g.stroke()
          motif(x + 64, y, 9, ink)
        }
    }
    for (let n = 0; n < 56000; n++) {
      g.fillStyle = rnd() > 0.3 ? '#fff5df42' : '#45302529'
      g.fillRect(rnd() * 640, rnd() * 896, 1 + rnd() * 6, 1 + rnd() * 2)
    }
  })
export const artwork = (style: 'sand' | 'dusk' | 'sage') =>
  drawn(640, 400, (g, rnd) => {
    const dusk = style === 'dusk'
    g.fillStyle = dusk ? '#a4937d' : '#f7efdf'
    g.fillRect(0, 0, 640, 400)
    if (style === 'sage') {
      g.strokeStyle = '#49533b'
      g.lineWidth = 4
      g.beginPath()
      g.moveTo(245, 400)
      g.quadraticCurveTo(250, 190, 405, 56)
      g.stroke()
      for (let i = 0; i < 8; i++) {
        const a = i % 2 ? -0.53 : -2.2
        g.fillStyle = i % 3 ? '#606849' : '#929571'
        g.beginPath()
        g.ellipse(255 + i * i * 2.7 + Math.cos(a) * 68, 332 - i * 37 + Math.sin(a) * 58, 84, 29, a, 0, Math.PI * 2)
        g.fill()
      }
    } else {
      g.fillStyle = dusk ? '#e7d2ab' : '#c0835c'
      g.beginPath()
      g.arc(415, 134, dusk ? 34 : 74, 0, Math.PI * 2)
      g.fill()
      for (const [i, c] of (dusk
        ? ['#867961', '#64604c', '#474737', '#292e2a']
        : ['#e1cfb1', '#c4a682', '#927258', '#6c5948']
      ).entries()) {
        g.fillStyle = c
        g.beginPath()
        g.moveTo(0, 400)
        for (let x = 0; x <= 640; x += 2) g.lineTo(x, 165 + 52 * i + Math.sin(x * 0.009 + i * 2) * 42 + (dusk ? rnd() * 13 : 0))
        g.lineTo(640, 400)
        g.fill()
      }
    }
    for (let n = 0; n < 28000; n++) {
      g.fillStyle = rnd() > 0.5 ? '#fff6df22' : '#47351d15'
      g.fillRect(rnd() * 640, rnd() * 400, 2, 2)
    }
  })
