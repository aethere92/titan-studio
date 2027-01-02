import { livingDefaults, mediaBase, type Living } from './living'
import { burnerCenter, config, counters, cutout, faceColor, stoneColor, type Kitchen } from './kitchen'
import { chaiseWidth, type Product } from './products'

/** Simple solid, in mm, relative to the item's centre. y is depth (negative = back), z is height. */
export interface Part {
  /** `disc` is a cylinder facing the front. */
  shape: 'box' | 'cyl' | 'ball' | 'disc'
  x: number; y: number; z: number
  w: number; d: number; h: number
  color: string
  /** Rounded edge radius. */
  r?: number
  glow?: boolean
  glass?: boolean
  /** Surface; chosen from the kind and colour when missing. */
  m?: Matter
  /** Picture on the front face; `u` is the horizontal slice shown. */
  art?: 'tide' | 'spines' | 'screen'; u?: [number, number]
}
export type Matter = 'lacquer' | 'wood' | 'fabric' | 'metal' | 'stone' | 'matte' | 'paper'
const dark = '#3a3636', steel = '#c3c6ca', cream = '#f1ede5', glass = '#cfe3e8'

export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)))
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')
}

const isWood = (hex: string) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > g && g > b && r - b > 45 && r - b < 125 && g - b > 18 }
const soft = new Set(['sofa', 'corner', 'armchair', 'rug', 'roundrug'])

