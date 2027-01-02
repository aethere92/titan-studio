import { MoveAxes } from './MoveAxes'
import { Marquee } from './Marquee'
import { fitTop, portable, worktop } from '../model/editor'
import { standUp } from '../state/teleport'
import { Checks3D } from './Checks3D'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as T from 'three'
import { roomAt } from '../model/house'
import type { Item, Point, RoomId, Side } from '../model/types'
import { issues, newItem, type Placed } from '../model/placement'
import { canStand, route, walkObstacles } from '../model/walk'
import { registerDrop } from '../state/drop'
import { design as currentDesign, additive, begin, end, selectionMembers, moveItem, select, toast, useDesign, useHouse, useSelected, useStore } from '../state/store'
import { useWalker } from '../state/walker'
import { describe } from '../light/describe'
import { lightAt } from '../light/sky'
import { outside, reflections } from './environment'
import { frame, touch } from './frame'
import { gi, relight } from './gi'
import { mirrorRoom, plainReflections } from './reflect'
import { House3D, type Surfaces } from './House3D'
import { Item3D, Outline, Selection3D } from './Items3D'
import { materials } from './materials'
import { useModels } from './models'
import { AdaptiveResolution, coarse, software } from './quality'
import { Renderer, sunAt } from './Renderer'
import { held, hover, OrbitRig, overlay, WalkRig } from './rigs'
import s from './SceneView.module.css'

export default function SceneView({ active }: { active: boolean }) {
  const view = useStore((v) => v.view), splitWalk = useStore((v) => v.splitWalk)
  const walking = view === 'walk' || (view === 'split' && splitWalk)
  const wrap = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false)
  const left = useModels((m) => m.wanted - m.done)
  return (
    <div ref={wrap} className={s.wrap} data-walking={walking || undefined} data-software={software || undefined}>
      <Canvas flat frameloop="demand" shadows={software ? false : { type: T.PCFShadowMap }} dpr={1} gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 32, near: 0.05, far: 80, position: [13, 15, 19] }} onPointerMissed={(e) => { if (e.type === 'click' && !walking) select(null) }}>
        <Contents walking={walking} active={active} host={wrap} onReady={setReady} />
      </Canvas>
      <div ref={(el) => { overlay.host = el }} className={s.labels} />
      {!ready ? <p className={s.wait}>Se pregătește vederea 3D…</p> : left > 0 && <p className={s.loading} role="status">Se încarcă modelele…</p>}
    </div>
  )
}
const target = new T.Object3D(); target.position.set(4.6, 0, 3.4); target.updateMatrixWorld()

