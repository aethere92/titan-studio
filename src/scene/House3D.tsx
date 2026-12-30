import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { floorById, paintById } from '../model/finishes'
import { openingRect, roomAt, roomFaces, wallPieces, type Face } from '../model/house'
import type { Finishes, House, Room, RoomId, Side, Wall } from '../model/types'
import { Builder } from './builder'
import { materials } from './materials'
import { wallMaterial } from './tiles'
import { floorMaterial } from './floors'

const CORE = '#f5f3ef', CUT = '#4b4258', TRIM = '#ffffff', LEAF = '#e9e2d6', LOW = 1000
const marking = new T.LineBasicMaterial({ color: '#6a45c9', depthTest: false, transparent: true })
type On = Partial<Record<'onPointerDown' | 'onPointerMove', (e: ThreeEvent<PointerEvent>) => void>> & { onClick?: (e: ThreeEvent<MouseEvent>) => void }
/** Walls and floors answer the pointer, so nothing behind them can be hit. */
export interface Surfaces { wall: On; floor: On }

function wallGeometry(w: Wall, faces: Face[], finishes: Finishes, house: House, cut: number) {
  const b = new Builder(), leaves = new Builder(), tiles = new Builder(true)
  const surfaces: T.Material[] = [], ranges: [number, number, number][] = []
  for (const q of wallPieces(w, house.ceiling)) b.solid(q, CORE, cut, CUT)
  for (const f of faces) {
    const fin = finishes[f.room], paint = paintById(fin.sides?.[f.side] ?? fin.walls)
    if (paint.tile) {
      const start = tiles.vertexCount, material = wallMaterial(paint.tile)
      tiles.solid(f.box, paint.color, cut, CUT)
      if (!surfaces.includes(material)) surfaces.push(material)
      ranges.push([start, tiles.vertexCount - start, surfaces.indexOf(material)])
    } else b.solid(f.box, paint.color, cut, CUT)
    if (f.box.z0 === 0 && f.room !== 'balcon' && !paint.tile) {
      const n = f.side === 'n' || f.side === 's'
      b.solid({ x: f.box.x - (f.side === 'e' ? 8 : 0), y: f.box.y - (f.side === 's' ? 8 : 0), w: n ? f.box.w : 12, d: n ? 12 : f.box.d, z0: 0, z1: 70 }, TRIM, cut)
    }
  }
  for (const o of w.openings) {
    const r = openingRect(w, o), x = w.axis === 'x', t = 45
    const bar = (from: number, len: number, z0: number, z1: number, depth: number, color = TRIM) => {
      const cross = x ? r.y + r.d / 2 - depth / 2 : r.x + r.w / 2 - depth / 2
      b.solid(x ? { x: from, y: cross, w: len, d: depth, z0, z1 } : { x: cross, y: from, w: depth, d: len, z0, z1 }, color, cut, color)
    }
    const depth = o.hinge ? (x ? r.d : r.w) + 20 : 70
    bar(o.start, t, o.sill, o.head, depth); bar(o.start + o.width - t, t, o.sill, o.head, depth); bar(o.start, o.width, o.head - t, o.head, depth)
    if (!o.hinge) {
      bar(o.start, o.width, o.sill, o.sill + t, depth)
      const n = o.id === 'f-balcon' ? 4 : Math.max(2, Math.round(o.width / 800)); for (let i = 1; i < n; i++) bar(o.start + (o.width * i) / n - t / 2, t, o.sill, o.head, depth)
      // Sashes sit a little back from the frame; each has a handle.
      for (let i = 0; i < n; i++) { const a = o.start + (o.width * i) / n + t / (i ? 2 : 1), z = o.start + (o.width * (i + 1)) / n - t / (i < n - 1 ? 2 : 1), s = 42; for (const [f, l, z0, z1] of [[a, s, o.sill + t, o.head - t], [z - s, s, o.sill + t, o.head - t], [a, z - a, o.sill + t, o.sill + t + s], [a, z - a, o.head - t - s, o.head - t]]) bar(f, l, z0, z1, 52) }
      const handle = Math.min(520, (o.head - o.sill) * 0.36)
      for (const i of o.id === 'f-balcon' ? [1, 3] : [1]) {
        bar(o.start + o.width * i / n - 14, 24, o.sill + handle, o.sill + handle + 120, 116, '#8f9296')
      }
      b.solid({ x: r.x - 20, y: r.y - 50, w: r.w + 40, d: r.d + 20, z0: o.sill - 30, z1: o.sill }, TRIM, cut)
    } else {
      b.solid({ x: r.x, y: r.y, w: r.w, d: r.d, z0: -20, z1: 4 }, '#a9835b')
      if (o.id === 'u-intrare') { // the front door stays closed, whatever is chosen for the inner ones
        bar(o.start + t, o.width - 2 * t, 5, o.head - t, 50, LEAF); bar(o.start + o.width - t - 90, 20, 1000, 1020, 110, '#8f9296'); continue
      }
      if (o.kind === 'balconyDoor') { // glazed and closed like the window next to it; the tour walks through
        const a = o.start + t, z = o.start + o.width - t; for (const [f, l, z0, z1] of [[a, 75, 5, o.head - t], [z - 75, 75, 5, o.head - t], [a, z - a, 5, 110], [a, z - a, o.head - t - 75, o.head - t]]) bar(f, l, z0, z1, 60)
        bar(a + 25, 22, 1000, 1140, 130, '#8f9296'); continue
      }
      // Leaves are drawn open, as on the sketch.
      const at = o.hinge === 'start' ? o.start + t : o.start + o.width - t - 40, face = x ? (o.swing! > 0 ? r.y + r.d : r.y - o.width) : o.swing! > 0 ? r.x + r.w : r.x - o.width
      const leaf = (along: number, len: number, across: number, thick: number, z0: number, z1: number, c = LEAF) => leaves.solid(x ? { x: at + across, y: face + along, w: thick, d: len, z0, z1 } : { x: face + along, y: at + across, w: len, d: thick, z0, z1 }, c, cut, c)
      const top = o.head - 50, L = o.width; leaf(0, L, 0, 40, 8, top)
      // Raised frame and a lever handle on both faces; the free edge is the one away from the wall.
      const free = o.swing! > 0 ? L - 62 : 62
      for (const s of [-4, 40]) { leaf(0, 95, s, 4, 8, top); leaf(L - 95, 95, s, 4, 8, top); for (const [z0, z1] of [[8, 180], [950, 1060], [top - 95, top]]) leaf(95, L - 190, s, 4, z0, z1) }
      for (const s of [-1, 1]) { const f = s < 0 ? -4 : 44; leaf(free - 22, 44, s < 0 ? f - 6 : f, 6, 980, 1024, '#3a3a3c'); leaf(free - 8, 16, s < 0 ? f - 44 : f, 44, 994, 1010, '#3a3a3c'); leaf(o.swing! > 0 ? free - 112 : free - 8, 120, s < 0 ? f - 46 : f + 36, 10, 994, 1010, '#3a3a3c') }
    }
  }
  const ceramic = tiles.build()
  for (const range of ranges) ceramic.addGroup(...range)
  return { walls: b.build(), leaves: leaves.empty ? null : leaves.build(), tiles: ceramic, surfaces }
}

