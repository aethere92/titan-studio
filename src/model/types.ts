/** All lengths are integer millimetres. Plan axes: x → right, y → down (towards the balcony). z is height. */
export type RoomId =
  | 'dormitor' | 'living' | 'bucatarie' | 'baie' | 'hol'
  | 'degajament' | 'debara1' | 'debara2' | 'balcon'
export type Side = 'n' | 'e' | 's' | 'w'
export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; d: number }
export interface Room extends Rect { id: RoomId; name: string }

export interface Opening {
  id: string
  kind: 'door' | 'window' | 'balconyDoor'
  /** Absolute position along the wall's axis. */
  start: number
  width: number
  sill: number
  head: number
  hinge?: 'start' | 'end'
  /** Direction the leaf opens, across the wall. */
  swing?: 1 | -1
}
export interface Wall extends Rect {
  id: string
  axis: 'x' | 'y'
  kind: 'exterior' | 'interior' | 'panel'
  openings: Opening[]
}
export interface Solid extends Rect { id: string; kind: 'column' | 'shaft' }
export interface Box3 extends Rect { z0: number; z1: number }

export interface House {
  p: Params
  rooms: Room[]
  walls: Wall[]
  solids: Solid[]
  bounds: Rect
  ceiling: number
}

export type Source = 'schita' | 'dedus' | 'estimat' | 'masurat'
export type Params = Record<ParamKey, number>
export type ParamKey = import('./sketch').SketchKey
export type Overrides = Partial<Params>

export interface Item {
  id: string
  product: string
  /** Centre of the footprint. */
  x: number
  y: number
  /** Elevation of the base above the floor. */
  z: number
  /** Clockwise degrees in plan. At 0 the back faces up (north). */
  rot: number
  w: number
  d: number
  h: number
  living?: import('../catalog/living').Living
  kitchen?: import('../catalog/kitchen').Kitchen
  color?: string
  owned?: boolean
  locked?: boolean
  label?: string
  groupLabel?: string
  group?: string
  hidden?: boolean
}
/** `sides` overrides the room colour on individual walls. */
export interface Finish { floor: string; walls: string; sides?: Partial<Record<Side, string>> }
export type Surface = 'floor' | 'walls' | Side
export type Finishes = Record<RoomId, Finish>
export interface Design { house: Overrides; items: Item[]; finishes: Finishes }
