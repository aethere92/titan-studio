import { productById } from '../catalog/products'
import { getHouse, roomAt, roomById } from '../model/house'
import type { Design, Finish, House, Item, RoomId } from '../model/types'
import { uid } from './design'

/** Position in the apartment as drawn, in mm: product, x, y, rotation, changes. */
export type Seed = [product: string, x: number, y: number, rot?: number, o?: Partial<Item>]
export const place = (rows: Seed[]): Item[] => rows.map(([product, x, y, rot = 0, o]) => {
  const p = productById(product)!
  return { id: uid(), product, x, y, z: p.z ?? 0, rot, w: p.w, d: p.d, h: p.h, ...o }
})
export interface Setup {
  id: string; name: string
  /** Why the room is arranged like this, in one or two sentences. */
  why: string
  room: RoomId
  /** Rooms whose furniture it replaces, when more than its own. */
  covers?: RoomId[]
  japandi?: boolean
  originalHouse?: Design['house']
  rows: Seed[]
  finish?: Partial<Record<RoomId, Partial<Finish>>>
}
export const covers = (s: Setup): RoomId[] => s.covers ?? [s.room]

/** A group described around its own centre, then turned and moved as one. */
const group = (x: number, y: number, rot: number, rows: Seed[]): Seed[] => rows.map(([p, gx, gy, r = 0, o]) => {
  const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return [p, Math.round(x + gx * c - gy * s), Math.round(y + gx * s + gy * c), (r + rot) % 360, o]
})
const white = '#f3f1ec', oak = '#c8a273', cream = '#f1ede5', sand = '#d8c9b5', sage = '#8b9480'

/** Sit-stand desk with the three monitors and the chair the owner has. x, y: centre of the desk. */
const work = (x: number, y: number, rot: number, color = oak) => group(x, y, rot, [
  ['desk-lift', 0, 0, 0, { color }], ['mount', 0, -345], ['monitor-l', -577, -85, 325], ['monitor-c', 0, -262], ['monitor-r', 577, -85, 35], ['m-office', 0, 580, 180],
])
/** 77" TV on a wall. x, y: middle of the TV on the face of the wall. */
const tv77 = (x: number, y: number, rot: number, bench: string, slats = true) => group(x, y, rot, [
  ...(slats ? [['slats', 0, 15] as Seed] : []), ['tv-77', 0, slats ? 57 : 26, 0, { z: 690 }], [bench, 0, (slats ? 32 : 2) + productById(bench)!.d / 2],
])
const curtains: Seed[] = [['curtain', 3745, 5298], ['curtain', 6640, 5298, 0, { w: 520 }]]
const billyWhite = 'i-s59182201', billyOak = 'billy-80-oak'
const calm: Setup['finish'] = { living: { walls: 'ivoriu', sides: { w: 'nisip' } } }

