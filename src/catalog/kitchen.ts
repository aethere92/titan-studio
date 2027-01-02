import type { Product } from './products'

type Entry = [string, string, string, number, number, number, number, string]
const oak = '#b9885e',
  nut = '#744932',
  cream = '#e6d9c5',
  black = '#282527'
const entries: Entry[] = [
  ['corner', 'Corp de colț cu zonă oarbă', 'Corp', 1100, 600, 900, 0, oak],
  ['island', 'Insulă cu sertare', 'Corp', 1800, 950, 900, 0, nut],
  ['peninsula', 'Peninsulă cu consolă', 'Corp', 1400, 900, 900, 0, oak],
  ['tower', 'Coloană cu cuptor și microunde', 'Corp', 600, 600, 2300, 0, nut],
  ['cold', 'Coloană frigorifică încorporată', 'Frigider', 600, 620, 2300, 0, cream],
  ['shelf', 'Poliță plutitoare', 'Corp', 1200, 260, 40, 1420, nut],
  ['niche', 'Nișă deschisă', 'Corp', 800, 350, 600, 1450, oak],
  ['side', 'Panou lateral', 'Corp', 20, 600, 900, 0, nut],
  ['toe', 'Soclu retras', 'Corp', 1200, 20, 100, 0, black],
  ['hob', 'Plită independentă', 'Electrocasnice', 590, 520, 8, 900, black],
  ['built', 'Cuptor încorporabil', 'Electrocasnice', 595, 555, 595, 650, black],
  ['retro', 'Espressor retro', 'Cafea', 300, 350, 350, 900, cream],
  ['spot', 'Spot încastrat', 'Iluminat', 90, 90, 8, 2500, cream],
  ['opal', 'Pendul glob opal', 'Iluminat', 260, 260, 860, 1700, cream],
  ['rattan', 'Pendul din ratan', 'Iluminat', 450, 450, 820, 1700, oak],
  ['mushroom', 'Lampă ciupercă', 'Iluminat', 190, 190, 250, 900, nut],
  ['blind', 'Stor roman din in', 'Textile', 1100, 65, 1350, 950, cream],
  ['jute', 'Traversă din iută', 'Textile', 700, 2000, 12, 0, '#ba986f'],
  ['boards', 'Tocătoare din lemn', 'Decor', 365, 70, 410, 900, oak],
  ['tools', 'Suport cu ustensile', 'Decor', 160, 140, 330, 900, cream],
  ['cups', 'Cești cu farfurioare', 'Decor', 310, 150, 90, 900, cream],
  ['bowls', 'Boluri suprapuse', 'Decor', 230, 230, 140, 900, oak],
  ['mills', 'Râșnițe de sare și piper', 'Decor', 144, 70, 255, 900, nut],
  ['oil', 'Sticle de ulei și recipiente', 'Decor', 240, 95, 290, 900, '#665436'],
  ['tray', 'Tavă pentru cafea', 'Decor', 400, 260, 30, 900, nut],
  ['olive', 'Vază cu ramuri de măslin', 'Decor', 460, 380, 650, 900, '#ad866c'],
  ['ivy', 'Plantă curgătoare', 'Decor', 230, 220, 210, 1460, '#567049'],
  ['herbs', 'Ierburi aromatice', 'Decor', 180, 180, 255, 900, '#61804e'],
  ['towel', 'Prosop cu suport', 'Textile', 240, 48, 350, 520, '#7f836a'],
  ['pot', 'Oală din fontă', 'Decor', 310, 245, 175, 910, '#656243'],
  ['art', 'Tablou de blat', 'Decor', 260, 55, 320, 900, nut],
  ['bar', 'Scaun de bar împletit', 'Scaune', 420, 400, 680, 0, nut],
]
export const additions: Product[] = entries.map(([key, name, type, w, d, h, z, color]) => ({
  id: 'k-' + key,
  name,
  type,
  w,
  d,
  h,
  z,
  color,
  cat: 'Bucătărie',
  kind: 'culinary',
}))
export const counters = ['k-base', 'k-drawers', 'k-island', 'k-peninsula', 'k-corner', 'k-dish', 'k-sink', 'k-oven']
export const islands = ['k-island', 'k-peninsula']
export const cabinets = [...counters, 'k-upper', 'k-hood-in', 'k-tall', 'k-tower', 'k-cold', 'k-shelf', 'k-niche', 'k-side', 'k-toe']
export function burnerCenter(i: number, n: number) {
  return {
    x: i === 4 || n === 2 || (n === 3 && i === 2) ? 0.5 : i % 2 ? 0.755 : 0.245,
    y: i === 4 ? 0.48 : (n === 2 ? i === 0 : i < 2) ? 0.255 : 0.7,
  }
}
export function cutout(w: number, d: number, insert: string) {
  return { w: Math.min(w * 0.86, insert === 'sink' ? 760 : 720), d: Math.min(d * 0.68, 480) }
}
export const lights = ['k-spot', 'k-opal', 'k-rattan', 'k-mushroom']
export const wallUnits = ['k-upper', 'k-hood-in', 'k-niche']
export const strips = ['k-upper', 'k-hood-in', 'k-niche', 'k-shelf']
export const kitchenPortable = new Set(
  additions.filter(p => p.type === 'Decor' || ['k-retro', 'k-mushroom', 'k-hob'].includes(p.id)).map(p => p.id),
)
export const faces = {
  oak: ['Stejar natur', '#bc9166'],
  smoked: ['Stejar afumat', '#876447'],
  walnut: ['Nuc', '#805338'],
  dark: ['Nuc închis', '#523628'],
  cream: ['Crem', '#e6dac7'],
  greige: ['Grej', '#b4a99b'],
  white: ['Alb', '#f5f3ed'],
  coal: ['Antracit', '#39383a'],
  black: ['Negru', '#201f20'],
}
export const stones = {
  walnut: ['Nuc închis', '#804d32'],
  honey: ['Stejar auriu', '#e3a464'],
  pale: ['Stejar deschis', '#efd0a5'],
  travertine: ['Travertin', '#cdb597'],
  marble: ['Marmură albă', '#efece3'],
  quartz: ['Quartz crem', '#e6d9c6'],
  granite: ['Granit negru', '#262629'],
  graphite: ['Piatră gri', '#64605d'],
  cement: ['Microciment', '#b5a99b'],
  wood: ['Lemn clasic', '#ae7950'],
}
const names = (o: Record<string, string[]>) => Object.fromEntries(Object.entries(o).map(([id, [label]]) => [id, label]))
const metals = { black: 'Negru mat', steel: 'Inox', brass: 'Alamă' }
const numbers = (...n: number[]) => Object.fromEntries(n.map(v => [v, String(v)]))
const finishes = names(faces)
export const options = {
  front: finishes,
  body: { match: 'Ca frontul', ...finishes },
  plinth: finishes,
  style: { flat: 'Neted', fluted: 'Riflat', frame: 'Cu ramă' },
  grain: { vertical: 'Verticală', horizontal: 'Orizontală' },
  handle: { none: 'Fără mâner', gola: 'Profil Gola', cut: 'Frezat', bar: 'Bară', knob: 'Buton' },
  metal: metals,
  layout: { single: 'O ușă', double: 'Două uși', two: '2 sertare', three: '3 sertare', four: '4 sertare', mix: 'Sertar și două uși' },
  upper: { one: 'O ușă', pair: 'Două uși', lift: 'Rabatabil orizontal', stack: 'Două rânduri', grid: 'Patru fronturi' },
  tall: { one: 'O ușă', pair: 'Două uși', stack: 'Suprapus', grid: 'Patru fronturi' },
  corner: { left: 'Stânga', right: 'Dreapta' },
  back: { plain: 'Panou', doors: 'Depozitare', bar: 'Consolă pentru scaune' },
  waterfall: { none: 'Fără', left: 'Stânga', right: 'Dreapta', both: 'Ambele' },
  top: names(stones),
  topGrain: { along: 'Stânga–dreapta', across: 'Față–spate' },
  thickness: numbers(12, 20, 30, 40, 60),
  toe: numbers(60, 80, 100, 120, 150),
  recess: numbers(20, 40, 60, 80),
  insert: { none: 'Liber', sink: 'Chiuvetă', hob: 'Plită' },
  bowl: { black: 'Negru', steel: 'Inox', white: 'Ceramică' },
  count: numbers(1, 2),
  mount: { under: 'Sub blat', rim: 'Cu ramă' },
  tap: { arc: 'Arc înalt', straight: 'Dreaptă' },
  tapMetal: metals,
  fuel: { induction: 'Inducție', gas: 'Gaz' },
  zones: numbers(2, 3, 4, 5),
  stack: { oven: 'Cuptor', micro: 'Microunde', both: 'Cuptor și microunde' },
  fridge: { single: 'Frigider', combo: 'Combină frigorifică' },
  appliance: { black: 'Negru', steel: 'Inox' },
  hood: { pyramid: 'Piramidală', tube: 'Cilindrică', slim: 'Minimalistă' },
  retro: { cream: 'Crem', black: 'Negru', steel: 'Inox' },
  weave: { wood: 'Lemn', ceramic: 'Ceramică' },
  power: { off: 'Oprit', on: 'Pornit' },
  kelvin: numbers(2700, 3000, 3500, 4000),
  brightness: numbers(10, 25, 50, 75, 100),
  opening: numbers(0, 25, 50, 75, 100),
}
export type Field = keyof typeof options
export type Kitchen = Partial<Record<Field, string>>
export const presets: Record<string, Kitchen> = {
  'Walnut & Ivory': { front: 'dark', top: 'marble', metal: 'brass', tapMetal: 'black', plinth: 'black' },
  'Warm Japandi': { front: 'walnut', top: 'travertine', metal: 'brass', tapMetal: 'brass', plinth: 'dark' },
  'Oak & Graphite': { front: 'oak', top: 'graphite', metal: 'black', tapMetal: 'black', plinth: 'coal' },
}
export function presetFor(name: string, id: string): Kitchen {
  const patch = { ...presets[name], body: 'match', handle: 'none', style: 'flat', grain: 'vertical' }
  if (name === 'Warm Japandi' && ['k-upper', 'k-hood-in', 'k-tall', 'k-cold'].includes(id)) patch.front = 'cream'
  return patch
}
export const configurable = (id: string) =>
  cabinets.includes(id) || ['k-hood', 'k-splash', 'k-hob', 'k-built', 'k-retro', 'k-blind', 'k-bowls', ...lights].includes(id)
