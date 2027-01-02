import { additions, lights } from './kitchen'
import retail from './retail.json'

export type Kind =
  | 'culinary' | 'sofa' | 'corner' | 'armchair' | 'bed' | 'shelf' | 'cabinet' | 'table' | 'round' | 'desk' | 'chair' | 'stool'
  | 'rug' | 'roundrug' | 'lamp' | 'pendant' | 'plant' | 'tv' | 'monitor' | 'mirror' | 'picture'
  | 'fridge' | 'stove' | 'kitchen' | 'kitchensink' | 'upper' | 'hood' | 'washer' | 'tub' | 'shower' | 'wc' | 'basin' | 'vase' | 'block'
  | 'liftdesk' | 'screen' | 'mount' | 'slats' | 'panel' | 'lantern' | 'curtain' | 'canvas' | 'collect' | 'oven' | 'espresso' | 'wchung' | 'vanity' | 'glasspane' | 'walkin' | 'hooks' | 'roundmirror' | 'still' | 'speaker' | 'telescope'
  | 'dobson' | 'swing' | 'guitars' | 'vinyl' | 'cdplayer' | 'ps5' | 'grinder' | 'anna' | 'microwave' | 'dualFryer' | 'printer3d'
export type Category =
  | 'Canapele' | 'Paturi' | 'Depozitare' | 'Mese' | 'Scaune' | 'Bucătărie' | 'Baie' | 'Electronice' | 'Decor'
export const categories: Category[] = ['Canapele', 'Paturi', 'Depozitare', 'Mese', 'Scaune', 'Bucătărie', 'Baie', 'Electronice', 'Decor']

export interface Product {
  id: string; name: string; kind: Kind; cat: Category; type: string
  /** Outer size in millimetres. */
  w: number; d: number; h: number
  z?: number
  color: string
  brand?: string; url?: string
  note?: string
  seat?: number; seats?: number; arm?: number; leg?: number
  drawers?: number; doors?: number; shelves?: number
  short?: number; chaise?: number; left?: boolean
  slide?: boolean; mirror?: boolean; bed?: boolean
  /** File in public/models. The simple shape stands in until it has loaded. */
  model?: string
  thumbnail?: string
  /** The model is drawn mirrored left to right. */
  flip?: boolean
  /** Part of the shared picture shown on a monitor. */
  slice?: [number, number]
}
const palette: Record<string, string> = {
  white: '#f3f1ec', black: '#2b292a', coal: '#4a4a4e', sage: '#8b9480', sand: '#d8c9b5', oak: '#c8a273',
  brown: '#7b543f', blue: '#4a607e', gold: '#c99239', rust: '#a9583c', grey: '#a5a6a7', green: '#4d6353',
}
export const swatches = Object.values(palette)

