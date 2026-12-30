import type { Source } from './types'

interface Dim { label: string; group: string; mm: number; source: Source; note?: string }
const d = (group: string, label: string, mm: number, source: Source = 'schita', note?: string): Dim =>
  ({ group, label, mm, source, note })

/**
 * Dimensions read from the original "L17" drawing. This is the only place where
 * the apartment's numbers live; every wall, label and 3D mesh is derived from it.
 */
export const sketch = {
  livingW: d('Camera de zi', 'Lățime', 3400),
  livingD: d('Camera de zi', 'Adâncime', 5350),
  livDoorY: d('Camera de zi', 'Colț nord → ușa spre hol', 2100),
  livDoorW: d('Camera de zi', 'Ușa spre hol', 900),
  livWinL: d('Camera de zi', 'Perete stânga ferestrei', 420),
  livWinW: d('Camera de zi', 'Gol spre balcon, fereastră + ușă', 2400),
  balconyDoorW: d('Camera de zi', 'Din care ușa de balcon', 800, 'estimat', 'Nu apare pe schiță.'),

  bedroomW: d('Dormitor', 'Lățime', 3400),
  bedDoorW: d('Dormitor', 'Ușă', 900),
  bedWinL: d('Dormitor', 'Perete stânga ferestrei', 890),
  bedWinW: d('Dormitor', 'Fereastră', 1600),

  kitchenD: d('Bucătărie', 'Adâncime', 2940),
  kitDoorX: d('Bucătărie', 'Perete stânga ușii', 550),
  kitDoorW: d('Bucătărie', 'Ușă', 800),
  kitWinL: d('Bucătărie', 'Perete stânga ferestrei', 720),
  kitWinW: d('Bucătărie', 'Fereastră', 1200),

  bathW: d('Baie', 'Lățime', 2260),
  bathD: d('Baie', 'Adâncime', 1600),
  bathZoneD: d('Baie', 'Adâncime cu ghenă', 1835),
  bathDoorY: d('Baie', 'Colț nord → ușă', 250, 'estimat', 'Fără cotă pe schiță, citit de pe desen.'),
  bathDoorW: d('Baie', 'Ușă', 700),

  hallW: d('Hol și debarale', 'Lățime hol', 1480),
  hallD: d('Hol și debarale', 'Adâncime hol', 3640),
  closetW: d('Hol și debarale', 'Lățime debarale', 650),
  closetAxis: d('Hol și debarale', 'Axul peretelui dintre debarale', 1820),
  closetDoorW: d('Hol și debarale', 'Uși debarale', 700),
  entryX: d('Hol și debarale', 'Perete stânga ușii de intrare', 380, 'estimat', 'Fără cotă pe schiță, citit de pe desen.'),
  entryW: d('Hol și debarale', 'Ușa de intrare', 900),
  passDoorY: d('Hol și debarale', 'Degajament: colț → ușa spre living', 800, 'estimat', 'Fără cotă pe schiță, citit de pe desen.'),
  passDoorW: d('Hol și debarale', 'Ușa degajament → living', 900),

  balconyD: d('Balcon', 'Adâncime', 1300),
  balconyW: d('Balcon', 'Lățime', 3400, 'dedus', 'Schița îl desenează mai lung. În realitate e cât camera de zi.'),
  railH: d('Balcon', 'Înălțime parapet sub geam', 1000, 'estimat', 'Lipsește de pe schiță.'),

  ceiling: d('Înălțimi', 'Podea → tavan', 2600, 'estimat', 'Lipsește de pe schiță. Merită măsurată.'),
  doorH: d('Înălțimi', 'Uși', 2100),
  winH: d('Înălțimi', 'Ferestre', 1300),
  sill: d('Înălțimi', 'Podea → pervaz', 800, 'dedus', 'Dedus: 210 − 130 cm.'),

  wallTop: d('Grosimi pereți', 'Nord (intrare)', 180),
  wallLeft: d('Grosimi pereți', 'Vest', 160),
  wallMid: d('Grosimi pereți', 'Între camere', 140),
  wallRight: d('Grosimi pereți', 'Est', 140),
  wallThin: d('Grosimi pereți', 'Despărțitori', 70),
  wallFacade: d('Grosimi pereți', 'Fațadă', 250),
  panel: d('Grosimi pereți', 'Panou cabină baie', 10, 'dedus', 'Dedus: 340 − 226 − 113 cm.'),
} satisfies Record<string, Dim>

export type SketchKey = keyof typeof sketch
export const sketchKeys = Object.keys(sketch) as SketchKey[]
export const sketchDim = (key: SketchKey): Dim => sketch[key]