export function readKitchen(raw: unknown): Kitchen | undefined {
  if (!raw || typeof raw !== 'object') return
  const clean: Kitchen = {}
  for (const key of Object.keys(options) as Field[]) {
    const v = (raw as Kitchen)[key]
    if (typeof v === 'string' && Object.hasOwn(options[key], v)) clean[key] = v
  }
  return Object.keys(clean).length ? clean : undefined
}
export function config(id: string, patch?: Kitchen) {
  return {
    layout: id === 'k-drawers' || id === 'k-island' ? 'three' : id === 'k-sink' ? 'double' : 'single',
    upper: 'one',
    tall: 'stack',
    corner: 'left',
    back: id === 'k-peninsula' ? 'bar' : id === 'k-island' ? 'doors' : 'plain',
    waterfall: 'none',
    style: 'flat',
    grain: 'vertical',
    handle: 'none',
    metal: 'black',
    top: 'quartz',
    topGrain: patch?.top === 'wood' ? 'across' : 'along',
    thickness: '30',
    toe: '100',
    recess: '60',
    plinth: 'black',
    body: 'match',
    insert: id === 'k-sink' ? 'sink' : id === 'k-oven' ? 'hob' : 'none',
    bowl: 'black',
    count: '1',
    mount: 'under',
    tap: 'arc',
    tapMetal: 'black',
    fuel: 'induction',
    zones: '4',
    stack: 'both',
    fridge: 'combo',
    appliance: 'black',
    hood: 'pyramid',
    retro: 'cream',
    weave: 'wood',
    power: lights.includes(id) || strips.includes(id) ? 'on' : 'off',
    kelvin: '3000',
    brightness: '75',
    opening: '50',
    ...patch,
  }
}
export const faceColor = (key: string | undefined, color: string) => faces[key as keyof typeof faces]?.[1] ?? color
export const stoneColor = (key: string) => stones[key as keyof typeof stones]?.[1] ?? stones.quartz[1]
export const lightColor = (k: string) =>
  ({ 2700: '#ffca8a', 3000: '#ffdbac', 3500: '#ffe6c8', 4000: '#fff0df' })[Number(k)] ?? '#ffdbac'