type Row = [id: string, name: string, kind: Kind, cat: Category, type: string, w: number, d: number, h: number, color: string, extra?: Partial<Product>]
const rows: Row[] = [
  ['sofa-2', 'Canapea 2 locuri', 'sofa', 'Canapele', 'Canapea', 170, 90, 84, 'sand', { seats: 2 }],
  ['sofa-3', 'Canapea 3 locuri', 'sofa', 'Canapele', 'Canapea', 220, 95, 84, 'green', { seats: 3 }],
  ['corner-l', 'Colțar stânga', 'corner', 'Canapele', 'Colțar', 250, 165, 84, 'grey', { seats: 3, short: 950, left: true }],
  ['corner-r', 'Colțar dreapta', 'corner', 'Canapele', 'Colțar', 250, 165, 84, 'grey', { seats: 3, short: 950, left: false }],
  ['arm', 'Fotoliu', 'armchair', 'Canapele', 'Fotoliu', 82, 82, 84, 'sage', { seats: 1 }],
  ['sofa-low', 'Canapea joasă din in', 'sofa', 'Canapele', 'Canapea', 220, 95, 74, 'sand', { seats: 3, seat: 400, arm: 160, leg: 60 }],
  ['pouf', 'Puf', 'stool', 'Canapele', 'Puf', 55, 55, 42, 'rust'],
  ['bed-90', 'Pat 90', 'bed', 'Paturi', 'Pat', 100, 210, 95, 'oak'],
  ['bed-140', 'Pat 140', 'bed', 'Paturi', 'Pat', 150, 210, 95, 'oak'],
  ['bed-160', 'Pat 160', 'bed', 'Paturi', 'Pat', 170, 210, 95, 'oak'],
  ['bed-180', 'Pat 180', 'bed', 'Paturi', 'Pat', 190, 210, 95, 'sand'],
  ['bed-low', 'Pat jos 160', 'bed', 'Paturi', 'Pat', 176, 212, 78, 'oak'],
  ['night', 'Noptieră', 'cabinet', 'Paturi', 'Noptieră', 45, 38, 52, 'oak', { drawers: 2 }],
  ['shelf-80', 'Bibliotecă', 'shelf', 'Depozitare', 'Bibliotecă', 80, 28, 202, 'white', { shelves: 6 }],
  ['shelf-40', 'Etajeră îngustă', 'shelf', 'Depozitare', 'Bibliotecă', 40, 28, 202, 'oak', { shelves: 6 }],
  ['shelf-low', 'Etajeră joasă', 'shelf', 'Depozitare', 'Bibliotecă', 120, 35, 80, 'oak', { shelves: 2 }],
  ['wardrobe', 'Dulap 2 uși', 'cabinet', 'Depozitare', 'Dulap', 100, 60, 220, 'white', { doors: 2 }],
  ['wardrobe-3', 'Dulap 3 uși', 'cabinet', 'Depozitare', 'Dulap', 150, 60, 236, 'white', { doors: 3 }],
  ['dresser', 'Comodă', 'cabinet', 'Depozitare', 'Comodă', 120, 45, 80, 'oak', { drawers: 6 }],
  ['shoes', 'Pantofar', 'cabinet', 'Depozitare', 'Pantofar', 80, 25, 100, 'white', { drawers: 3 }],
  ['billy-80-oak', 'BILLY 80 × 237, stejar', 'shelf', 'Depozitare', 'Bibliotecă', 80, 28, 237, 'oak', { shelves: 6 }],
  ['l-media', 'Comodă TV suspendată · ratan', 'upper', 'Depozitare', 'Comodă TV', 220, 40, 34, 'oak', { z: 230, doors: 4 }],
  ['l-oval', 'Măsuță ovală · travertin', 'round', 'Mese', 'Măsuță', 110, 60, 38, 'sand'],
  ['l-organic', 'Măsuță organică · nuc', 'round', 'Mese', 'Măsuță', 110, 64, 38, 'brown'],
  ['l-nest', 'Măsuțe duo · stejar', 'round', 'Mese', 'Măsuță', 104, 60, 40, 'oak'],
  ['l-wool', 'Covor din lână', 'rug', 'Decor', 'Covor', 200, 280, 1.5, 'sand'],
  ['l-vintage', 'Covor persan vintage', 'rug', 'Decor', 'Covor', 200, 280, 1.5, 'sand'],
  ['l-geo', 'Covor geometric', 'rug', 'Decor', 'Covor', 200, 280, 1.5, 'sand'],
  ['l-olive', 'Măslin de interior', 'plant', 'Decor', 'Plantă', 70, 70, 165, 'green'],
  ['l-monstera', 'Monstera', 'plant', 'Decor', 'Plantă', 80, 80, 120, 'green'],
  ['l-arc', 'Lampadar arc · alamă', 'lamp', 'Decor', 'Lampă', 90, 38, 185, 'gold'],
  ['l-art', 'Tablou abstract · Dune', 'picture', 'Decor', 'Tablou', 140, 3, 85, 'oak', { z: 1180 }],
  ['l-sheer', 'Perdea de voal', 'curtain', 'Decor', 'Draperie', 110, 10, 250, 'white'],
  ['media-low', 'Comodă TV joasă 200', 'cabinet', 'Depozitare', 'Comodă TV', 200, 40, 38, 'oak', { doors: 4 }],
  ['media-hung', 'Comodă suspendată 120', 'upper', 'Depozitare', 'Comodă TV', 120, 36, 34, 'oak', { z: 280, doors: 2 }],
  ['collect', 'Raft cu ediții de colecție', 'collect', 'Depozitare', 'Raft', 160, 32, 42, 'oak', { z: 1620 }],
  ['media', 'Comodă TV', 'cabinet', 'Depozitare', 'Comodă TV', 160, 40, 48, 'oak', { doors: 3 }],
  ['dining', 'Masă de dining', 'table', 'Mese', 'Masă', 140, 80, 75, 'oak'],
  ['dining-s', 'Masă mică', 'table', 'Mese', 'Masă', 110, 68, 75, 'white'],
  ['dining-r', 'Masă rotundă', 'round', 'Mese', 'Masă', 90, 90, 75, 'white'],
  ['coffee', 'Măsuță de cafea', 'table', 'Mese', 'Măsuță', 100, 55, 40, 'oak'],
  ['coffee-r', 'Măsuță rotundă', 'round', 'Mese', 'Măsuță', 75, 75, 40, 'oak'],
  ['desk', 'Birou 120', 'desk', 'Mese', 'Birou', 120, 60, 74, 'oak'],
  ['desk-l', 'Birou 160', 'desk', 'Mese', 'Birou', 160, 75, 74, 'white', { drawers: 3 }],
  ['desk-lift', 'Birou reglabil 160', 'liftdesk', 'Mese', 'Birou', 160, 80, 73, 'oak'],
  ['console', 'Consolă hol', 'table', 'Mese', 'Consolă', 100, 32, 80, 'oak'],
  ['chair', 'Scaun', 'chair', 'Scaune', 'Scaun', 46, 52, 84, 'oak'],
  ['office', 'Scaun de birou', 'chair', 'Scaune', 'Scaun', 62, 62, 110, 'coal'],
  ['stool', 'Taburet', 'stool', 'Scaune', 'Taburet', 36, 36, 45, 'oak'],
  ['bench', 'Bancă', 'table', 'Scaune', 'Bancă', 110, 36, 45, 'oak'],
  ['k-base', 'Corp inferior', 'kitchen', 'Bucătărie', 'Corp', 60, 60, 90, 'white', { doors: 1 }],
  ['k-drawers', 'Corp cu sertare', 'kitchen', 'Bucătărie', 'Corp', 60, 60, 90, 'white', { drawers: 3 }],
  ['k-sink', 'Corp cu chiuvetă', 'kitchensink', 'Bucătărie', 'Chiuvetă', 80, 60, 90, 'white', { doors: 2 }],
  ['k-stove', 'Aragaz', 'stove', 'Bucătărie', 'Aragaz', 60, 60, 88, 'grey'],
  ['k-dish', 'Mașină de vase încorporată', 'kitchen', 'Bucătărie', 'Electrocasnice', 60, 60, 90, 'white', { doors: 1 }],
  ['k-oven', 'Cuptor și plită cu inducție', 'oven', 'Bucătărie', 'Electrocasnice', 60, 60, 90, 'white'],
  ['k-splash', 'Placaj deasupra blatului', 'panel', 'Bucătărie', 'Placaj', 250, 1.5, 54, 'sand', { z: 905 }],
  ['k-hood-in', 'Corp cu hotă integrată', 'upper', 'Bucătărie', 'Hotă', 60, 35, 70, 'white', { z: 1450, doors: 1 }],
  ['espresso', 'Espressor', 'espresso', 'Bucătărie', 'Electrocasnice', 28, 36, 38, 'grey', { z: 900 }],
  ['k-upper', 'Corp suspendat', 'upper', 'Bucătărie', 'Corp', 60, 35, 70, 'white', { z: 1450, doors: 1 }],
  ['k-hood', 'Hotă', 'hood', 'Bucătărie', 'Hotă', 60, 48, 60, 'grey', { z: 1550 }],
  ['k-tall', 'Corp înalt', 'cabinet', 'Bucătărie', 'Corp', 60, 60, 220, 'white', { doors: 2 }],
  ['fridge', 'Frigider', 'fridge', 'Bucătărie', 'Frigider', 60, 65, 186, 'grey'],
  ['dishwasher', 'Mașină de spălat vase', 'washer', 'Bucătărie', 'Electrocasnice', 60, 60, 85, 'white'],
  ['tub', 'Cadă', 'tub', 'Baie', 'Cadă', 160, 70, 58, 'white'],
  ['shower', 'Cabină de duș', 'shower', 'Baie', 'Duș', 90, 90, 200, 'white'],
  ['wc', 'Vas WC', 'wc', 'Baie', 'WC', 37, 65, 80, 'white'],
  ['basin', 'Lavoar cu mască', 'basin', 'Baie', 'Lavoar', 60, 46, 86, 'white', { doors: 2 }],
  ['vanity', 'Lavoar suspendat cu bol', 'vanity', 'Baie', 'Lavoar', 60, 45, 82, 'oak'],
  ['wc-hung', 'Vas WC suspendat', 'wchung', 'Baie', 'WC', 36, 54, 108, 'white'],
  ['walk-in', 'Duș walk-in 160 × 80', 'walkin', 'Baie', 'Duș', 160, 80, 205, 'white'],
  ['bath-glass', 'Paravan de cadă', 'glasspane', 'Baie', 'Duș', 80, 1, 145, 'white', { z: 580 }],
  ['washer', 'Mașină de spălat', 'washer', 'Baie', 'Electrocasnice', 60, 60, 85, 'white'],
  ['tv-55', 'Televizor 55″', 'tv', 'Electronice', 'TV', 123, 6, 71, 'black', { z: 900 }],
  ['tv-65', 'Televizor 65″', 'tv', 'Electronice', 'TV', 145, 6, 83, 'black', { z: 850 }],
  ['tv-77', 'Televizor 77″', 'tv', 'Electronice', 'TV', 172, 5, 99, 'black', { z: 700 }],
  ['monitor-l', 'Monitor 27″ stânga', 'screen', 'Electronice', 'Monitor', 61, 7, 36, 'black', { z: 870, slice: [0, 1 / 3] }],
  ['monitor-c', 'Monitor 27″ centru', 'screen', 'Electronice', 'Monitor', 61, 7, 36, 'black', { z: 870, slice: [1 / 3, 2 / 3] }],
  ['monitor-r', 'Monitor 27″ dreapta', 'screen', 'Electronice', 'Monitor', 61, 7, 36, 'black', { z: 870, slice: [2 / 3, 1] }],
  ['mount', 'Suport pentru 3 monitoare', 'mount', 'Electronice', 'Monitor', 110, 8, 46, 'black', { z: 730 }],
  ['monitor', 'Monitor 27″', 'monitor', 'Electronice', 'Monitor', 61, 20, 50, 'black', { z: 740 }],
  ['rug', 'Covor 160 × 230', 'rug', 'Decor', 'Covor', 160, 230, 1, 'sand'],
  ['rug-l', 'Covor 200 × 300', 'rug', 'Decor', 'Covor', 200, 300, 1, 'grey'],
  ['rug-r', 'Covor rotund', 'roundrug', 'Decor', 'Covor', 160, 160, 1, 'rust'],
  ['runner', 'Traversă', 'rug', 'Decor', 'Covor', 70, 200, 1, 'blue'],
  ['lamp', 'Lampadar', 'lamp', 'Decor', 'Lampă', 42, 42, 155, 'black'],
  ['pendant', 'Lustră', 'pendant', 'Decor', 'Lampă', 45, 45, 80, 'black', { z: 1800 }],
  ['lantern', 'Lampion de hârtie', 'lantern', 'Decor', 'Lampă', 50, 50, 80, 'sand', { z: 1800 }],
  ['lantern-f', 'Lampion de podea', 'lantern', 'Decor', 'Lampă', 38, 38, 48, 'sand'],
  ['slats', 'Riflaj de lemn', 'slats', 'Decor', 'Panou', 180, 3, 240, 'oak'],
  ['hooks', 'Panou cuier', 'hooks', 'Decor', 'Cuier', 100, 7, 130, 'oak', { z: 650 }],
  ['mirror-r', 'Oglindă rotundă', 'roundmirror', 'Decor', 'Oglindă', 70, 3, 70, 'oak', { z: 1200 }],
  ['canvas', 'Tablou lat 140', 'canvas', 'Decor', 'Tablou', 140, 3, 56, 'blue', { z: 1350 }],
  ['curtain', 'Draperie de in', 'curtain', 'Decor', 'Draperie', 38, 10, 250, 'sand'],
  ['plant', 'Plantă mare', 'plant', 'Decor', 'Plantă', 60, 60, 130, 'green'],
  ['plant-s', 'Plantă mică', 'plant', 'Decor', 'Plantă', 35, 35, 30, 'green'],
  ['mirror', 'Oglindă', 'mirror', 'Decor', 'Oglindă', 60, 3, 160, 'oak', { z: 300 }],
  ['still-kitchen', 'Tocătoare, ulei și borcane', 'still', 'Bucătărie', 'Decor', 52, 14, 34, 'oak', { z: 900 }],
  ['still-tray', 'Tavă cu căni și ramuri', 'still', 'Decor', 'Decor', 38, 30, 34, 'oak', { z: 400 }],
  ['still-books', 'Cărți, bol și plantă', 'still', 'Decor', 'Decor', 42, 22, 24, 'oak', { z: 400 }],
  ['still-bath', 'Prosoape împăturite', 'still', 'Baie', 'Decor', 34, 24, 19, 'sand', { z: 0 }],
  ['speaker-solo', 'Boxă de studio fără suport', 'speaker', 'Electronice', 'Boxă', 25.4, 33, 40, 'black'],
  ['speaker', 'Boxă de studio pe măsuță', 'speaker', 'Electronice', 'Boxă', 40, 40, 95, 'black'],
  ['telescope', 'Telescop Dobson', 'telescope', 'Decor', 'Telescop', 48, 60, 120, 'blue'],
  ['picture', 'Tablou', 'picture', 'Decor', 'Tablou', 70, 3, 50, 'blue', { z: 1400 }],
  ['block', 'Obiect personalizat', 'block', 'Decor', 'Personalizat', 60, 60, 60, 'grey'],
]
/** Pieces with a detailed product model. Sizes are the model's own. */
const modelled: Product[] = ([
  ['m-friheten', 'FRIHETEN colțar extensibil', 'corner', 'Canapele', 'Colțar', 230, 151, 86, 'grey', '29517045', { seats: 3, short: 800, left: true }],
  ['m-friheten-r', 'FRIHETEN, șezlong pe dreapta', 'corner', 'Canapele', 'Colțar', 230, 151, 86, 'grey', '29517045', { seats: 3, short: 800, left: false, flip: true }],
  ['m-bed', 'Pat cu cadru închis', 'bed', 'Paturi', 'Pat', 175, 210, 100, 'black', '70404804'],
  ['m-chair', 'Scaun de lemn', 'chair', 'Scaune', 'Scaun', 46, 51, 80, 'oak', '00457235'],
  ['m-folding', 'Scaun pliant', 'chair', 'Scaune', 'Scaun', 39, 45, 78, 'brown', '90095428'],
  ['m-office', 'Scaun ergonomic', 'chair', 'Scaune', 'Scaun', 69, 65, 124, 'black', '80510639'],
  ['m-desk', 'Birou 200 cu sertare', 'desk', 'Mese', 'Birou', 200, 60, 73, 'white', '59417619', { drawers: 5 }],
  ['m-table', 'Masă pliantă', 'table', 'Mese', 'Masă', 100, 54, 71, 'brown', '00469021'],
  ['m-fjallbo', 'FJÄLLBO comodă TV', 'cabinet', 'Depozitare', 'Comodă TV', 150, 36, 54, 'black', '90339290'],
  ['m-billy-40', 'BILLY 40 × 202', 'shelf', 'Depozitare', 'Bibliotecă', 40, 28, 202, 'white', ''],
  ['m-billy-oak', 'BILLY 40 × 237', 'shelf', 'Depozitare', 'Bibliotecă', 40, 28, 237, 'oak', ''],
  ['m-billy-doors', 'BILLY cu uși 80 × 237', 'shelf', 'Depozitare', 'Bibliotecă', 80, 30, 237, 'white', '89483368'],
  ['m-shelf-60', 'Etajeră 60 × 180', 'shelf', 'Depozitare', 'Bibliotecă', 60, 24, 180, 'white', ''],
  ['m-plant', 'Plantă artificială', 'plant', 'Decor', 'Plantă', 70, 82, 80, 'green', '70600862'],
  ['m-vase', 'Vază de sticlă', 'vase', 'Decor', 'Vază', 24, 24, 20, 'rust', '90590490'],
] as [string, string, Kind, Category, string, number, number, number, string, string, Partial<Product>?][])
  .map(([id, name, kind, cat, type, w, d, h, color, model, extra]) => ({ id, name, kind, cat, type, w: w * 10, d: d * 10, h: h * 10, color: palette[color], brand: 'IKEA', model: model || undefined, ...extra }))