/** Near walls are lowered so the camera always looks into the rooms. Only visibility changes while orbiting. */
const Wall3D = memo(function Wall3D({ wall, house, finishes, faces, mode, focus, doors, on }: {
  wall: Wall; house: House; finishes: Finishes; faces: Face[]; mode: 'auto' | 'low' | 'high'; focus: Room | null; doors: boolean; on: On
}) {
  const full = useMemo(() => wallGeometry(wall, faces, finishes, house, Infinity), [wall, faces, finishes, house])
  const low = useMemo(() => wallGeometry(wall, faces, finishes, house, LOW), [wall, faces, finishes, house])
  useEffect(() => () => { for (const g of [full, low]) { g.walls.dispose(); g.leaves?.dispose(); g.tiles.dispose() } }, [full, low])
  const mesh = useRef<T.Mesh>(null), glass = useRef<T.Mesh>(null), leaf = useRef<T.Mesh>(null), tile = useRef<T.Mesh>(null)
  const pane = useMemo(() => {
    const b = new Builder()
    for (const o of wall.openings) if (o.kind !== 'door') { const r = openingRect(wall, o); b.solid({ x: r.x, y: r.y + r.d / 2 - 5, w: r.w, d: 10, z0: o.sill, z1: o.head }, '#ffffff') }
    return b.empty ? null : b.build()
  }, [wall])
  const candidate = focus ? faces.some((f) => f.room === focus.id) : wall.kind === 'exterior'
  const c = useMemo(() => {
    const f = focus ?? house.bounds
    return [(wall.x + wall.w / 2 - f.x - f.w / 2) / 1000, (wall.y + wall.d / 2 - f.y - f.d / 2) / 1000]
  }, [wall, focus, house])
  useFrame(({ camera }) => {
    if (!mesh.current) return
    let tall = mode === 'high'
    if (mode === 'auto' && candidate) {
      const e = camera.matrixWorld.elements // third column points from the target to the camera
      tall = (wall.axis === 'x' ? c[1] * e[10] : c[0] * e[8]) < 0.12
    }
    const g = tall ? full : low; mesh.current.geometry = g.walls; if (leaf.current && g.leaves) leaf.current.geometry = g.leaves; if (tile.current) tile.current.geometry = g.tiles
    if (glass.current) glass.current.visible = tall
  })
  return <><mesh ref={mesh} geometry={full.walls} material={materials.matte} castShadow receiveShadow {...on} />{doors && full.leaves && <mesh ref={leaf} geometry={full.leaves} material={materials.lacquer} castShadow receiveShadow {...on} />}{full.surfaces.length > 0 && <mesh ref={tile} geometry={full.tiles} material={full.surfaces} receiveShadow {...on} />}{pane && <mesh ref={glass} geometry={pane} material={materials.glass} />}</>
})

