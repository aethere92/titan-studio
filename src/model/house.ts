import { sketch, sketchKeys } from './sketch'
import type { Box3, House, Opening, Overrides, Params, Room, RoomId, Side, Wall } from './types'

const cache = new WeakMap<Overrides, House>()
export function getHouse(o: Overrides): House {
  let h = cache.get(o)
  if (!h) cache.set(o, (h = buildHouse(o)))
  return h
}

/** Origin: inner north-west corner of the bathroom. */
export function buildHouse(overrides: Overrides = {}): House {
  const p = Object.fromEntries(sketchKeys.map((k) => [k, overrides[k] ?? sketch[k].mm])) as Params
  const livX = p.bedroomW + p.wallMid
  const livR = livX + p.livingW
  const hallX = livR + p.wallMid
  const closetX = hallX + p.hallW + p.wallThin
  const right = closetX + p.closetW
  const bedY = p.bathZoneD + p.wallThin
  const facadeY = p.livingD
  const balY = facadeY + p.wallFacade
  const south = balY + p.balconyD
  const kitY = p.hallD + p.wallThin
  const kitFacadeY = kitY + p.kitchenD
  const kitS = kitFacadeY + p.wallFacade
  const c1 = p.closetAxis - p.wallThin / 2
  const c2 = p.closetAxis + p.wallThin / 2

  const rooms: Room[] = [
    { id: 'living', name: 'Camera de zi', x: livX, y: 0, w: p.livingW, d: p.livingD },
    { id: 'dormitor', name: 'Dormitor', x: 0, y: bedY, w: p.bedroomW, d: facadeY - bedY },
    { id: 'bucatarie', name: 'Bucătărie', x: hallX, y: kitY, w: right - hallX, d: p.kitchenD },
    { id: 'baie', name: 'Baie', x: 0, y: 0, w: p.bathW, d: p.bathD },
    { id: 'hol', name: 'Hol', x: hallX, y: 0, w: p.hallW, d: p.hallD },
    { id: 'degajament', name: 'Degajament', x: p.bathW + p.panel, y: 0, w: p.bedroomW - p.bathW - p.panel, d: p.bathZoneD },
    { id: 'debara1', name: 'Debara nord', x: closetX, y: 0, w: p.closetW, d: c1 },
    { id: 'debara2', name: 'Debara sud', x: closetX, y: c2, w: p.closetW, d: p.hallD - c2 },
    { id: 'balcon', name: 'Balcon', x: livX, y: balY, w: p.balconyW, d: p.balconyD },
  ]

  const door = (id: string, start: number, width: number, hinge: 'start' | 'end', swing: 1 | -1): Opening =>
    ({ id, kind: 'door', start, width, sill: 0, head: p.doorH, hinge, swing })
  const windowAt = (id: string, start: number, width: number): Opening =>
    ({ id, kind: 'window', start, width, sill: p.sill, head: p.sill + p.winH })
  const bd = Math.min(p.balconyDoorW, p.livWinW - 300)
  const livWin = livX + p.livWinL
  const livOpenings = bd > 0
    ? [windowAt('f-living', livWin, p.livWinW - bd),
       { ...door('u-balcon', livWin + p.livWinW - bd, bd, 'end', -1), kind: 'balconyDoor' as const, head: p.sill + p.winH }]
    : [windowAt('f-living', livWin, p.livWinW)]
  const wall = (id: string, kind: Wall['kind'], x: number, y: number, w: number, d: number, openings: Opening[] = []): Wall =>
    ({ id, kind, x, y, w, d, axis: w >= d ? 'x' : 'y', openings })

  const walls: Wall[] = [
    wall('nord', 'exterior', -p.wallLeft, -p.wallTop, right + p.wallRight + p.wallLeft, p.wallTop,
      [door('u-intrare', hallX + p.entryX, p.entryW, 'end', 1)]),
    wall('vest', 'exterior', -p.wallLeft, 0, p.wallLeft, balY),
    wall('est', 'exterior', right, 0, p.wallRight, kitS),
    wall('dormitor-living', 'interior', p.bedroomW, 0, p.wallMid, balY,
      [door('u-degajament', p.passDoorY, p.passDoorW, 'start', 1)]),
    wall('living-hol', 'interior', livR, 0, p.wallMid, kitS,
      [door('u-living', p.livDoorY, p.livDoorW, 'start', -1)]),
    wall('baie-dormitor', 'interior', 0, p.bathZoneD, p.bedroomW, p.wallThin,
      [door('u-dormitor', p.bedroomW - p.bedDoorW, p.bedDoorW, 'end', 1)]),
    wall('baie-est', 'panel', p.bathW, 0, p.panel, p.bathZoneD,
      [door('u-baie', p.bathDoorY, p.bathDoorW, 'start', -1)]),
    wall('baie-sud', 'panel', 0, p.bathD, p.bathW, p.panel),
    wall('debarale', 'interior', closetX - p.wallThin, 0, p.wallThin, p.hallD, [
      door('u-debara1', c1 - p.closetDoorW, p.closetDoorW, 'start', -1),
      door('u-debara2', c2, p.closetDoorW, 'end', -1),
    ]),
    wall('intre-debarale', 'interior', closetX, c1, p.closetW, p.wallThin),
    wall('hol-bucatarie', 'interior', hallX, p.hallD, right - hallX, p.wallThin,
      [door('u-bucatarie', hallX + p.kitDoorX, p.kitDoorW, 'end', 1)]),
    wall('fatada-dormitor', 'exterior', 0, facadeY, p.bedroomW, p.wallFacade,
      [windowAt('f-dormitor', p.bedWinL, p.bedWinW)]),
    wall('fatada-living', 'exterior', livX, facadeY, p.livingW, p.wallFacade, livOpenings),
    wall('fatada-bucatarie', 'exterior', hallX, kitFacadeY, right - hallX, p.wallFacade,
      [windowAt('f-bucatarie', hallX + p.kitWinL, p.kitWinW)]),
    // Keep the full clear balcony depth. Four glazed bays sit outside the finished floor.
    wall('balcon-sud', 'exterior', livX - 30, south, p.balconyW + 30, 70, [{
      ...windowAt('f-balcon', livX, p.balconyW),
      sill: Math.max(100, Math.min(p.railH, p.ceiling - 250)), head: p.ceiling - 50,
    }]),
    wall('balcon-vest', 'panel', livX - 30, balY, 30, p.balconyD),
    // On the other side the balcony ends at the kitchen wall, unless it is measured shorter.
    ...(p.balconyW < p.livingW
      ? [wall('balcon-est', 'panel', livX + p.balconyW, balY, Math.min(30, p.livingW - p.balconyW), p.balconyD + 70)]
      : south + 70 > kitS ? [wall('balcon-est', 'panel', livX + p.balconyW, kitS, 30, south + 70 - kitS)] : []),
  ]
  const shaftY = p.bathD + p.panel
  return {
    p, rooms, walls, ceiling: p.ceiling,
    solids: [
      // Structural columns are 30 × 30 cm on the drawing.
      { id: 'stalp-1', kind: 'column', x: livX - 300, y: balY - 300, w: 300, d: 300 },
      { id: 'stalp-2', kind: 'column', x: livR - 40, y: kitS - 300, w: 300, d: 300 },
      { id: 'stalp-3', kind: 'column', x: right - 80, y: kitS - 300, w: 300, d: 300 },
      { id: 'ghena-baie', kind: 'shaft', x: 0, y: shaftY, w: p.bathW, d: p.bathZoneD - shaftY },
      { id: 'ghena-debara', kind: 'shaft', x: right - 420, y: 0, w: 420, d: 220 },
    ],
    bounds: { x: -p.wallLeft, y: -p.wallTop, w: right + p.wallRight + p.wallLeft, d: Math.max(south + 70, kitS) + p.wallTop },
  }
}

