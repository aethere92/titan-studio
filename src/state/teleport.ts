import { getHouse, roomAt, roomById } from '../model/house'
import type { Point, RoomId } from '../model/types'
import { canStand, walkObstacles } from '../model/walk'
import { design, useStore } from './store'
import { EYE, useWalker } from './walker'

/** Puts the visitor in the free spot nearest to a room's centre, looking along its longest view. */
export function teleport(id: RoomId) {
  const d = design(), h = getHouse(d.house), r = roomById(h, id), obs = walkObstacles(h, d.items)
  const c = { x: r.x + r.w / 2, y: r.y + r.d / 2 }, all: Point[] = []
  for (let x = r.x + 180; x <= r.x + r.w - 180; x += 60) for (let y = r.y + 180; y <= r.y + r.d - 180; y += 60) all.push({ x, y })
  // From whichever end of the room shows more of what is in it.
  const ends = r.d >= r.w ? [0.24, 0.76].map((k) => ({ x: c.x, y: r.y + r.d * k })) : [0.24, 0.76].map((k) => ({ x: r.x + r.w * k, y: c.y }))
  const inside = d.items.filter((i) => i.x > r.x && i.x < r.x + r.w && i.y > r.y && i.y < r.y + r.d)
  const best = ends.map((goal) => {
    const at = all.reduce<Point | null>((m, p) => (canStand(p, obs) && (!m || Math.hypot(p.x - goal.x, p.y - goal.y) < Math.hypot(m.x - goal.x, m.y - goal.y)) ? p : m), null) ?? c
    const far = { x: 2 * c.x - goal.x, y: 2 * c.y - goal.y }, yaw = Math.atan2(far.x - at.x, far.y - at.y)
    const seen = inside.reduce((n, i) => { const dx = i.x - at.x, dy = i.y - at.y, l = Math.hypot(dx, dy); return n + (l > 400 && (dx * Math.sin(yaw) + dy * Math.cos(yaw)) / l > 0.75 ? 1 : 0) }, 0)
    return { at, yaw, seen }
  }).reduce((m, q) => (q.seen > m.seen ? q : m))
  useWalker.setState({ ...best.at, z: EYE, yaw: best.yaw, pitch: -0.14, path: [] })
}
/** Brings a room into view: the plan and the 3D camera frame it, the tour steps into it. */
export function goRoom(id: RoomId | null, walking: boolean) {
  useStore.setState({ room: id }); if (walking && id) teleport(id)
}
/** Used when the tour starts or furniture now covers the visitor. */
let arrived = false
export function ensureStanding(room: RoomId | null) {
  const d = design(), h = getHouse(d.house), w = useWalker.getState(), here = roomAt(h, w.x, w.y)
  if (room || !arrived || !here || !canStand(w, walkObstacles(h, d.items), 120)) teleport(room ?? (arrived && here ? here.id : 'living'))
  arrived = true
}
/** Free flight through walls. Landing puts the visitor back on the floor, in the room below. */
export function setFly(fly: boolean) {
  if (useStore.getState().fly === fly) return
  useStore.setState({ fly }); useWalker.setState(fly ? { path: [] } : { z: EYE, path: [] }); if (!fly) ensureStanding(null)
}