function lounge(style: 'warm' | 'moody' | 'natural'): Seed[] {
  const dark = style === 'moody', light = style === 'natural'
  const wood = light ? oak : dark ? '#50382e' : '#7b543f'
  const fabric = light ? '#a2ad96' : dark ? '#393839' : cream
  return [
    [billyWhite, 3940, 140], [billyWhite, 6540, 140], ...work(5240, 420, 0, white), ['collect', 5240, 160],
    ['corner-l', 4365, 3550, 270, { w: 2400, color: fabric, living: {
      pillows: light ? 'cognac' : 'olive', throw: dark ? 'olive' : 'ivory', textile: dark ? 'fabric' : 'knit', feet: dark ? 'black' : 'oak',
    } }],
    ['l-art', 3555, 3500, 270, { color: wood, living: { print: light ? 'sage' : dark ? 'dusk' : 'sand' } }],
    ['l-media', 6708, 4130, 90, { color: wood, living: { front: light ? 'cane' : 'plain', led: light ? 'off' : 'on' } }],
    ['tv-77', 6883, 4130, 90, { z: 730 }],
    ...[3200, 5060].map((y): Seed => ['speaker-solo', 6688, y, 90, { z: 570 }]),
    [light ? 'l-geo' : dark ? 'l-vintage' : 'l-wool', 5100, 3610, 0, { color: cream }],
    [light ? 'l-nest' : dark ? 'l-organic' : 'l-oval', 5190, 3190, 90],
    ['still-books', 5190, light ? 2970 : 3190, 90, { z: light ? 400 : 380, w: 340 }],
    ['lantern', 5200, 3400],
    [light ? 'l-monstera' : 'l-olive', 3980, 5000, 0, { w: 480, d: 480 }],
    [light ? 'l-sheer' : 'curtain', 4110, 5298, 0, { w: 1100, color: light ? white : dark ? '#636648' : cream }],
    ...(light ? [['slats', 6925, 3320, 90, { w: 540 }] as Seed] : []),
    ...(dark ? [['l-arc', 4020, 2130] as Seed] : []),
  ]
}
const living: Setup[] = [
  { id: 'l-nisa', name: 'Japandi · Nișă de lucru', room: 'living', japandi: true, finish: calm,
    why: 'Biroul stă încadrat între două BILLY, ca o nișă făcută pe comandă. Jumătatea dinspre fereastră rămâne doar pentru relaxare.',
    rows: [
      [billyOak, 3940, 140], [billyOak, 6540, 140], ...work(5240, 420, 0), ['collect', 5240, 160],
      ['sofa-low', 4015, 3700, 270], ...tv77(6940, 4020, 90, 'media-low'), ['rug', 5250, 3750, 0, { w: 2000, d: 2600, color: cream }], ['coffee-r', 5180, 3500], ['still-tray', 5180, 3500, 90],
      ['lantern', 5200, 3600, 0, { w: 600, d: 600 }], ['lantern-f', 3790, 5020], ['plant', 3800, 2150, 0, { w: 450, d: 450 }], ['pouf', 5150, 4600, 0, { color: sage }], ...curtains,
    ] },
  { id: 'l-biblioteca', name: 'Japandi · Bibliotecă', room: 'living', japandi: true, finish: calm,
    why: 'Patru BILLY acoperă tot peretele din nord și țin toată depozitarea într-un singur loc. Biroul intră pe peretele de lângă ușă, unde nu încurcă trecerea.',
    rows: [
      [billyOak, 3940, 140], [billyOak, 4740, 140], [billyOak, 5540, 140], [billyOak, 6340, 140], ...work(6540, 1190, 90),
      ['sofa-low', 4015, 3700, 270], ...tv77(6940, 4020, 90, 'media-low'), ['rug', 5250, 3750, 0, { w: 2000, d: 2400, color: cream }], ['coffee-r', 5150, 3550], ['still-tray', 5150, 3550, 90],
      ['lantern', 5200, 3600, 0, { w: 600, d: 600 }], ['lantern-f', 3790, 5020], ['picture', 3555, 3700, 270, { w: 1100, h: 600, color: sage }], ...curtains,
    ] },
  { id: 'l-lumina', name: 'Japandi · Birou la lumină', room: 'living', japandi: true, finish: { living: { walls: 'ivoriu', sides: { n: 'nisip' } } },
    why: 'Monitoarele primesc lumina din lateral, fără reflexii. Canapeaua fără șezlong lasă liberă trecerea spre dormitor și desparte cele două zone.',
    rows: [
      ...tv77(4860, 0, 0, 'media-low'), ['sofa-low', 4850, 2790, 180], ['rug', 4860, 1750, 90, { w: 1700, d: 2300, color: cream }], ['coffee-r', 4860, 1600], ['still-tray', 4860, 1600],
      ['lantern', 4860, 1700, 0, { w: 600, d: 600 }], ['plant', 6600, 300, 0, { w: 500, d: 500 }], ['lantern-f', 6500, 850],
      ...work(3950, 4330, 270), [billyOak, 6800, 3440, 90], [billyOak, 6800, 4240, 90], ['m-billy-oak', 6800, 4840, 90], ...curtains,
    ] },
  { id: 'l-cinema', name: 'Cinema', room: 'living',
    why: 'Stai la vreo 2,7 m de televizor, cu biroul în spatele canapelei, la fereastră. Șezlongul lasă liberă ușa spre degajament.',
    rows: [
      ...tv77(4960, 0, 0, 'm-fjallbo'), ['m-friheten-r', 4790, 2620, 180], ['rug', 4950, 1700, 90, { w: 1700, d: 2300 }], ['coffee-r', 5150, 1950], ['m-vase', 5150, 1950, 0, { z: 400 }], ['pendant', 5000, 1500], ['speaker', 3770, 205], ['speaker', 6140, 205],
      ...work(3950, 4330, 270), [billyWhite, 6800, 3440, 90], [billyWhite, 6800, 4240, 90], ['plant', 6600, 300, 0, { w: 500, d: 500 }], ...curtains,
    ] },
  { id: 'l-simetric', name: 'Simetric', room: 'living',
    why: 'Biroul e centrat între două BILLY, canapeaua în fața televizorului. Am mutat șezlongul spre fereastră, ca drumul dintre uși să rămână liber.',
    rows: [
      [billyWhite, 3940, 140], [billyWhite, 6540, 140], ...work(5240, 420, 0, white), ['collect', 5240, 160],
      ['m-friheten', 4295, 3620, 270], ...tv77(6940, 3950, 90, 'm-fjallbo'), ['rug', 5150, 3700, 0, { w: 2000, d: 2400 }], ['coffee-r', 5000, 3150], ['m-vase', 5000, 3150, 0, { z: 400 }],
      ['pendant', 5200, 3400], ...[2950, 3600, 4250].map((y): Seed => ['picture', 3555, y, 270, { w: 560, h: 760, z: 1250 }]), ['lamp', 3770, 5020], ...curtains,
    ] },
  { id: 'l-grupat', name: 'Grupat', room: 'living',
    why: 'Cele două BILLY stau lipite, iar biroul primește colțul liniștit, departe de ușa spre degajament.',
    rows: [
      [billyWhite, 3940, 140], [billyWhite, 4740, 140], ...work(6060, 420, 0, white), ['collect', 6060, 160],
      ['m-friheten', 4295, 3620, 270], ...tv77(6940, 3950, 90, 'm-fjallbo'), ['rug', 5150, 3700, 0, { w: 2000, d: 2400 }], ['coffee-r', 5000, 3150], ['pendant', 5200, 3400], ['lamp', 3770, 5020], ...curtains,
    ] },
  { id: 'l-l', name: 'În L', room: 'living',
    why: 'Birou pe peretele de lângă hol și trei BILLY pe peretele din nord. Mijlocul camerei rămâne complet gol.',
    rows: [
      [billyWhite, 3940, 140], [billyWhite, 4740, 140], [billyWhite, 5540, 140], ...work(6540, 1190, 90, white),
      ['m-friheten', 4295, 3620, 270], ...tv77(6940, 3950, 90, 'm-fjallbo'), ['rug', 5150, 3700, 0, { w: 2000, d: 2400 }], ['coffee-r', 5000, 3150], ['pendant', 5200, 3400], ['lamp', 3770, 5020], ...curtains,
    ] },
  { id: 'l-warm', name: 'Warm Japandi', room: 'living', finish: calm, rows: lounge('warm'),
    why: 'Colțar ivoire, travertin și nuc. Banda caldă de sub comodă luminează discret parchetul.' },
  { id: 'l-moody', name: 'Moody Organic Modern', room: 'living', finish: { living: { walls: 'nisip' } }, rows: lounge('moody'),
    why: 'Covorul persan și lampadarul din alamă aduc tonuri calde lângă canapeaua antracit.' },
  { id: 'l-natural', name: 'Scandinavian Natural', room: 'living', finish: calm, rows: lounge('natural'),
    why: 'Voalul filtrează lumina peste stejar, ratan și colțarul verde salvie. Cele două mese lasă loc spre balcon.' },
]
const bedCurtains: Seed[] = [['curtain', 690, 5298], ['curtain', 2690, 5298]]
const tv55 = (y: number, color = oak): Seed[] => [['tv-55', 3338, y, 90, { z: 880 }], ['media-hung', 3190, y, 90, { color }]]
const bedroom: Setup[] = [
  { id: 'd-japandi', name: 'Japandi · Pat jos', room: 'dormitor', japandi: true, finish: { dormitor: { walls: 'ivoriu', sides: { e: 'nisip' } } },
    why: 'Pat jos cu riflaj în loc de tăblie și un singur dulap, de 2 m. Comoda de sub televizorul de 55″ e suspendată, deci podeaua rămâne liberă.',
    rows: [
      ['i-s89503154', 1010, 2235], ['slats', 15, 3980, 270, { w: 2700, h: 1200 }], ['bed-low', 1090, 4020, 270],
      ['night', 225, 2925, 270, { w: 380, h: 420 }], ['night', 225, 5110, 270, { w: 340, h: 420 }], ['lantern', 260, 2925, 0, { w: 320, d: 320, h: 1300, z: 1200 }], ['lantern', 260, 5080, 0, { w: 320, d: 320, h: 1300, z: 1200 }],
      ['rug', 1750, 4020, 0, { w: 1500, d: 2100, color: cream }], ...tv55(4020), ['plant', 3130, 5080, 0, { w: 420, d: 420, h: 1100 }], ...bedCurtains,
    ] },
  { id: 'd-tv', name: 'Perete TV cu BILLY', room: 'dormitor',
    why: 'Aranjamentul vechi, corectat: patul e mutat 11 cm spre fereastră, ca să ai loc în fața dulapului când deschizi ușile.',
    rows: [
      ['i-s79503159', 1010, 2235], ['m-billy-oak', 2230, 2045], ['m-bed', 1060, 4040, 270], ['canvas', 15, 4040, 270],
      ['night', 190, 2925, 270, { w: 400 }], ['night', 190, 5120, 270, { w: 380 }], ...tv55(4040, white), ['slats', 3385, 4040, 90, { w: 1390 }], ['m-billy-oak', 3260, 3140, 90], ['m-billy-oak', 3260, 4940, 90],
      ['lantern', 1700, 3800], ...bedCurtains,
    ].map((r): Seed => (r[0] === 'tv-55' ? ['tv-55', 3338, 4040, 90, { z: 880 }] : r as Seed)) },
  { id: 'd-dulap', name: 'Japandi · Dulap pe tot peretele', room: 'dormitor', japandi: true, finish: { dormitor: { walls: 'ivoriu', sides: { w: 'salvie' } } },
    why: 'Dulapul ocupă tot peretele de lângă ușă, 2,5 m. E varianta cu cel mai mult loc pentru haine și fără alte corpuri înalte.',
    rows: [
      ['wardrobe', 625, 2207, 0, { w: 1240, h: 2360, color: oak }], ['wardrobe', 1866, 2207, 0, { w: 1240, h: 2360, color: oak }], ['bed-low', 1060, 4040, 270], ['canvas', 15, 4040, 270],
      ['night', 190, 2910, 270, { w: 400, h: 420 }], ['night', 190, 5120, 270, { w: 360, h: 420 }], ['lantern', 1700, 3900, 0, { w: 600, d: 600 }], ['rug', 1750, 4040, 0, { w: 1500, d: 2100, color: cream }], ...tv55(4040), ['plant', 3130, 5080, 0, { w: 420, d: 420, h: 1100 }], ...bedCurtains,
    ] },
]
/** Kitchen run on the west wall: sink, dishwasher, drawers, oven, narrow cabinet, with wall units above. */
const run = (front: string, upper: string, splash: string): Seed[] => [
  ['k-sink', 7380, 4330, 270, { w: 600, color: front }], ['k-dish', 7380, 4930, 270, { color: front }], ['k-drawers', 7380, 5430, 270, { w: 400, color: front }], ['k-oven', 7380, 5930, 270, { color: front }], ['k-base', 7380, 6380, 270, { w: 300, color: front }],
  ...([[4330, 600], [4930, 600], [5430, 400], [6380, 300]] as const).map(([y, w]): Seed => ['k-upper', 7255, y, 270, { w, h: 800, color: upper }]), ['k-hood-in', 7255, 5930, 270, { h: 800, color: upper }],
  ['k-splash', 7088, 5280, 270, { color: splash }], ['still-kitchen', 7170, 5330, 270],
]
const kitchen: Setup[] = [
  { id: 'b-stejar', name: 'Japandi · Stejar și masă', room: 'bucatarie', japandi: true, finish: { bucatarie: { walls: 'ivoriu' } },
    why: 'Fronturi de stejar jos, crem sus, ca să nu încarce. Vizavi ai cămară înaltă și o masă pentru doi, care lipsea din varianta veche.',
    rows: [
      ...run(oak, cream, sand), ['fridge', 8955, 4040, 90, { color: '#4a4a4e' }], ['k-tall', 8980, 4650, 90, { color: oak }],
      ['dining-s', 8940, 5560, 90, { w: 1000, d: 680, color: oak }], ['m-chair', 8570, 5330, 270], ['m-chair', 8570, 5800, 270], ['lantern', 8900, 5560, 0, { w: 420, d: 420, z: 1650, h: 950 }], ['m-vase', 8950, 5560, 0, { z: 750 }],
    ] },
  { id: 'b-clasic', name: 'Clasică · Blat pe două laturi', room: 'bucatarie',
    why: 'Varianta veche avea corpuri adânci pe ambele părți și sub 1 m între ele. Partea din dreapta are acum 40 cm adâncime, deci treci lejer.',
    rows: [
      ...run(white, white, sand), ['fridge', 8955, 4040, 90, { color: '#4a4a4e' }], ['k-base', 9080, 4800, 90, { w: 800, d: 400 }], ['k-drawers', 9080, 5600, 90, { w: 800, d: 400 }],
      ['espresso', 9080, 4650, 90], ['m-vase', 9080, 5700, 0, { z: 900 }], ['pendant', 8250, 5300],
    ] },
]
const laundry: Seed[] = [['washer-lg', 3085, 300], ['k-upper', 3085, 160, 0, { w: 600, d: 300, h: 700, z: 1300 }], ['still-bath', 2980, 300, 0, { z: 850 }]]
const bathroom: Setup[] = [
  { id: 'w-cada', name: 'Cadă și lavoar suspendat', room: 'baie', covers: ['baie', 'degajament'], japandi: true, finish: { baie: { floor: 'gresie-nisip', walls: 'placi-nisip' } },
    why: 'Cadă de 160 cu paravan, lavoar de lemn cu bol și WC suspendat. Mașina ta LG stă în degajament, cu un corp deasupra pentru detergenți.',
    rows: [['tub', 352, 800, 270], ['bath-glass', 706, 420, 90], ['vanity', 1070, 1374, 180], ['mirror', 1070, 1584, 180, { w: 540, h: 900, z: 1150 }], ['wc-hung', 1790, 1329, 180], ...laundry] },
  { id: 'w-dus', name: 'Japandi · Duș walk-in', room: 'baie', covers: ['baie', 'degajament'], japandi: true, finish: { baie: { floor: 'gresie-nisip', walls: 'placi-alb', sides: { s: 'placi-nisip' } } },
    why: 'Fără cadă, baia pare mai mare: duș deschis pe toată latura, lavoar mai lat și oglindă rotundă. Mașina LG rămâne în degajament.',
    rows: [['walk-in', 402, 800, 270], ['vanity', 1230, 1374, 180, { w: 700 }], ['mirror-r', 1230, 1584, 180, { z: 1200 }], ['wc-hung', 1910, 1329, 180], ['stool', 1010, 200], ['plant-s', 1010, 200, 0, { z: 450, w: 260, d: 260, h: 380 }], ...laundry] },
]
const rest: Setup[] = [
  { id: 'h-cuier', name: 'Japandi · Bancă și cuier', room: 'hol', japandi: true, finish: { hol: { walls: 'ivoriu' } },
    why: 'Loc de încălțat imediat după intrare, cu cuier deasupra. Pantofarul de 25 cm nu îngustează holul.',
    rows: [['hooks', 7115, 1330, 270, { w: 1100 }], ['bench', 7265, 1330, 270, { d: 330 }], ['shoes', 7205, 420, 270, { w: 640, color: oak }], ['mirror-r', 7095, 420, 270, { w: 600, h: 600, z: 1250 }], ['runner', 7850, 1950, 0, { w: 700, d: 2200, color: sand }], ['lantern', 7820, 1500, 0, { w: 400, d: 400, z: 2110, h: 490 }]] },
  { id: 'c-cafea', name: 'Cafea pentru doi', room: 'balcon',
    why: 'Masă și scaune pliante în partea opusă ușii, ca să ieși fără să muți nimic.',
    rows: [['m-table', 4600, 6230], ['m-folding', 3850, 6230, 270], ['m-folding', 5350, 6230, 90], ['plant', 6600, 6500, 0, { w: 480, d: 480 }]] },
  { id: 'c-gradina', name: 'Japandi · Grădină', room: 'balcon', japandi: true,
    why: 'Bancă de lemn sub geam, cu fața spre oraș, și plante la margini. Merge și ca loc de citit.',
    rows: [['bench', 4750, 5820, 0, { w: 1400, d: 420 }], ['stool', 4650, 6330], ['plant', 3800, 5880, 0, { w: 420, d: 420 }], ['plant-s', 3760, 6640], ['plant', 6640, 6560, 0, { w: 480, d: 480 }], ['plant-s', 6200, 6640], ['lantern-f', 5300, 6560]] },
]
export const setups: Setup[] = [...living, ...bedroom, ...kitchen, ...bathroom, ...rest]
export const setupById = (id: string) => setups.find((s) => s.id === id)!