const generic: Product[] = rows.map(([id, name, kind, cat, type, w, d, h, color, extra]) =>
  ({ id, name, kind, cat, type, w: w * 10, d: d * 10, h: h * 10, color: palette[color], ...extra }))

const kinds: Record<string, [Kind, Category]> = {
  Bibliotecă: ['shelf', 'Depozitare'], Comodă: ['cabinet', 'Depozitare'], Noptieră: ['cabinet', 'Paturi'],
  Dulap: ['cabinet', 'Depozitare'], Fotoliu: ['armchair', 'Canapele'], Birou: ['desk', 'Mese'],
  'Comodă TV': ['cabinet', 'Depozitare'], Canapea: ['sofa', 'Canapele'], Colțar: ['corner', 'Canapele'],
}
interface Raw {
  id: string; name: string; type: string; url: string; w: number; d: number; h: number; color: string
  shelves?: number; drawers?: number; doors?: number; seat?: number; leg?: number; arm?: number
  bed?: boolean | number; slide?: boolean | number; mirror?: boolean | number; places?: number; short?: number; left?: boolean
}
const mm = (v?: number) => (v === undefined ? undefined : Math.round(v * 10))
const branded: Product[] = (retail as Raw[]).map((r) => {
  const [kind, cat] = kinds[r.type]
  return {
    id: r.id, name: r.name, type: r.type, kind, cat, url: r.url, brand: r.id.startsWith('i-') ? 'IKEA' : 'JYSK',
    w: mm(r.w)!, d: mm(r.d)!, h: mm(r.h)!, color: palette[r.color] ?? palette.grey,
    seats: kind === 'armchair' ? 1 : r.places ?? Math.max(2, Math.round(r.w / 80)),
    seat: mm(r.seat), arm: mm(r.arm), leg: mm(r.leg), drawers: r.drawers, doors: r.doors, shelves: r.shelves,
    short: mm(r.short), left: r.left, slide: !!r.slide, mirror: !!r.mirror, bed: !!r.bed,
  }
})
/** These drawings have their own millimetre coordinates. Keep the rack and chair resizable. */
export const equipment: Product[] = [
  { id: 'samsung-ms23', name: 'Cuptor cu microunde MS23K3513AK', kind: 'microwave', cat: 'Bucătărie', type: 'Microunde 23 L', brand: 'Samsung', w: 489, d: 374, h: 275, z: 900, color: '#222328', url: 'https://www.samsung.com/ro/microwave-ovens/solo/mwo-ms23k3513akol/' },
  { id: 'masterpro-dual', name: 'Air fryer dublu', kind: 'dualFryer', cat: 'Bucătărie', type: 'Friteuză cu aer cald două coșuri', brand: 'MasterPRO', w: 384, d: 374, h: 308, z: 900, color: '#202125', note: 'Dimensiuni estimate pentru varianta cu două coșuri. Verifică și locul pentru scoaterea sertarelor.' },
  { id: 'bambu-a1', name: 'Imprimantă 3D A1', kind: 'printer3d', cat: 'Electronice', type: 'Printer Bambu Lab A1', brand: 'Bambu Lab', w: 385, d: 410, h: 430, z: 750, color: '#d8d9d9', note: 'Gabarit static, fără AMS Lite. Lasă loc pentru cursa patului de imprimare, cablul din spate și bobină.' },

  { id: 'skywatcher-200p', name: 'SkyWatcher Classic 200P', kind: 'dobson', cat: 'Decor', type: 'Telescop Dobson', brand: 'Sky-Watcher', note: 'Baza și înălțimea totală sunt estimate cu tubul vertical.', w: 520, d: 520, h: 1250, color: palette.white },
  { id: 'swing-egg', name: 'Leagăn de curte cu suport', kind: 'swing', cat: 'Scaune', type: 'Fotoliu suspendat ou balcon grădină', w: 1050, d: 1050, h: 2000, color: '#efe0c8' },
  { id: 'guitars-4', name: 'Stativ cu 4 chitare', kind: 'guitars', cat: 'Decor', type: '3 acustice și 1 electrică', w: 900, d: 510, h: 1120, color: '#92372e' },
  { id: 'at-lp120', name: 'AT-LP120-USB', kind: 'vinyl', cat: 'Electronice', type: 'Pick-up vinil player platan', brand: 'Audio-Technica', w: 450, d: 352, h: 157, z: 540, color: '#bfc1c2', url: 'https://docs.audio-technica.com/us/p52120_01_at_lp120_usb_om.pdf' },
  { id: 'sony-xe370', name: 'CD player CDP-XE370', kind: 'cdplayer', cat: 'Electronice', type: 'Audio', brand: 'Sony', w: 430, d: 290, h: 95, z: 540, color: palette.black },
  { id: 'ps5', name: 'PlayStation 5 · PS5 cu disc', kind: 'ps5', cat: 'Electronice', type: 'Consolă verticală', brand: 'Sony', w: 104, d: 260, h: 390, color: palette.white, url: 'https://blog.playstation.com/2020/11/09/ps5-the-ultimate-faq/' },
  { id: 'df64', name: 'Râșniță DF64 Gen 2', kind: 'grinder', cat: 'Bucătărie', type: 'Cafea espresso', brand: 'DF64', w: 130, d: 225, h: 300, z: 900, color: palette.black, url: 'https://dfgrinders.com/products/df64-coffee-grinder' },
  { id: 'lelit-anna', name: 'Espressor Anna PL41TEM', kind: 'anna', cat: 'Bucătărie', type: 'Cafea espresso', brand: 'Lelit', w: 230, d: 380, h: 340, z: 900, color: '#c9cacc', url: 'https://www.lelit.com/product/anna-pl41tem/' },
]
/** Appliances the owner already has. */
const owned: Product[] = [{ id: 'washer-lg', name: 'LG F4DV709S1E', kind: 'washer', cat: 'Baie', type: 'Electrocasnice', w: 600, d: 565, h: 850, color: palette.white, brand: 'LG', url: 'https://www.lg.com/ro/masini-de-spalat/lg-f4dv709s1e' }]
export const products: Product[] = [...owned, ...equipment, ...modelled, ...generic, ...additions, ...branded]
const byId = new Map(products.map((p) => [p.id, p]))
export const customId = (id: string) => /^custom-[a-z0-9-]{8,60}$/.test(id)
export function customProduct(id:string, name:string, w:number, d:number, h:number):Product {
  return {id, name, model:id, kind:'block', cat:'Decor', type:'GLB', color:'#b6adca', w,d,h}
}
const custom = new Map<string,Product>()
export function registerModels(models:Product[]) {
  custom.clear()
  for (const p of models) if (customId(p.id)) custom.set(p.id,p)
}
// Keep the saved dimensions even while offline or before the library has loaded.
export const productById = (id: string) => byId.get(id) ?? custom.get(id) ??
  (customId(id) ? customProduct(id,'Obiect GLB',500,500,500) : undefined)
export const isFlat = (p: Product) => p.id === 'k-jute' || p.kind === 'rug' || p.kind === 'roundrug'
/** Kinds that belong in the middle of a room instead of against a wall. */
export const isFree = (p: Product) =>
  isFlat(p) || lights.includes(p.id) || ['k-island','k-bar'].includes(p.id) || ['round', 'pendant', 'lantern'].includes(p.kind) || ['Masă', 'Măsuță'].includes(p.type)

/** Footprint rectangles relative to the centre. Corner sofas are L-shaped. */
export function footprint(p: Product, w = p.w, d = p.d) {
  if (p.kind !== 'corner' || !p.short) return [{ x: -w / 2, y: -d / 2, w, d }]
  const chaise = chaiseWidth(p, w)
  return [
    { x: -w / 2, y: -d / 2, w, d: p.short },
    { x: p.left ? -w / 2 : w / 2 - chaise, y: -d / 2 + p.short, w: chaise, d: d - p.short },
  ]
}
export function chaiseWidth(p: Product, w = p.w) {
  const arm = p.arm ?? 150, seats = Math.max(2, p.seats ?? 3)
  return Math.round(arm + (w - arm * 2) / seats)
}