/** Solid parts of a wall: between openings, under windows and above every opening. */
export function wallPieces(wall: Wall, ceiling: number): Box3[] {
  const out: Box3[] = []
  const from = wall.axis === 'x' ? wall.x : wall.y
  const to = from + (wall.axis === 'x' ? wall.w : wall.d)
  const add = (a: number, b: number, z0: number, z1: number) => {
    if (b - a < 1 || z1 - z0 < 1) return
    out.push(wall.axis === 'x'
      ? { x: a, y: wall.y, w: b - a, d: wall.d, z0, z1 }
      : { x: wall.x, y: a, w: wall.w, d: b - a, z0, z1 })
  }
  let at = from
  for (const o of [...wall.openings].sort((a, b) => a.start - b.start)) {
    add(at, o.start, 0, ceiling)
    add(o.start, o.start + o.width, 0, o.sill)
    add(o.start, o.start + o.width, o.head, ceiling)
    at = o.start + o.width
  }
  add(at, to, 0, ceiling)
  return out
}

export function openingRect(w: Wall, o: Opening) {
  return w.axis === 'x'
    ? { x: o.start, y: w.y, w: o.width, d: w.d }
    : { x: w.x, y: o.start, w: w.w, d: o.width }
}

export interface Face { room: RoomId; side: Side; wall: string; box: Box3 }
/** Thin visible faces of the walls around a room, so each room can be painted on its own. */
export function roomFaces(house: House, room: Room, t = 4): Face[] {
  const out: Face[] = []
  for (const w of house.walls) {
    const side: Side | null =
      w.axis === 'x'
        ? near(w.y + w.d, room.y) ? 'n' : near(w.y, room.y + room.d) ? 's' : null
        : near(w.x + w.w, room.x) ? 'w' : near(w.x, room.x + room.w) ? 'e' : null
    if (!side) continue
    for (const b of wallPieces(w, house.ceiling)) {
      const x = Math.max(b.x, room.x), y = Math.max(b.y, room.y)
      const r = Math.min(b.x + b.w, room.x + room.w), s = Math.min(b.y + b.d, room.y + room.d)
      const box: Box3 =
        side === 'n' ? { x, w: r - x, y: room.y, d: t, z0: b.z0, z1: b.z1 }
        : side === 's' ? { x, w: r - x, y: room.y + room.d - t, d: t, z0: b.z0, z1: b.z1 }
        : side === 'w' ? { y, d: s - y, x: room.x, w: t, z0: b.z0, z1: b.z1 }
        : { y, d: s - y, x: room.x + room.w - t, w: t, z0: b.z0, z1: b.z1 }
      if (box.w > 0 && box.d > 0) out.push({ room: room.id, side, wall: w.id, box })
    }
  }
  return out
}
const near = (a: number, b: number) => Math.abs(a - b) < 1