/** One description drives the 2D symbol, the 3D model and the catalog picture. */
export function parts(p: Product, size: { w: number; d: number; h: number; kitchen?: Kitchen; living?: Living } = p, color = p.color): Part[] {
  const { w, d, h } = size
  const out: Part[] = []
  // x0/y0 are measured from the back-left corner.
  const at = (shape: Part['shape'], x0: number, y0: number, z: number, pw: number, pd: number, ph: number, c = color, o: Partial<Part> = {}) => {
    if (pw > 0 && pd > 0 && ph > 0)
      out.push({ m: c === steel ? 'metal' : soft.has(p.kind) && c !== dark ? 'fabric' : p.kind !== 'plant' && isWood(c) ? 'wood' : 'lacquer', shape, x: x0 + pw / 2 - w / 2, y: y0 + pd / 2 - d / 2, z, w: pw, d: pd, h: ph, color: c, ...o })
  }
  const box = (x: number, y: number, z: number, pw: number, pd: number, ph: number, c?: string, o?: Partial<Part>) => at('box', x, y, z, pw, pd, ph, c, o)
  const cyl = (x: number, y: number, z: number, pw: number, pd: number, ph: number, c?: string, o?: Partial<Part>) => at('cyl', x, y, z, pw, pd, ph, c, o)
  if (p.kind === 'round' && p.id.startsWith('l-')) {
    const o = { ...livingDefaults(p), ...size.living }
    const tone = o.surface === 'oak' ? '#d4b28a' : o.surface === 'walnut' ? '#70432e' : o.surface === 'marble' ? '#ffffff' : '#e6d4ba'
    const t = Math.min(46, h * .13)
    if (o.shape === 'nest') {
      const a = Math.min(w * .295, d * .5), b = Math.min(w * .22, d * .38)
      cyl(0, 0, h - t, 2*a, 2*a, t, tone)
      cyl(w - 2*b, d - 2*b, h*.74 - t, 2*b, 2*b, t, cream)
      cyl(a*.7, a*.7, 0, a*.6, a*.6, h - t, tone)
      cyl(w - b*1.3, d - b*1.3, 0, b*.6, b*.6, h*.74 - t, tone)
    } else {
      cyl(0, 0, h - t, w, d, t, tone)
      const r = Math.min(w*.135, d*.245)
      for (const x of [.28,.72]) cyl(x*w-r, d/2-r, 0, 2*r, 2*r, h-t, tone)
    }
    return out
  }
  if (p.kind === 'culinary' || size.kitchen) {
    const o = config(p.id,size.kitchen), front = faceColor(o.front,color)
    const counter = counters.includes(p.id), t = counter ? Math.min(h/2,+o.thickness) : 0
    const round = ['k-opal','k-spot','k-rattan','k-mushroom','k-ivy','k-herbs','k-olive','k-bowls','k-pot'].includes(p.id)
    if (round) cyl(0,0,0,w,d,h,color)
    else box(0,0,0,w,d,h-t,p.id==='k-splash'?stoneColor(o.top):front)
    if (counter) box(0,0,h-t,w,d,t,stoneColor(o.top),{m:'stone'})
    const hole=p.id==='k-hob'?{w,d}:cutout(w,d,o.insert),left=(w-hole.w)/2,back=(d-hole.d)/2
    if (o.insert === 'sink') {
      for(let j=0;j<+o.count;j++)box(left+hole.w*j/+o.count+2,back,h,hole.w/+o.count-4,hole.d,3,o.bowl==='white'?cream:o.bowl==='steel'?steel:dark)
      cyl(w*.47,Math.max(0,back-70),h,w*.06,d*.08,280,steel)
    }
    if (o.insert === 'hob' || p.id==='k-hob') {
      box(left,back,h,hole.w,hole.d,4,'#191919')
      for(let j=0;j<+o.zones;j++){
        const {x,y}=burnerCenter(j,+o.zones)
        cyl(left+hole.w*(x-.08),back+hole.d*(y-.095),h+4,hole.w*.16,hole.d*.19,2,'#525255')
      }
    }
    return out
  }
  const legs = (ph: number, t: number, inset: number, c: string) => {
    for (const x of [inset, w - inset - t]) for (const y of [inset, d - inset - t]) box(x, y, 0, t, t, ph, c)
  }
  /** Doors or drawers on the front of a cabinet. */
  const fronts = (z: number, fh: number, x = 0, fw = w) => {
    const c = p.mirror ? '#c7d3d8' : shade(color, 1.12), g = 5
    const row = (n: number, y0: number, ph: number) => {
      const cw = fw / n
      for (let i = 0; i < n; i++) {
        const x0 = x + i * cw + g / 2, w0 = cw - g, drawer = ph < w0 * 0.75
        box(x0, d - 20, y0 + g / 2, w0, 20, ph - g, c, { r: 3 })
        if (p.mirror || p.kind === 'cabinet' && p.brand) continue
        if (drawer) box(x0 + w0 / 2 - Math.min(80, w0 * 0.25), d, y0 + ph - 42, Math.min(160, w0 * 0.5), 10, 10, steel)
        else box(x0 + (i % 2 ? 28 : w0 - 38), d, y0 + (p.kind === 'upper' ? 40 : ph > 1000 ? ph * 0.45 : ph - 200), 10, 10, 160, steel)
      }
    }
    box(x + 2, d - 24, z + 2, fw - 4, 3, fh - 4, shade(color, 0.45))
    const { drawers = 0, doors = 0 } = p
    if (drawers) {
      const cols = fw > 1000 && drawers >= 4 ? 2 : 1, lines = Math.ceil(drawers / cols)
      const part = doors ? fh * 0.3 : fh
      for (let i = 0; i < lines; i++) row(cols, z + fh - ((i + 1) * part) / lines, part / lines)
      if (doors) row(doors, z, fh - part)
    } else row(doors || Math.max(1, Math.round(fw / 500)), z, fh)
  }
  const cabinet = (top: string, leg = 60) => {
    box(20, 20, 0, w - 40, d - 60, leg, dark)
    const body = h - (top === color ? 0 : 38)
    box(0, 0, leg, w, d - 24, body - leg, color)
    fronts(leg, body - leg)
    if (top !== color) box(0, 0, h - 38, w, d + 10, 38, top, { m: 'stone' })
  }

  if (size.living && (p.kind === 'upper' || p.kind === 'cabinet')) {
    const z = mediaBase(h, size.living.mount ?? livingDefaults(p)?.mount)
    box(0, 0, z, w, d, h - z, color)
    if (z) for (const x of [70, w-70]) for (const y of [55, d-55]) cyl(x-16,y-16,0,32,32,z,dark)
    return out
  }
  if (p.id === 'l-arc') {
    const r = Math.min(w * .19, d * .48)
    cyl(0,d/2-r,0,r*2,r*2,38,dark)
    cyl(r-10,d/2-10,38,20,20,h-38,color)
    cyl(w-2*r,d/2-r,h*.85-r,r*2,r*2,r,color,{ glow:true })
    return out
  }
  switch (p.kind) {
    case 'sofa': case 'armchair': case 'corner': {
      const main = p.short ?? d
      const seat = Math.min(p.seat ?? 440, h - 150)
      const arm = Math.min(w * 0.2, p.arm ?? (w < 1100 ? 110 : 150)), back = Math.min(220, main * 0.26)
      const leg = Math.min(p.leg ?? 90, seat - 200), armH = Math.min(h - 60, seat + 180), r = 45
      const cushion = shade(color, 1.1), n = p.seats ?? 2, inner = w - 2 * arm
      const chaise = p.kind === 'corner' ? chaiseWidth(p, w) : 0
      for (const [x, y] of [[60, 60], [w - 105, 60], [60, (chaise && p.left ? d : main) - 105], [w - 105, (chaise && !p.left ? d : main) - 105]]) box(x, y, 0, 45, 45, leg, dark)
      box(0, 0, leg, w, main, seat - leg - 130, color, { r: 30 })
      if (chaise) box(p.left ? 0 : w - chaise, main - 60, leg, chaise, d - main + 60, seat - leg - 130, color, { r: 30 })
      box(0, 0, leg, w, back, h - leg - 60, color, { r })
      if (!chaise || !p.left) box(0, 0, leg, arm, main, armH - leg, color, { r })
      if (!chaise || p.left) box(w - arm, 0, leg, arm, main, armH - leg, color, { r })
      if (chaise) box(p.left ? 0 : w - arm, 0, leg, arm, main * 0.75, armH - leg, color, { r })
      for (let i = 0; i < n; i++) {
        const cw = inner / n, isChaise = chaise && i === (p.left ? 0 : n - 1)
        box(arm + i * cw + 4, back - 20, seat - 140, cw - 8, (isChaise ? d : main) - back + 10, 140, cushion, { r: 40 })
        box(arm + i * cw + 10, back - 90, seat - 10, cw - 20, 170, h - seat + 10, cushion, { r: 55 })
      }
      break
    }
    case 'bed': {
      box(0, 0, 0, w, 60, h, color, { r: 15 }); box(0, 40, 80, w, d - 40, 220, color, { r: 15 }); legs(80, 60, 60, dark)
      box(40, 70, 290, w - 80, d - 100, 210, cream, { r: 50, m: 'fabric' })
      box(p.model ? 45 : 25, d * 0.36, 400, w - (p.model ? 90 : 50), d * 0.6, 125, p.model ? '#cfd3cb' : p.id === 'bed-low' ? '#d6d0c4' : shade(color, 1.35), { r: 50, m: 'fabric' })
      const n = w > 1250 ? 2 : 1, pw = Math.min(700, (w - 160) / n)
      for (let i = 0; i < n; i++) box((w * (i + 0.5)) / n - pw / 2, 110, 490, pw, 430, 120, '#fbfaf7', { r: 55, m: 'fabric' })
      break
    }
    case 'shelf': {
      const n = p.shelves ?? Math.max(1, Math.round(h / 350)), t = 20
      box(0, 0, 0, t, d, h); box(w - t, 0, 0, t, d, h); box(t, 0, 0, w - 2 * t, 8, h, shade(color, 0.88))
      for (let i = 0; i <= n; i++) box(t, 8, (i * (h - t)) / n, w - 2 * t, d - 12, t)
      const books = ['#8c4f44', '#4b6175', '#c0a367', '#5f6f5c', '#d9d2c4', '#6a5273']
      for (let i = 0; i < n; i++) {
        const gap = (h - t) / n - t; let x = t + 12
        for (let k = 0; x < w * (i % 2 ? 0.55 : 0.8) - 40; k++) {
          const bw = 24 + ((i * 7 + k * 11) % 5) * 7
          box(x, 30, (i * (h - t)) / n + t, bw, d * 0.6, gap * (0.6 + ((k * 5 + i) % 4) * 0.08), books[(k * 3 + i) % 6]); x += bw + 2
        }
      }
      break
    }
    case 'cabinet': cabinet(color, h < 700 && w > 900 ? 110 : 60); break
    case 'table': case 'desk': {
      box(0, 0, h - 32, w, d, 32, color, { r: 8 })
      legs(h - 32, 50, 25, p.kind === 'desk' ? dark : shade(color, 0.85))
      if (p.drawers) { const dw = Math.min(400, w * 0.35); box(w - dw - 30, 40, h - 480, dw, d - 80, 450, shade(color, 1.05)); for (let i = 0; i < 3; i++) box(w - dw - 25, d - 45, h - 475 + i * 148, dw - 10, 12, 138, shade(color, 1.15)) }
      break
    }
    case 'round': cyl(0, 0, h - 30, w, d, 30); cyl(w / 2 - 40, d / 2 - 40, 20, 80, 80, h - 50, dark); cyl(w * 0.2, d * 0.2, 0, w * 0.6, d * 0.6, 20, dark); break
    case 'chair': {
      const seat = 450
      if (h > 1000) { cyl(w * 0.08, d * 0.08, 0, w * 0.84, d * 0.84, 60, dark); cyl(w / 2 - 30, d / 2 - 30, 60, 60, 60, seat - 110, steel) } else legs(seat - 20, 34, 15, shade(color, 0.8))
      box(10, 20, seat - 50, w - 20, d - 30, 60, color, { r: 20 }); box(20, 5, seat + 90, w - 40, 45, h - seat - 90, color, { r: 20 })
      if (h <= 1000) for (const x of [15, w - 49]) box(x, 10, seat, 34, 30, h - seat - 60, shade(color, 0.8))
      break
    }
    case 'stool': if (h < 430) cyl(0, 0, 0, w, d, h); else { cyl(0, 0, h - 40, w, d, 40); legs(h - 40, 34, w * 0.16, shade(color, 0.8)) } break
    case 'rug': box(0, 0, 0, w, d, h, color); box(70, 70, 0, w - 140, d - 140, h + 3, shade(color, 1.18)); break
    case 'roundrug': cyl(0, 0, 0, w, d, h, color); cyl(70, 70, 0, w - 140, d - 140, h + 3, shade(color, 1.18)); break
    case 'lamp': cyl(w * 0.15, d * 0.15, 0, w * 0.7, d * 0.7, 25, dark); cyl(w / 2 - 11, d / 2 - 11, 25, 22, 22, h - 280, color); cyl(0, 0, h - 270, w, d, 270, '#fff0d2', { glow: true }); break
    case 'pendant': cyl(w / 2 - 5, d / 2 - 5, 200, 10, 10, h - 200, dark); cyl(0, 0, 0, w, d, 200, color); cyl(15, 15, -4, w - 30, d - 30, 12, '#fff0d2', { glow: true }); break
    case 'plant': {
      const pot = Math.min(h * 0.3, 320); cyl(w * 0.24, d * 0.24, 0, w * 0.52, d * 0.52, pot, '#c8b8a4')
      cyl(w / 2 - 14, d / 2 - 14, pot, 28, 28, h * 0.4, '#75563f')
      const leaf = (x: number, y: number, z: number, s: number, k: number) => at('ball', w * x, d * y, h * z, w * s, d * s, h * s * 0.72, shade(color, k))
      leaf(0.18, 0.2, 0.55, 0.62, 1.1); leaf(0, 0.1, 0.4, 0.55, 0.95); leaf(0.45, 0.42, 0.42, 0.55, 1.2); leaf(0.42, 0, 0.5, 0.5, 1); break
    }
    case 'tv': box(0, 0, 0, w, d, h, '#1b1b1e', { r: 6 }); box(12, d - 2, 12, w - 24, 3, h - 24, '#30363f'); break
    case 'monitor': box(w * 0.3, 0, 0, w * 0.4, d, 14, dark); box(w / 2 - 25, d * 0.35, 14, 50, 30, h * 0.4, dark); box(0, d * 0.5, h * 0.25, w, 35, h * 0.75, '#1b1b1e'); box(8, d * 0.5 + 34, h * 0.25 + 8, w - 16, 3, h * 0.75 - 16, '#6f8aa0'); break
    case 'mirror': box(0, 0, 0, w, d - 4, h, color); box(25, d - 6, 25, w - 50, 6, h - 50, '#dfe9ec', { m: 'metal' }); break
    case 'picture': box(0, 0, 0, w, d - 4, h, dark); box(20, d - 6, 20, w - 40, 6, h - 40, cream); box(90, d - 3, 90, w - 180, 4, h - 180, color); break
    case 'fridge': box(0, 0, 0, w, d - 40, h, color, { r: 10 }); box(3, d - 40, h * 0.36, w - 6, 36, h * 0.64 - 3, shade(color, 1.2), { r: 8 }); box(3, d - 40, 40, w - 6, 36, h * 0.36 - 46, shade(color, 1.2), { r: 8 }); box(35, d - 4, h * 0.42, 18, 14, 420, steel); box(35, d - 4, h * 0.36 - 330, 18, 14, 260, steel); break
    case 'stove': box(0, 0, 0, w, d - 25, h, color); box(20, d - 25, 130, w - 40, 22, h - 300, '#26272a', { r: 4 }); box(50, d - 3, h - 205, w - 100, 14, 14, steel); box(20, d - 25, h - 130, w - 40, 22, 110, shade(color, 1.2)); box(0, 0, h, w, d - 5, 6, '#1f2023'); for (const x of [0.12, 0.56]) for (const y of [0.1, 0.52]) { cyl(w * x, d * y, h + 6, w * 0.32, w * 0.32, 5, '#3c3e42'); cyl(w * x + w * 0.1, d * y + w * 0.1, h + 11, w * 0.12, w * 0.12, 9, '#141416') } for (let i = 0; i < 5; i++) cyl(w * (0.14 + i * 0.16), d - 4, h - 95, 36, 14, 36, '#2a2b2e'); break
    case 'kitchen': cabinet('#d8d0c3', 100); break
    case 'kitchensink': cabinet('#d8d0c3', 100); box(w * 0.1, d * 0.17, h, w * 0.8, d * 0.68, 4, steel); box(w * 0.14, d * 0.23, h + 4, w * 0.42, d * 0.56, 2, '#7d8186', { m: 'metal' }); for (let i = 0; i < 7; i++) box(w * 0.6 + i * w * 0.038, d * 0.25, h + 4, 6, d * 0.5, 3, '#9a9ea3', { m: 'metal' }); cyl(w / 2 - 14, d * 0.12, h, 28, 28, 250, steel); box(w / 2 - 10, d * 0.12, h + 240, 20, d * 0.32, 18, steel); break
    case 'upper': box(0, 0, 0, w, d - 24, h, color); fronts(0, h); break
    case 'hood': box(0, 0, 0, w, d, 70, color); box(w * 0.28, 0, 70, w * 0.44, d * 0.55, h - 70, color); break
    case 'washer': box(0, 0, 0, w, d - 20, h, color, { r: 8 }); box(4, d - 21, 5, w - 8, 20, h - 130, shade(color, 1.1), { r: 4 }); box(4, d - 21, h - 121, w - 8, 20, 116, shade(color, 0.92), { r: 4 }); if (p.id !== 'dishwasher') { out.push({ shape: 'disc', x: 0, y: d / 2 - 2, z: h * 0.42 - 170, w: 340, d: 14, h: 340, color: '#c9ccd0', m: 'metal' }, { shape: 'disc', x: 0, y: d / 2 + 3, z: h * 0.42 - 135, w: 270, d: 14, h: 270, color: '#2b3238' }) } else box(60, d, h - 160, w - 120, 12, 14, steel); box(w * 0.62, d - 2, h - 85, w * 0.25, 4, 40, '#20262b'); break
    case 'tub': box(0, 0, 0, w, d, h - 40, color, { r: 20 }); box(0, 0, h - 40, w, d, 40, color, { r: 15 }); box(70, 70, h - 4, w - 140, d - 140, 6, '#cfdde2', { r: 2 }); cyl(w - 90, d / 2 - 14, h, 28, 28, 130, steel); box(w - 160, d / 2 - 9, h + 122, 90, 18, 14, steel); break
    case 'shower': box(0, 0, 0, w, d, 60, color); box(0, d - 8, 60, w, 8, h - 60, glass, { glass: true }); box(w - 8, 0, 60, 8, d, h - 60, glass, { glass: true }); cyl(w / 2 - 12, 20, 60, 24, 24, h - 120, steel); cyl(w / 2 - 110, 40, h - 70, 220, 220, 14, steel); break
    case 'wc': box(w * 0.04, 0, 360, w * 0.92, d * 0.27, h - 360, color, { r: 20 }); cyl(w * 0.18, d * 0.2, 0, w * 0.64, d * 0.6, 340, color); cyl(0, d * 0.22, 330, w, d * 0.78, 90, color); cyl(w * 0.1, d * 0.3, 420, w * 0.8, d * 0.66, 12, shade(color, 0.92)); break
    case 'basin': box(20, 0, 250, w - 40, d - 50, h - 370, '#c9b08d'); box(25, d - 55, 255, w - 50, 15, h - 380, '#d6bf9e'); box(0, 0, h - 120, w, d, 120, color, { r: 20 }); box(60, 90, h - 2, w - 120, d - 130, 4, '#d3dfe3', { r: 1 }); cyl(w / 2 - 14, 30, h, 28, 28, 130, steel); break
    case 'liftdesk': { // height-adjustable: the item's own height moves the top
      const leg = '#e4dfd6'; box(0, 0, h - 25, w, d, 25, color, { r: 4 })
      for (const x of [w * 0.14, w * 0.86 - 80]) { box(x + 5, 50, 0, 70, d - 100, 25, leg, { r: 4 }); box(x, d / 2 - 35, 25, 80, 70, h * 0.55, leg); box(x + 10, d / 2 - 25, h * 0.55 + 20, 60, 50, h * 0.45 - 45, shade(leg, 0.92)) }
      box(w * 0.14 + 80, d / 2 - 20, h - 65, w * 0.72 - 160, 40, 40, shade(leg, 0.92)); box(w * 0.86 - 60, d - 60, h - 45, 100, 40, 20, dark); break
    }
    case 'screen': box(0, d - 30, 0, w, 30, h, '#1b1b1e', { r: 4 }); box(w / 2 - 60, 0, h / 2 - 60, 120, d - 30, 120, dark); box(8, d - 1, 8, w - 16, 3, h - 16, '#ffffff', { art: 'screen', u: p.slice }); break
    case 'mount': cyl(w / 2 - 20, 20, 0, 40, 40, h, dark); box(w / 2 - 60, 0, 0, 120, d, 12, dark); box(0, 25, h - 170, w, 30, 30, dark); break
    case 'slats': { box(0, 0, 0, w, 10, h, '#4a4038'); const n = Math.max(2, Math.round(w / 42)), step = w / n; for (let i = 0; i < n; i++) box(i * step + step * 0.16, 10, 0, step * 0.68, d - 10, h); break }
    case 'panel': box(0, 0, 0, w, d, h, color, { m: 'stone' }); break
    case 'lantern': {
      const paper = '#fff3dc', floor = p.id.endsWith('-f')
      if (floor) for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.72]]) cyl(w * x - 8, d * y - 8, 0, 16, 16, 180, dark)
      else cyl(w / 2 - 4, d / 2 - 4, w * 0.8, 8, 8, h - w * 0.8, dark)
      const z = floor ? 90 : 0, bh = floor ? h - 90 : w * 0.86
      at('ball', 0, 0, z, w, d, bh, paper, { m: 'paper' }); for (const k of [0.3, 0.5, 0.7]) { const r = Math.sqrt(1 - (2 * k - 1) ** 2) * 1.004; cyl((w - w * r) / 2, (d - d * r) / 2, z + bh * k, w * r, d * r, 5, '#d9c7a4') }
      break
    }
    case 'curtain': { const n = Math.max(3, Math.round(w / 65)), s = w / n; for (let i = 0; i < n; i++) cyl(i * s - s * 0.04, i % 2 ? d - s * 1.08 : 0, 15, s * 1.08, s * 1.08, h - 15, i % 2 ? color : shade(color, 0.95), { m: 'fabric' }); break }
    case 'canvas': box(0, 0, 0, w, d - 3, h, shade('#c8a273', 0.95)); box(12, d - 4, 12, w - 24, 3, h - 24, '#ffffff', { art: 'tide' }); break
    case 'collect': { box(0, 0, 0, w, d, 30, color); const bh = h - 40, bw = Math.min(w - 40, bh * 2.67); box((w - bw) / 2, 30, 30, bw, d - 60, bh, '#2d2a2b'); box((w - bw) / 2, d - 31, 30, bw, 3, bh, '#ffffff', { art: 'spines' }); break }
    case 'oven': {
      const c = shade(color, 1.12); box(20, 20, 0, w - 40, d - 60, 100, dark); box(0, 0, 100, w, d - 24, h - 138, color)
      box(3, d - 24, 103, w - 6, 24, 150, c, { r: 3 }); box(3, d - 24, 258, w - 6, 24, h - 302, '#232427', { r: 3 }); box(60, d, h - 130, w - 120, 11, 14, steel); box(w * 0.36, d - 1, h - 85, w * 0.28, 3, 26, '#5d7d8c')
      box(0, 0, h - 38, w, d + 10, 38, '#d8d0c3', { m: 'stone' }); box(25, 60, h, w - 50, d - 130, 5, '#17181a', { r: 2 }); for (const [x, y] of [[0.14, 0.2], [0.54, 0.2], [0.14, 0.53], [0.54, 0.53]]) cyl(w * x, d * y, h + 4, w * 0.3, w * 0.3, 2, '#2d2f33'); break
    }
    case 'espresso': box(0, 0, 0, w, d, h * 0.16, steel); box(0, 0, h * 0.16, w, d * 0.45, h * 0.6, steel); box(0, 0, h * 0.76, w, d, h * 0.24, '#d5d7da', { m: 'metal', r: 12 }); cyl(w / 2 - 30, d * 0.6, h * 0.62, 60, 60, h * 0.14, dark); box(w / 2 - 12, d * 0.72, h * 0.66, 24, d * 0.28, 20, dark); break
    case 'wchung': box(0, 0, 0, w, 140, 1080, shade(color, 0.97)); box(w / 2 - 110, 140, 880, 220, 8, 140, '#cfd1d3', { m: 'metal' }); box(0, 140, 130, w, d - 140, 230, color, { r: 90 }); box(4, 150, 362, w - 8, d - 156, 38, shade(color, 0.95), { r: 18 }); break
    case 'vanity': {
      const z = 380, top = h - 25; box(0, 0, z, w, d - 20, top - z, shade(color, 0.8)); const n = Math.round(w / 30), s = w / n; for (let i = 0; i < n; i++) box(i * s + 3, d - 20, z, s - 6, 20, top - z - 4)
      box(0, 0, top, w, d + 5, 25, '#d8d0c3', { m: 'stone' }); cyl(w / 2 - 190, d / 2 - 150, h, 380, 340, 120, '#f6f4f0'); cyl(w / 2 - 172, d / 2 - 132, h + 112, 344, 304, 10, '#dcdad5')
      cyl(w / 2 - 12, 25, h, 24, 24, 260, '#26272a'); box(w / 2 - 10, 25, h + 250, 20, 170, 16, '#26272a'); break
    }
    case 'glasspane': box(0, 0, 0, w, d, h, glass, { glass: true }); box(-2, -3, 0, 14, d + 6, h, '#26272a'); break
    case 'walkin': {
      const b = '#26272a'; box(0, 0, 0, w, d, 30, color, { r: 6 }); box(w / 2 - 300, d * 0.12, 28, 600, 60, 5, '#8c9094', { m: 'metal' })
      box(w * 0.36, d - 12, 30, w * 0.64, 10, h - 30, glass, { glass: true }); box(w * 0.36, d - 16, h - 20, w * 0.64, 16, 20, b); box(w * 0.36, d - 16, 30, 14, 16, h - 50, b)
      cyl(w - 60, d / 2 - 12, 900, 24, 24, h - 900, b); box(w - 330, d / 2 - 10, h - 24, 290, 20, 20, b); cyl(w - 450, d / 2 - 125, h - 44, 250, 250, 14, b); box(w - 70, d / 2 - 90, 1000, 34, 180, 40, b); break
    }
    case 'hooks': { box(0, 0, 0, w, 12, h, shade(color, 0.92)); const n = Math.max(3, Math.round(w / 160)); for (let i = 0; i < n; i++) out.push({ shape: 'disc', x: ((i + 0.5) * w) / n - w / 2, y: 6, z: h - 160, w: 26, d: d - 12, h: 26, color: '#2f2b29', m: 'lacquer' }); box(0, 12, h - 60, w, d - 12, 22); break }
    case 'roundmirror': out.push({ shape: 'disc', x: 0, y: -4, z: 0, w, d: d - 8, h, color, m: 'wood' }, { shape: 'disc', x: 0, y: d / 2 - 5, z: 18, w: w - 36, d: 8, h: h - 36, color: '#dfe9ec', m: 'metal' }); break
    case 'vase': cyl(0, 0, 0, w, d, h); break
    case 'still': cyl(w * 0.08, d * 0.1, 0, Math.min(w * 0.5, d * 0.8), Math.min(w * 0.5, d * 0.8), h * 0.5); cyl(w * 0.62, d * 0.2, 0, Math.min(w * 0.34, d * 0.6), Math.min(w * 0.34, d * 0.6), h, '#8b9480'); break
    case 'speaker': { const t = h - 412; box(0, 0, t - 30, w, d, 30, '#7b543f'); for (const x of [0, w - 30]) for (const y of [0, d - 30]) box(x, y, 0, 30, 30, t - 30, dark); box((w - 254) / 2, d - 328, t, 254, 310, 400, '#2b292a'); break }
    case 'microwave':
      box(0, 0, 0, w, d * 0.96, h, color, { r: 8 })
      box(w * 0.72, d * 0.95, h * 0.1, w * 0.045, d * 0.05, h * 0.8, steel)
      break
    case 'dualFryer':
      box(0, 0, 0, w, d * 0.8, h, color, { r: 32 })
      for (const x of [0.2, 0.7]) box(x * w, d * 0.8, h * 0.1, w * 0.1, d * 0.2, h * 0.43, steel)
      break
    case 'printer3d':
      box(0, 0, 0, w, d, h * 0.14, color, { r: 8 })
      box(w * 0.16, d * 0.19, h * 0.14, w * 0.68, d * 0.64, h * 0.04, '#b48f56')
      box(w * 0.04, d * 0.4, h * 0.93, w * 0.92, d * 0.1, h * 0.07, color)
      box(w * 0.38, d * 0.5, h * 0.42, w * 0.24, d * 0.14, h * 0.18, dark)
      break
    case 'dobson':
      cyl(0, 0, 0, w, d, 65, dark)
      box(w * 0.18, d * 0.24, 65, w * 0.64, d * 0.55, h * 0.39, color)
      cyl(w * 0.26, d * 0.26, h * 0.44, w * 0.48, d * 0.48, h * 0.56, dark)
      break
    case 'swing':
      cyl(0, 0, 0, w, d, h * 0.02, dark)
      cyl(w * 0.09, d * 0.19, h * 0.16, w * 0.82, d * 0.74, h * 0.14, color)
      cyl(w * 0.19, d * 0.19, h * 0.3, w * 0.62, d * 0.24, h * 0.42, color)
      box(w * 0.47, 0, 0, w * 0.06, d * 0.08, h, dark)
      break
    case 'guitars':
      box(0, d * 0.1, 0, w, d * 0.8, h * 0.07, dark)
      for (let j = 0; j < 4; j++) {
        cyl((j + 0.08) * w / 4, d * 0.14, h * 0.07, w * 0.21, d * 0.72, h * 0.46, ['#dfa866', '#81402a', '#bd793a', color][j])
        box((j + 0.4) * w / 4, d * 0.42, h * 0.53, w / 20, d * 0.16, h * 0.47, dark)
      }
      break
    case 'vinyl':
      box(0, 0, 0, w, d, h * 0.5, color)
      cyl(w * 0.054, d * 0.06, h * 0.5, w * 0.68, d * 0.87, h * 0.14, dark)
      cyl(w * 0.285, d * 0.36, h * 0.64, w * 0.22, d * 0.28, 2, '#c89953')
      box(w * 0.83, d * 0.22, h * 0.7, w * 0.03, d * 0.56, h * 0.1, dark)
      break
    case 'cdplayer': box(0, 0, 0, w, d, h, color); box(w * 0.07, d * 0.93, h, w * 0.43, d * 0.07, 1, steel); break
    case 'ps5': box(0, 0, 0, w, d, h, color); box(w * 0.23, 0, h, w * 0.54, d, 1, dark); break
    case 'grinder': cyl(0, 0, 0, w, d * 0.6, h, color); cyl(w * 0.21, d * 0.64, 0, w * 0.58, d * 0.35, h * 0.32, steel); break
    case 'anna': box(0, 0, 0, w, d * 0.78, h * 0.13, dark); box(0, 0, h * 0.13, w, d * 0.63, h * 0.87, color); box(w * 0.33, d * 0.63, h * 0.5, w * 0.12, d * 0.37, h * 0.08, dark); break
    case 'telescope': cyl(w * 0.04, d / 2 - w * 0.46, 0, w * 0.92, w * 0.92, 60, dark); cyl(w * 0.28, d / 2 - w * 0.22, 60, w * 0.44, w * 0.44, h - 60, color); break
    default: box(0, 0, 0, w, d, h, color, { r: 10 })
  }
  return out
}
