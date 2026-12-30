import { openingRect, roomAt, roomById } from './house'
import type { SketchKey } from './sketch'
import type { House, Point, Room, RoomId, Side } from './types'

const inText = (r: Room) => r.name[0].toLowerCase() + r.name.slice(1)
const into: Record<Side, [number, number]> = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }
export const sideList: Side[] = ['n', 'e', 's', 'w']

/** Names walls by what is on them or behind them, the way people talk about a room. */
export function wallNames(house: House, id: RoomId): Record<Side, string> {
  const r = roomById(house, id), out = {} as Record<Side, string>
  for (const side of sideList) {
    const [dx, dy] = into[side], flat = side === 'n' || side === 's'
    const edge = side === 'n' ? r.y : side === 's' ? r.y + r.d : side === 'w' ? r.x : r.x + r.w, from = flat ? r.x : r.y, to = from + (flat ? r.w : r.d)
    const at = (along: number, off: number): Point => (flat ? { x: along, y: edge + dy * off } : { x: edge + dx * off, y: along })
    const behind = (along: number) => [60, 200, 330].map((o) => { const p = at(along, o); return roomAt(house, p.x, p.y) }).find((q) => q && q.id !== id)
    const holes = house.walls.filter((w) => w.axis === (flat ? 'x' : 'y') && Math.min(Math.abs((flat ? w.y : w.x) - edge), Math.abs((flat ? w.y + w.d : w.x + w.w) - edge)) < 2)
      .flatMap((w) => w.openings.map((o) => ({ o, r: openingRect(w, o) }))).filter(({ o }) => o.start < to - 20 && o.start + o.width > from + 20)
    const doors = holes.filter((h) => h.o.kind === 'door').map((h) => behind(h.o.start + h.o.width / 2)).map((q) => (q ? `spre ${inText(q)}` : 'de intrare'))
    if (holes.some((h) => h.o.kind !== 'door')) out[side] = 'Peretele cu fereastra'
    else if (doors.length > 1) out[side] = `Peretele cu ușile ${doors.join(' și ')}`
    else if (doors.length) out[side] = `Peretele cu ușa ${doors[0]}`
    else {
      const count = new Map<Room, number>(); for (let a = from + 50; a < to; a += 100) { const q = behind(a); if (q) count.set(q, (count.get(q) ?? 0) + 1) }
      const best = [...count].sort((a, b) => b[1] - a[1])[0]
      out[side] = best ? `Peretele spre ${inText(best[0])}` : 'Peretele exterior'
    }
  }
  const pos: Record<Side, string> = { n: 'sus pe plan', s: 'jos pe plan', w: 'stânga pe plan', e: 'dreapta pe plan' }
  for (const s of sideList) if (sideList.some((q) => q !== s && out[q] === out[s])) { const same = out[s]; for (const q of sideList) if (out[q] === same) out[q] = `${same} (${pos[q]})` }
  return out
}