export const area = (r: { w: number; d: number }) => (r.w * r.d) / 1e6
export const roomAt = (house: House, x: number, y: number) =>
  house.rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d)
export const roomById = (house: House, id: RoomId) => house.rooms.find((r) => r.id === id)!

export interface Check { label: string; expected: number; actual: number }
/** Sums written on the drawing, compared with the generated geometry. */
export function checks(h: House): Check[] {
  const p = h.p
  const pass = roomById(h, 'degajament'), bed = roomById(h, 'dormitor'), kit = roomById(h, 'bucatarie')
  const south = p.livingD + p.wallFacade + p.balconyD
  return [
    { label: 'Degajament, lățime', expected: 1130, actual: pass.w },
    { label: 'Dormitor, adâncime', expected: 3445, actual: bed.d },
    { label: 'Dormitor, dreapta ferestrei', expected: 910, actual: p.bedroomW - p.bedWinL - p.bedWinW },
    { label: 'Living, dreapta ferestrei', expected: 580, actual: p.livingW - p.livWinL - p.livWinW },
    { label: 'Living, sub ușa spre hol', expected: 2350, actual: p.livingD - p.livDoorY - p.livDoorW },
    { label: 'Bucătărie, lățime', expected: 2200, actual: kit.w },
    { label: 'Bucătărie, dreapta ferestrei', expected: 280, actual: p.kitchenD && kit.w - p.kitWinL - p.kitWinW },
    { label: 'Adâncime totală prin bucătărie', expected: south, actual: p.hallD + p.wallThin + p.kitchenD + p.wallFacade },
  ]
}
