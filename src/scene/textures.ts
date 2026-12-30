import * as T from 'three'
import { touch } from './frame'
import { coverOf, SPINES } from './skins'

const loader = new T.TextureLoader()
export function texture(url: string, repeat = 1, color = true) {
  const t = loader.load(url, touch)
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.setScalar(repeat)
  return t
}
type Pen = CanvasRenderingContext2D
export function dice(s: number) { return () => (s = (s * 16807) % 2147483647) / 2147483647 }
/** Texture drawn once by the browser. */
export function drawn(w: number, h: number, draw: (g: Pen, rnd: () => number) => void, repeat = 0, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, dice(7177))
  const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.setScalar(repeat) }
  return t
}
/** Cloth: crossing threads of slightly uneven thickness. The same picture gives colour and relief. */
export const cloth = (thread: number, repeat: number, rough: number, lift: number) => drawn(256, 256, (g, rnd) => {
  const n = 256 / thread; g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256)
  const a = Array.from({ length: n }, () => rnd()), b = Array.from({ length: n }, () => rnd())
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const over = (x + y) % 2, v = Math.round(lift - rough * (over ? a[x] : b[y]) - rnd() * rough * 0.7), k = thread
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * k, y * k, k, k); g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.05})`; if (over) g.fillRect(x * k, y * k, 1, k); else g.fillRect(x * k, y * k, k, 1)
  }
}, repeat)

const TITLES = ['ATLAS', 'ORBITA', 'DUNE', 'COSMOS', 'NORD', 'SOLARIS', 'ISTORIA', 'ARTA', 'KYOTO', 'FORMA', 'MAREA', 'LUMINA', 'ALPI', 'IARNA', 'TERRA', 'CASA', 'WABI-SABI', 'POEZII', 'JAZZ', 'GRĂDINI', 'ENIGMA', 'CORSARII', 'VIENA', 'PRAGA']
/** Spines of 48 books in one picture, 24 across and 2 rows. */
export const books = () => drawn(1536, 1024, (g, rnd) => {
  for (let i = 0; i < SPINES; i++) {
    const x = (i % 24) * 64, y = Math.floor(i / 24) * 512, c = coverOf(i), light = parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) > 330, ink = light ? '#3b2f25' : '#e6cf9a', style = Math.floor(rnd() * 5)
    g.fillStyle = c; g.fillRect(x, y, 64, 512)
    const s = g.createLinearGradient(x, 0, x + 64, 0); for (const [p, a] of [[0, 0.42], [0.14, 0.05], [0.4, 0], [0.86, 0.06], [1, 0.4]]) s.addColorStop(p, `rgba(0,0,0,${a})`); g.fillStyle = s; g.fillRect(x, y, 64, 512)
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 20, y, 9, 512)
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(x + rnd() * 64, y + rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 12) }
    g.fillStyle = ink; g.strokeStyle = ink; g.globalAlpha = 0.9
    if (style < 2) for (const q of [30, 38, 118, 126, 392, 400, 470]) g.fillRect(x + 5, y + q, 54, q % 4 ? 2 : 4)
    if (style === 2) { g.globalAlpha = 0.95; g.fillStyle = light ? '#7c3b2c' : '#e9dfca'; g.fillRect(x, y + 90, 64, 230); g.fillStyle = light ? '#f3ead8' : '#2b2622' }
    if (style === 3) { g.fillRect(x + 27, y + 420, 10, 44); g.beginPath(); g.arc(x + 32, y + 60, 14, 0, 7); g.fill() }
    if (style === 4) { g.lineWidth = 2; g.strokeRect(x + 8, y + 24, 48, 464); g.strokeRect(x + 13, y + 30, 38, 452) }
    g.save(); g.translate(x + 32, y + 250); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `${style % 2 ? 700 : 600} ${26 - Math.min(8, TITLES[i % 24].length)}px ${style % 2 ? 'Georgia, serif' : 'Onest Variable, Arial'}`; g.fillText(TITLES[i % 24], 0, 2, 210); g.restore()
    g.font = '15px Georgia'; g.textAlign = 'center'; if (style < 2) g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i % 7], x + 32, y + 438); g.globalAlpha = 1
  }
})
/** Four framed prints side by side: sun and hills, ink circle, leaves, blocks. */
export const prints = () => drawn(2048, 640, (g, rnd) => {
  const paper = (x: number, c: string) => { g.fillStyle = c; g.fillRect(x, 0, 512, 640); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,70,50,${rnd() * 0.05})`; g.fillRect(x + rnd() * 512, rnd() * 640, 2, 2) } }
  paper(0, '#efe4ce'); g.save(); g.beginPath(); g.rect(0, 0, 512, 640); g.clip(); g.fillStyle = '#b5613c'; g.beginPath(); g.arc(320, 205, 108, 0, 7); g.fill()
  ;['#d3b384', '#9a7d61', '#5d6a5c', '#2f423d'].forEach((c, j) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 640); for (let k = 0; k <= 512; k += 4) g.lineTo(k, 325 + j * 74 + 50 * Math.sin(k * 0.009 + j * 1.9) + 9 * Math.sin(k * 0.05 + j)); g.lineTo(512, 640); g.fill() }); g.restore()
  paper(512, '#f1eadb'); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const a = -1.2 + i * 0.062, r = 150 + rnd() * 26; g.strokeStyle = `rgba(32,29,27,${0.35 + rnd() * 0.4})`; g.lineWidth = 4 + rnd() * 16 * (1 - i / 120); g.beginPath(); g.arc(768, 300, r, a, a + 0.22); g.stroke() }
  g.fillStyle = '#a63d2f'; g.fillRect(930, 540, 26, 34)
  paper(1024, '#e8e3d3'); for (const [x, y, s, c] of [[1190, 610, 1, '#51634f'], [1330, 620, 0.85, '#7f8c6d'], [1270, 625, 1.2, '#36473c']] as [number, number, number, string][]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20 * s, y - 230 * s, x - 10, y - 430 * s); g.stroke(); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { g.save(); g.translate(x + 9 * s, y - 70 - i * 40 * s); g.rotate(q * (0.95 - i * 0.05)); g.beginPath(); g.ellipse(0, -44 * s, 13 * s, 46 * s, 0, 0, 7); g.fill(); g.restore() } }
  paper(1536, '#ece2d0'); for (const [x, y, w, h, c] of [[1610, 110, 180, 210, '#c98b63'], [1760, 220, 210, 160, '#3f5753'], [1640, 330, 130, 220, '#d8bd8c'], [1800, 400, 150, 150, '#8a4a37']] as [number, number, number, number, string][]) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, [w / 2, w / 2, 6, 6]); g.fill() }
})
export const keyboard = () => drawn(512, 192, (g) => {
  g.fillStyle = '#25262a'; g.fillRect(0, 0, 512, 192); g.font = '600 13px Arial'; g.textAlign = 'center'; const rows = ['`1234567890-=', 'QWERTYUIOP[]', "ASDFGHJKL;'", 'ZXCVBNM,./', '']
  rows.forEach((r, j) => { let x = 8; const y = 7 + j * 36; const key = (w: number, t = '') => { const s = g.createLinearGradient(0, y, 0, y + 31); s.addColorStop(0, '#4b4d53'); s.addColorStop(1, '#37393e'); g.fillStyle = s; g.beginPath(); g.roundRect(x, y, w - 4, 31, 5); g.fill(); g.fillStyle = '#d9dadd'; g.fillText(t, x + w / 2 - 2, y + 20); x += w }
    if (j === 4) { for (const w of [44, 44, 44, 220, 44, 44]) key(w); key(504 - x); return } key([32, 50, 58, 74][j]); for (const c of r) key(34, c); key(504 - x) })
})
/** Matte porcelain tiles 60 × 120 cm with narrow joints; coordinates in metres, one picture covers 1.2 × 1.2 m. */
export const wallTiles = () => drawn(1024, 1024, (g, rnd) => {
  g.fillStyle = '#f2efe9'; g.fillRect(0, 0, 1024, 1024)
  for (const s of [6, 14, 40, 128]) { const c = document.createElement('canvas'); c.width = c.height = s; const q = c.getContext('2d')!; for (let i = 0; i < s * s; i++) { q.fillStyle = rnd() < 0.5 ? '#7d654c' : '#ffffff'; q.fillRect(i % s, Math.floor(i / s), 1, 1) } g.globalAlpha = 0.055; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 1024, 1024) }
  g.globalAlpha = 1; for (let i = 0; i < 2; i++) { g.fillStyle = `rgba(120,95,70,${0.02 + rnd() * 0.05})`; g.fillRect(0, i * 512, 1024, 512) }
  g.fillStyle = '#b9ad9d'; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 512, 1024, 3); g.fillRect(0, 0, 3, 1024)
}, 1 / 1.2)