const Floor3D = memo(function Floor3D({ room, floor, on }: { room: Room; floor: string; on: On }) {
  const geo = useMemo(() => {
    const g = new T.PlaneGeometry(room.w / 1000, room.d / 1000).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + room.w / 2000, room.d / 2000 - p.getZ(i))
    return g
  }, [room.w, room.d])
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} material={floorMaterial(floorById(floor))} position={[(room.x + room.w / 2) / 1000, 0.002, (room.y + room.d / 2) / 1000]} receiveShadow {...on} />
})

/** Footprint of the building: the balcony is only as wide as the living room. */
const slabs = ({ bounds: q, rooms, p }: House) => {
  const b = rooms.find((r) => r.id === 'balcon')!, x = b.x - 30, end = q.y + q.d - p.wallTop
  return [{ x: q.x, y: q.y, w: q.w, d: b.y - q.y }, { x, y: b.y, w: q.x + q.w - x, d: end - b.y }]
}
const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
export const House3D = memo(function House3D({ house, finishes, walls, room, walking, doors, on, marked }: {
  house: House; finishes: Finishes; walls: 'auto' | 'low' | 'high'; room: RoomId | null; walking: boolean; doors: boolean; on: Surfaces; marked: { room: RoomId; side: Side } | null
}) {
  const faces = useMemo(() => house.rooms.flatMap((r) => roomFaces(house, r)), [house])
  const byWall = useMemo(() => new Map(house.walls.map((w) => [w.id, faces.filter((f) => f.wall === w.id)])), [house, faces])
  const mode = walking ? 'high' : walls
  const extra = useMemo(() => {
    const b = new Builder(), cut = mode === 'high' ? Infinity : LOW
    for (const q of slabs(house)) b.solid({ ...q, z0: -200, z1: 0 }, '#d6d0c8')
    for (const s of house.solids) {
      // A column takes the colour of the room it stands in.
      const at = [[20, 20], [s.w - 20, 20], [20, s.d - 20], [s.w - 20, s.d - 20]].map(([i, j]) => roomAt(house, s.x + i, s.y + j)).find(Boolean)
      b.solid({ ...s, z0: 0, z1: house.ceiling }, at ? paintById(finishes[at.id].walls).color : CORE, cut, CUT)
    }
    return b.build()
  }, [house, mode, finishes])
  useEffect(() => () => extra.dispose(), [extra])
  const roof = useMemo(() => { const b = new Builder(); for (const q of slabs(house)) b.solid({ ...q, z0: house.ceiling, z1: house.ceiling + 100 }, '#fbfaf8'); return b.build() }, [house])
  // Seen from above the ceiling gives way, but it still keeps the sun out of the rooms.
  const lid = useRef<T.Mesh>(null)
  useFrame(({ camera }) => { if (lid.current) lid.current.material = camera.position.y * 1000 > house.ceiling ? unseen : materials.matte })
  const focus = room ? house.rooms.find((r) => r.id === room)! : null
  const outline = useMemo(() => {
    const r = marked && house.rooms.find((q) => q.id === marked.room); if (!r) return null
    const i = 15, x0 = r.x + i, x1 = r.x + r.w - i, y0 = r.y + i, y1 = r.y + r.d - i, [a, b] = marked.side === 'n' ? [[x0, y0], [x1, y0]] : marked.side === 's' ? [[x0, y1], [x1, y1]] : marked.side === 'w' ? [[x0, y0], [x0, y1]] : [[x1, y0], [x1, y1]]
    const top = mode === 'high' ? house.ceiling - 30 : LOW - 20, P = ([x, y]: number[], z: number) => new T.Vector3(x / 1000, z / 1000, y / 1000)
    const line = new T.LineLoop(new T.BufferGeometry().setFromPoints([P(a, 30), P(b, 30), P(b, top), P(a, top)]), marking); line.renderOrder = 4; return line
  }, [marked?.room, marked?.side, house, mode]) // eslint-disable-line
  useEffect(() => () => outline?.geometry.dispose(), [outline])
  return (
    <group>
      {house.rooms.map((r) => <Floor3D key={r.id} room={r} floor={finishes[r.id].floor} on={on.floor} />)}
      {house.walls.map((w) => <Wall3D key={w.id} wall={w} house={house} finishes={finishes} faces={byWall.get(w.id)!} mode={mode} focus={focus} doors={doors} on={on.wall} />)}
      <mesh geometry={extra} material={materials.matte} castShadow receiveShadow {...on.wall} />
      {walking && <mesh ref={lid} geometry={roof} material={materials.matte} castShadow receiveShadow />}
      {outline && <primitive object={outline} />}
    </group>
  )
})