const defaultHouse = getHouse({})
/** Keeps each piece at the same distance from its nearest walls when the real room measures differently from the drawing. */
function fitted(rows: Item[], house: House, drawn = defaultHouse): Item[] {
  if (house === drawn) return rows
  return rows.map((i) => {
    const r = roomAt(drawn, i.x, i.y); if (!r) return i
    const q = roomById(house, r.id), at = (v: number, a: number, size: number, b: number, real: number) => (v - a < size / 2 ? b + v - a : b + real - (a + size - v))
    return { ...i, x: at(i.x, r.x, r.w, q.x, q.w), y: at(i.y, r.y, r.d, q.y, q.d) }
  })
}
export const setupItems = (s: Setup, house: House) => fitted(place(s.rows), house, s.originalHouse && getHouse(s.originalHouse))
/** The design with one room rearranged. Everything outside the rooms it covers stays as it was. */
export function withSetup(d: Design, s: Setup): Design {
  const house = getHouse(d.house), own = covers(s), finishes = { ...d.finishes }
  for (const [id, f] of Object.entries(s.finish ?? {}) as [RoomId, Partial<Finish>][]) finishes[id] = { ...finishes[id], sides: undefined, ...f }
  return { ...d, finishes, items: [...d.items.filter((i) => { const r = roomAt(house, i.x, i.y); return !r || !own.includes(r.id) }), ...setupItems(s, house)] }
}
const mark = (i: Item) => [i.product, i.x, i.y, i.rot, i.color, JSON.stringify(Object.entries(i.living ?? {}).sort())].join()
/** True while the room still looks exactly like the setup. */
export function isCurrent(d: Design, s: Setup) {
  const house = getHouse(d.house), own = covers(s), now = d.items.filter((i) => { const r = roomAt(house, i.x, i.y); return r && own.includes(r.id) }).map(mark).sort()
  return now.join('|') === setupItems(s, house).map(mark).sort().join('|')
}