/** The stretch of the plan a dimension measures. Heights have none. */
export function dimLine(k: SketchKey, h: House): [Point, Point] | null {
  const p = h.p, R = (id: RoomId) => roomById(h, id), H = (y: number, a: number, b: number): [Point, Point] => [{ x: a, y }, { x: b, y }], V = (x: number, a: number, b: number): [Point, Point] => [{ x, y: a }, { x, y: b }]
  const liv = R('living'), bed = R('dormitor'), kit = R('bucatarie'), bath = R('baie'), hol = R('hol'), c1 = R('debara1'), c2 = R('debara2'), bal = R('balcon'), deg = R('degajament')
  const facade = liv.y + liv.d, inFront = facade - 160, kitS = kit.y + kit.d - 160, bedDoor = bed.x + bed.w - p.bedDoorW
  switch (k) {
    case 'livingW': return H(liv.y + liv.d * 0.45, liv.x, liv.x + liv.w)
    case 'livingD': return V(liv.x + liv.w * 0.5, 0, facade)
    case 'livDoorY': return V(liv.x + liv.w - 160, 0, p.livDoorY)
    case 'livDoorW': return V(liv.x + liv.w - 160, p.livDoorY, p.livDoorY + p.livDoorW)
    case 'livWinL': return H(inFront, liv.x, liv.x + p.livWinL)
    case 'livWinW': return H(inFront, liv.x + p.livWinL, liv.x + p.livWinL + p.livWinW)
    case 'balconyDoorW': return H(inFront, liv.x + p.livWinL + p.livWinW - p.balconyDoorW, liv.x + p.livWinL + p.livWinW)
    case 'bedroomW': return H(bed.y + bed.d * 0.5, bed.x, bed.x + bed.w)
    case 'bedDoorW': return H(bed.y + 160, bedDoor, bedDoor + p.bedDoorW)
    case 'bedWinL': return H(inFront, 0, p.bedWinL)
    case 'bedWinW': return H(inFront, p.bedWinL, p.bedWinL + p.bedWinW)
    case 'kitchenD': return V(kit.x + kit.w * 0.5, kit.y, kit.y + kit.d)
    case 'kitDoorX': return H(kit.y + 160, kit.x, kit.x + p.kitDoorX)
    case 'kitDoorW': return H(kit.y + 160, kit.x + p.kitDoorX, kit.x + p.kitDoorX + p.kitDoorW)
    case 'kitWinL': return H(kitS, kit.x, kit.x + p.kitWinL)
    case 'kitWinW': return H(kitS, kit.x + p.kitWinL, kit.x + p.kitWinL + p.kitWinW)
    case 'bathW': return H(bath.d * 0.5, 0, bath.w)
    case 'bathD': return V(bath.w * 0.5, 0, bath.d)
    case 'bathZoneD': return V(deg.x + deg.w * 0.5, 0, p.bathZoneD)
    case 'bathDoorY': return V(bath.w - 120, 0, p.bathDoorY)
    case 'bathDoorW': return V(bath.w - 120, p.bathDoorY, p.bathDoorY + p.bathDoorW)
    case 'hallW': return H(hol.d * 0.5, hol.x, hol.x + hol.w)
    case 'hallD': return V(hol.x + hol.w * 0.5, 0, hol.d)
    case 'closetW': return H(c1.d * 0.5, c1.x, c1.x + c1.w)
    case 'closetAxis': return V(c1.x + c1.w * 0.5, 0, p.closetAxis)
    case 'closetDoorW': return V(c2.x + 140, c2.y, c2.y + p.closetDoorW)
    case 'entryX': return H(140, hol.x, hol.x + p.entryX)
    case 'entryW': return H(140, hol.x + p.entryX, hol.x + p.entryX + p.entryW)
    case 'passDoorY': return V(deg.x + deg.w - 140, 0, p.passDoorY)
    case 'passDoorW': return V(deg.x + deg.w - 140, p.passDoorY, p.passDoorY + p.passDoorW)
    case 'balconyD': return V(bal.x + 800, bal.y, bal.y + bal.d)
    case 'balconyW': return H(bal.y + bal.d * 0.5, bal.x, bal.x + bal.w)
    case 'wallTop': return V(liv.x + liv.w / 2, -p.wallTop, 0)
    case 'wallLeft': return H(bed.y + bed.d / 2, -p.wallLeft, 0)
    case 'wallMid': return H(facade * 0.7, p.bedroomW, liv.x)
    case 'wallRight': return H(kit.y + kit.d / 2, kit.x + kit.w, kit.x + kit.w + p.wallRight)
    case 'wallThin': return V(bath.w / 2, p.bathZoneD, bed.y)
    case 'wallFacade': return V(liv.x + 200, facade, bal.y)
    case 'panel': return H(bath.d * 0.8, bath.w, deg.x)
    default: return null
  }
}