function Contents({ walking, active, host, onReady }: { walking: boolean; active: boolean; host: React.RefObject<HTMLDivElement | null>; onReady: (v: boolean) => void }) {
  const full = useStore(v => v.tourFull)
  const selection = useStore(v => v.selection), multi = useStore(v => v.multi), replacing = useStore(v => v.replacing)
  const house = useHouse(), design = useDesign(), selected = useSelected()
  const hoverItem = useStore(v=>v.hoverItem)
  const hovered = hoverItem && design.items.find(i=>i.id===hoverItem && !i.hidden)
  const axes = useStore(v => v.axes)
  const members = useMemo(() => selection.length ? selectionMembers(design.items, selection) : [], [design.items, selection])
  const walls = useStore((v) => v.walls), room = useStore((v) => v.room), dragging = useStore((v) => v.dragging), doors = useStore((v) => v.showDoors)
  const paintRoom = useStore((v) => (!v.tourFull && v.panel === 'finishes' ? v.paintRoom : null)), surface = useStore((v) => v.surface), models = useModels((m) => m.ready)
  const { gl, camera, invalidate, scene } = useThree(), size = useThree((v) => v.size)
  const obstacles = useMemo(() => (walking ? walkObstacles(house, design.items) : []), [walking, house, design.items])
  const [warm, setWarm] = useState(false)
  const sun = useMemo(() => {
    const l = new T.DirectionalLight('#fff0da', 2.3), c = l.shadow.camera
    l.target = target; l.castShadow = !software; l.shadow.mapSize.setScalar(coarse ? 1024 : 2048); l.shadow.bias = -0.0003; l.shadow.normalBias = 0.025
    c.left = c.bottom = -8.5; c.right = c.top = 8.5; c.near = 1; c.far = 32; return l
  }, [])

  useEffect(() => { frame.wake = invalidate; gl.shadowMap.autoUpdate = false; if (!software) plainReflections(scene, reflections(gl)); return () => { frame.wake = () => {} } }, [gl, scene, invalidate])
  const minutes = useStore(v => v.minutes)
  const lighting = useStore(v => v.lighting)
  const { sky, daylight } = useMemo(() => lightAt(minutes, walking, lighting.sun, lighting.lamps), [minutes, walking, lighting.sun, lighting.lamps])
  useEffect(() => {
    // Keep emitting surfaces in sync with the lamps sampled by the light worker.
    const power = sky.lamps
    const paper = materials.paper as T.MeshStandardMaterial
    paper.emissiveIntensity = .68 * power
    const led = materials.led as T.MeshBasicMaterial, glow = materials.glow as T.MeshBasicMaterial
    led.color.setRGB(4.2, 3, 1.75).multiplyScalar(power).addScalar(.035)
    glow.color.setRGB(2.6, 2.3, 1.8).multiplyScalar(power).addScalar(.035)
    touch()
  }, [sky])
  useEffect(() => {
    if (software) {
      gl.domElement.style.filter = `brightness(${2 ** (lighting.exposure / 2.2)}) contrast(${1 + lighting.contrast/100})`
    }
    touch()
  }, [gl, lighting])
  useMemo(() => { if (!software) gi.giOn.value = Math.max(1, gi.giOn.value) }, [])
  useEffect(() => {
    sun.color.setRGB(...sky.sunColor)
    sun.intensity = software ? (walking ? 0.37 : 0.51) : 1
    sunAt.copy(target.position).addScaledVector(new T.Vector3(...sky.sun), 16)
    sun.position.copy(sunAt)
    if (!walking) mirrorRoom.off(scene)
    scene.environmentIntensity = 0.06 + 0.27 * daylight
    scene.background = walking ? outside() : null
    scene.backgroundIntensity = (software ? 1 : 1.25) * daylight
    gl.shadowMap.needsUpdate = true
    touch()
  }, [gl, scene, walking, sky, daylight, sun])
  // The bounced light is worked out again after every finished change; the previous one stays meanwhile.
  useEffect(() => {
    if (software || dragging) return
    const t = setTimeout(() => relight(describe(house, design.items, design.finishes, !walking, sky, coarse ? { rays: 96, spacing: 0.3 } : { rays: 192, spacing: 0.25 })), 60)
    return () => clearTimeout(t)
  }, [house, design, walking, sky, dragging])
  // Shaders are prepared in the background, so opening the 3D view never freezes the page.
  useEffect(() => {
    const samples = new T.Group(), g = new T.BoxGeometry(0.01, 0.01, 0.01); g.setAttribute('color', new T.Float32BufferAttribute(new Array(72).fill(1), 3))
    for (const m of Object.values(materials)) { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; samples.add(x) }
    let live = true
    void frame.compile(scene).then(() => frame.compile(samples)).catch(() => {}).then(() => { if (live) { setWarm(true); onReady(true) } })
    return () => { live = false }
  }, [scene, onReady])
  // Shadows are redrawn once per finished change, not while something is dragged.
  useEffect(() => { if (!dragging) gl.shadowMap.needsUpdate = true; touch() }, [gl, house, design, walls, walking, room, dragging, doors, models, warm, paintRoom, surface])
  // Adding or removing a secondary outline leaves the first selected item unchanged.
  // Refresh the cached frame without marking the scene's shadows dirty.
  useEffect(touch, [selection, multi, replacing, full, axes, hoverItem])
  useEffect(() => { if (active) touch() }, [active, size])

  const ground = useCallback((x: number, y: number, h = 0): Point | null => {
    const r = gl.domElement.getBoundingClientRect(), ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera)
    const p = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -h), new T.Vector3())
    return p && p.distanceTo(camera.position) < 60 ? { x: p.x * 1000, y: p.z * 1000 } : null
  }, [gl, camera])
  // A worktop and the floor project to different pixels in perspective.
  const surfaceAt = useCallback((x:number, y:number, item:Placed, orient=false) => {
    if (!portable(item)) return
    const bases = currentDesign().items.filter(worktop).sort((a,b) => b.z+b.h-a.z-a.h)
    for (const base of bases) {
      const hit = ground(x,y,(base.z+base.h)/1000)
      if (!hit) continue
      const rot = orient ? base.rot : item.rot
      const p = fitTop({ ...item,...hit,rot },base)
      if (p) return { x:p.x, y:p.y, rot }
    }
  },[ground])
  useEffect(() => host.current ? registerDrop(host.current, (x,y,p) => surfaceAt(x,y,newItem(p),true) ?? ground(x,y)) : undefined, [ground,host,surfaceAt])

  /* Only the selected object can be dragged, so turning the view never moves furniture by accident.
     The grabbed point stays under the pointer, on a plane at the height where it was grabbed. */
  const grab = useCallback((e: ThreeEvent<PointerEvent>, item: Item) => {
    const native = e.nativeEvent
    if (useStore.getState().tourFull || e.button !== 0 || additive(native) || useStore.getState().replacing || !useStore.getState().selection.includes(item.id) || item.locked || useStore.getState().preview || useStore.getState().incoming) return
    e.stopPropagation()
    const h = e.point.y, start = { x: native.clientX, y: native.clientY }, p = ground(start.x, start.y, h)
    if (!p) return
    const dx = item.x - p.x, dy = item.y - p.y; let went = false
    held.id = native.pointerId
    const move = (m: PointerEvent) => {
      if (m.pointerId !== native.pointerId) return
      if (!m.buttons && m.pointerType === 'mouse') return up(m)
      if (!went && Math.hypot(m.clientX - start.x, m.clientY - start.y) < 5) return
      if (!went) { went = true; begin() }
      const hit = !m.altKey && useStore.getState().selection.length === 1 && surfaceAt(m.clientX,m.clientY,item)
      if (hit) return moveItem(item.id,hit.x,hit.y,80)
      const q = ground(m.clientX, m.clientY, h); if (q) moveItem(item.id, q.x + dx, q.y + dy, m.altKey ? 0 : 80)
    }
    const up = (m: PointerEvent) => {
      if (m.pointerId !== native.pointerId) return
      held.id = null; end(m.type === 'pointercancel')
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
  }, [ground,surfaceAt])

  /* What a click on the building means depends on what the person is doing: painting, walking or just looking. */
  const now = useRef({ walking, house, obstacles }); now.current = { walking, house, obstacles }
  const surfaces = useMemo((): Surfaces => {
    const painting = () => !useStore.getState().tourFull && useStore.getState().panel === 'finishes'
    const pick = (room: RoomId | undefined, surface: Side | 'floor') => { if (room) useStore.setState({ paintRoom: room, surface, selection: [], multi: false, replacing: false, details: null }) }
    return {
      wall: {
        onPointerDown: (e) => e.stopPropagation(),
        onPointerMove: (e) => { e.stopPropagation(); hover.at = null; invalidate() },
        onClick: (e) => {
          e.stopPropagation(); if (e.delta > 6) return
          const n = e.face?.normal, { house, walking } = now.current
          if (painting() && n && Math.abs(n.y) < 0.5) {
            const r = roomAt(house, e.point.x * 1000 + n.x * 60, e.point.z * 1000 + n.z * 60)
            pick(r?.id, Math.abs(n.x) > 0.5 ? (n.x > 0 ? 'w' : 'e') : n.z > 0 ? 'n' : 's')
          } else if (!walking) select(null)
        },
      },
      floor: {
        onPointerDown: (e) => e.stopPropagation(),
        onPointerMove: (e) => {
          e.stopPropagation(); if (!now.current.walking || useStore.getState().fly || e.nativeEvent.pointerType !== 'mouse') return
          const at = { x: e.point.x * 1000, y: e.point.z * 1000 }; hover.at = !e.nativeEvent.buttons && !painting() && canStand(at, now.current.obstacles) ? at : null; invalidate()
        },
        onClick: (e) => {
          e.stopPropagation(); if (e.delta > 6) return
          const at = { x: e.point.x * 1000, y: e.point.z * 1000 }, { house, walking, obstacles } = now.current
          if (painting()) return pick(roomAt(house, at.x, at.y)?.id, 'floor')
          if (!walking || (!useStore.getState().tourFull && useStore.getState().selection.length)) return select(null)
          if (useStore.getState().fly) return
          standUp()
          const path = route(useWalker.getState(), at, house, obstacles)
          if (path.length) { useWalker.setState({ path }); invalidate() } else toast('Nu se poate ajunge acolo. Alege un loc liber pe podea.')
        },
      },
    }
  }, [invalidate])

  return (
    <>
      {software && <><hemisphereLight args={[new T.Color().setRGB(1 + lighting.warmth/150, 1, 1 - lighting.warmth/110), walking ? '#eee7df' : '#d9cdbf', (walking ? 2.25 : 2) * daylight + sky.lamps * .62]} /><directionalLight position={[-7, 6, -9]} intensity={0.35 * daylight} color="#dfe6ff" /></>}
      <primitive object={sun} /><primitive object={target} />
      {software ? <AdaptiveResolution /> : <Renderer sun={sun} daylight={daylight} lighting={lighting} walking={walking} />}
      <House3D house={house} finishes={design.finishes} walls={walls} room={room} walking={walking} doors={doors} on={surfaces} marked={paintRoom && surface !== 'floor' && surface !== 'walls' ? { room: paintRoom, side: surface } : null} />
      <Checks3D />
      {warm && design.items.filter(i => !i.hidden).map((i) => <Item3D key={i.id} item={i} walking={walking} onGrab={grab} />)}
      {!full && selected && (members.length > 1 || multi || replacing
        ? design.items.filter(i => selection.includes(i.id)).map(i => <Outline key={i.id} item={i} bad={!!issues(i, house, design.items, i.id).length} />)
        : <Selection3D item={selected} ground={ground} />)}
      {hovered && !selection.includes(hovered.id) && <Outline item={hovered} bad={false}/>}
      {!full && axes && !replacing && members.length > 0 && !members.some(i => i.locked) && <MoveAxes items={members} />}
      {!walking && <Marquee />}
      {walking ? <WalkRig obstacles={obstacles} /> : <OrbitRig />}
    </>
  )
}
