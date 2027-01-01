import { standUp } from '../state/teleport'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Point } from '../model/types'
import { follow, stepBy, type walkObstacles } from '../model/walk'
import { useHouse, useStore } from '../state/store'
import { setFly } from '../state/teleport'
import { joystick, lens, useWalker } from '../state/walker'
import { cameras } from '../state/session'
import { editingControl, useOrbitAngle } from '../state/keyboard'
import { wheelKind, swipe, zoomFactor, safariPinch } from '../state/wheel'

/** Pointer currently dragging an object; camera controls ignore it. */
export const held: { id: number | null } = { id: null }
/** Layer for labels and handles drawn with HTML over the picture. */
export const overlay: { host: HTMLDivElement | null } = { host: null }
/** Floor point under the mouse where a click would walk to. */
export const hover: { at: Point | null } = { at: null }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

const stacked = matchMedia('(max-width: 820px) and (orientation: portrait)'), rad = Math.PI / 360
/**
 * On a phone the drawer takes height from the picture. The lens is narrowed by the same share, so things keep
 * their size on screen and the drawer only covers part of the view instead of zooming it.
 */
function share(size: { width: number; height: number }) {
  if (!stacked.matches || !size.height || document.querySelector('[data-object-sheet]')) return 1
  const drawer = document.querySelector<HTMLElement>('[data-drawer]')?.offsetHeight ?? 0, half = document.querySelector('[data-stage=split]') ? 2 : 1
  return size.height / (size.height + drawer / half)
}
const narrow = (fov: number, k: number) => Math.atan(Math.tan(fov * rad) * k) / rad

export function OrbitRig() {
  const { camera, gl, invalidate } = useThree(), size = useThree((v) => v.size)
  const house = useHouse(), room = useStore((v) => v.room)
  const controls = useRef<OrbitControls>(null)
  const resume = useRef(cameras.orbit)
  const locate=useStore(v=>v.locate)
  const lastLocate=useRef(locate)
  useEffect(() => {
    const el = gl.domElement, c = new OrbitControls(camera, el)
    controls.current = c
    Object.assign(c, { enableDamping: false, maxPolarAngle: 1.45, minDistance: 2, maxDistance: 45, zoomToCursor: true })
    c.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.ROTATE }
    c.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN }
    c.addEventListener('change', () => {
      lens.azimuth = c.getAzimuthalAngle()
      useOrbitAngle.setState(lens.azimuth)
      cameras.orbit = { room: useStore.getState().room, eye: camera.position.toArray(), target: c.target.toArray() }
      invalidate()
    })
    // The object handler runs first on the same event, so a held pointer never rotates the camera.
    const guard = (e: PointerEvent) => { c.enabled = held.id !== e.pointerId || e.type === 'pointerup' }
    const off = new T.Vector3(), ball = new T.Spherical()
    const wheel = (e: WheelEvent) => {
      if (wheelKind(e) !== 'pad') return // OrbitControls zooms to cursor
      e.preventDefault(); e.stopImmediatePropagation()
      if (held.id !== null) return
      const [dx,dy] = swipe(e.deltaX,e.deltaY)
      if (e.altKey) { c.pan(-dx,-dy); c.update(); return }
      ball.setFromVector3(off.copy(camera.position).sub(c.target))
      ball.theta += dx * 0.003
      ball.phi = clamp(ball.phi + dy * 0.0022, 0.02, 1.45)
      camera.position.copy(c.target).add(off.setFromSpherical(ball)); c.update(); invalidate()
    }
    const removePinch = safariPinch(el, factor => {
      off.copy(camera.position).sub(c.target).multiplyScalar(factor)
      camera.position.copy(c.target).add(off)
      c.update()
    })
    el.addEventListener('wheel', wheel, { passive: false, capture: true })
    window.addEventListener('pointermove', guard, true); window.addEventListener('pointerup', guard, true)
    return () => { removePinch(); el.removeEventListener('wheel', wheel, true); window.removeEventListener('pointermove', guard, true); window.removeEventListener('pointerup', guard, true); c.dispose(); controls.current = null }
  }, [camera, gl, invalidate])
  const k = useMemo(() => share(size), [size]), aspect = (size.width * k) / Math.max(1, size.height)
  useEffect(() => { const cam = camera as T.PerspectiveCamera; cam.fov = narrow(32, k); cam.updateProjectionMatrix(); invalidate() }, [camera, k, invalidate])
  useEffect(() => {
    const c = controls.current, cam = camera as T.PerspectiveCamera; if (!c || !size.width) return
    const r = (room && house.rooms.find((q) => q.id === room)) || house.bounds
    const w = r.w / 1000, d = r.d / 1000, t = Math.tan((32 * Math.PI) / 360)
    const dist = Math.max((w * 0.62 + d * 0.3) / (t * aspect), (d * 0.52 + w * 0.12 + 0.7) / (t * k)) * 1.04
    cam.fov = narrow(32, k); cam.rotation.order = 'XYZ'; cam.updateProjectionMatrix()
    if (resume.current?.room === room) {
      c.target.fromArray(resume.current.target)
      cam.position.fromArray(resume.current.eye)
      resume.current = undefined
      c.update(); invalidate(); return
    }
    resume.current = undefined
    c.target.set((r.x + r.w / 2) / 1000, room ? 0.6 : 0.2, (r.y + r.d / 2) / 1000)
    cam.position.copy(c.target).add(new T.Vector3(0.28, 1.05, 0.72).normalize().multiplyScalar(dist))
    c.update(); invalidate()
    // Refit only when the focus or the pane shape changes, never while editing.
  }, [room, Math.round(aspect * 4), camera, invalidate]) // eslint-disable-line
  useEffect(()=>{
    const c=controls.current
    if(!locate||locate===lastLocate.current||!c)return
    lastLocate.current=locate
    const direction=camera.position.clone().sub(c.target).normalize()
    c.target.set(locate.x/1000,(locate.z+locate.h/2)/1000,locate.y/1000)
    camera.position.copy(c.target).addScaledVector(direction,Math.max(2,Math.hypot(locate.w,locate.d,locate.h)/400))
    c.update();invalidate()
  },[locate,camera,invalidate])
  return null
}

export function WalkRig({ obstacles }: { obstacles: ReturnType<typeof walkObstacles> }) {
  const { camera, gl, invalidate } = useThree(), size = useThree((v) => v.size)
  const looking = useRef(false), lookTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const keys = useRef(new Set<string>()), mark = useRef<HTMLElement>(null)
  const part = useMemo(() => share(size), [size]), tall = size.width * part < size.height
  const initialFov = useRef(cameras.fov)
  useEffect(() => {
    camera.rotation.order = 'YXZ'
    lens.fov = initialFov.current ?? (tall ? 82 : 68)
    cameras.fov = undefined
    invalidate()
  }, [camera, tall, invalidate])
  useEffect(() => {
    const el = document.createElement('i'); overlay.host?.append(el); mark.current = el
    return () => { el.remove(); hover.at = null }
  }, [])
  useEffect(() => {
    const el = gl.domElement; let last: { id: number; x: number; y: number } | null = null
    /** Any deliberate input takes over from walking to a clicked point. */
    const stop = () => { if (useWalker.getState().path.length) useWalker.setState({ path: [] }) }
    const look = (dx: number, dy: number, k = 1) => {
      if (!dx && !dy) return
      looking.current=true
      clearTimeout(lookTimer.current)
      lookTimer.current=setTimeout(()=>{looking.current=false;invalidate()},90)
      const f = (lens.fov / 68) * k; useWalker.setState((w) => ({ yaw: w.yaw - dx * 0.0042 * f, pitch: clamp(w.pitch - dy * 0.0036 * f, -1.35, 1.25) })) }
    const stopLooking = () => {
      clearTimeout(lookTimer.current)
      looking.current = false
      invalidate()
    }
    const reset = () => { keys.current.clear(); last = null; stopLooking() }
    const down = (e: PointerEvent) => {
      stop(); hover.at = null
      if (last || held.id === e.pointerId || document.pointerLockElement) return
      last = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement === el) return look(e.movementX, e.movementY, 0.6)
      if (!last || last.id !== e.pointerId) return
      if (held.id === e.pointerId || (e.pointerType === 'mouse' && !e.buttons)) { last = null; return }
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { id: e.pointerId, x: e.clientX, y: e.clientY }
      // A mouse steers the head; a finger holds the picture.
      if (e.pointerType === 'mouse') look(dx, dy); else look(-dx, -dy)
    }
    const up = (e: PointerEvent) => { if (last?.id === e.pointerId) { last = null; stopLooking() } }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (wheelKind(e) !== 'pad') return zoom(zoomFactor(e))
      const [dx,dy] = swipe(e.deltaX,e.deltaY)
      stop(); look(dx, dy, 0.55)
    }
    const zoom = (factor:number) => { lens.fov = clamp(lens.fov * factor, 30, 90); invalidate() }
    const removePinch = safariPinch(el, zoom)
    const kd = (e: KeyboardEvent) => {
      if (editingControl(e) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Escape') return stop()
      if (e.code === 'KeyF' && !e.repeat && el.requestPointerLock) { if (document.pointerLockElement) document.exitPointerLock(); else void el.requestPointerLock() ; return }
      if (e.code === 'KeyG' && !e.repeat) return setFly(!useStore.getState().fly)
      if (!/^(Arrow|Key[WASDQE]$|Shift)/.test(e.code)) return
      if (e.code.startsWith('Arrow') && !useStore.getState().tourFull && useStore.getState().selection.length) return
      e.preventDefault(); keys.current.add(e.code); stop(); invalidate()
    }
    const ku = (e: KeyboardEvent) => { keys.current.delete(e.code) }, wake = () => invalidate(), off = useWalker.subscribe(wake), leave = () => { hover.at = null; invalidate() }
    // Losing the pointer or the focus also loses the matching release event, so everything held is let go.
    const all: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [
      [el, 'pointerdown', down as EventListener], [el, 'pointerleave', leave], [el, 'wheel', wheel as EventListener, { passive: false }],
      [window, 'pointermove', move as EventListener], [window, 'pointerup', up as EventListener], [window, 'pointercancel', up as EventListener],
      [window, 'keydown', kd as EventListener], [window, 'keyup', ku as EventListener], [window, 'titan:joystick', wake],
      [window, 'contextmenu', reset], [window, 'blur', reset], [document, 'visibilitychange', reset], [document, 'pointerlockchange', reset],
    ]
    for (const [t, n, f, o] of all) t.addEventListener(n, f, o)
    return () => { clearTimeout(lookTimer.current); looking.current=false; delete el.dataset.moving; delete el.dataset.locked; removePinch(); off(); for (const [t, n, f] of all) t.removeEventListener(n, f); if (document.pointerLockElement === el) document.exitPointerLock() }
  }, [gl, invalidate])
  const v = useRef(new T.Vector3())
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), w = useWalker.getState(), k = (...c: string[]) => (c.some((x) => keys.current.has(x)) ? 1 : 0)
    const fly = useStore.getState().fly, turn = fly ? k('ArrowLeft') - k('ArrowRight') : k('ArrowLeft', 'KeyQ') - k('ArrowRight', 'KeyE'), rise = fly ? k('KeyE') - k('KeyQ') + joystick.z : 0
    const f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - joystick.y, r = k('KeyD') - k('KeyA') + joystick.x
    if (w.seated && (f || r)) { standUp(); return }
    let { x, y, z, yaw, path } = w
    if (turn) yaw += turn * dt * 1.9
    if (fly) {
      const d = (k('ShiftLeft', 'ShiftRight') ? 6500 : 2600) * dt, flat = Math.cos(w.pitch) * f
      x = clamp(x + (Math.sin(yaw) * flat - Math.cos(yaw) * r) * d, -14000, 24000); y = clamp(y + (Math.cos(yaw) * flat + Math.sin(yaw) * r) * d, -14000, 24000); z = clamp(z + (Math.sin(w.pitch) * f + rise) * d, 120, 18000)
    } else if (f || r) {
      const d = (1800 * dt) / Math.max(1, Math.hypot(f, r)); path = path.length ? [] : path;
      ({ x, y } = stepBy({ x, y }, (Math.sin(yaw) * f - Math.cos(yaw) * r) * d, (Math.cos(yaw) * f + Math.sin(yaw) * r) * d, obstacles))
    } else if (path.length) { const s = follow({ x, y }, path, 2100 * dt, obstacles); ({ x, y } = s.at); path = s.path }
    if (x !== w.x || y !== w.y || z !== w.z || yaw !== w.yaw || path !== w.path) useWalker.setState({ x, y, z, yaw, path })
    const cam = camera as T.PerspectiveCamera
    cam.position.set(x / 1000, z / 1000, y / 1000); cam.rotation.set(w.pitch, yaw + Math.PI, 0)
    const fov = narrow(lens.fov, part); if (Math.abs(cam.fov - fov) > 0.001) { cam.fov = fov; cam.updateProjectionMatrix() }
    cam.updateMatrixWorld()
    const moving = x !== w.x || y !== w.y || z !== w.z || yaw !== w.yaw || looking.current
    // Pointer lock hides the system cursor, so show the same marker at rest.
    const locked = document.pointerLockElement === gl.domElement
    if (locked !== gl.domElement.hasAttribute('data-locked')) gl.domElement.toggleAttribute('data-locked', locked)
    if (moving !== gl.domElement.hasAttribute('data-moving')) gl.domElement.toggleAttribute('data-moving',moving)
    const el = mark.current, at = moving ? null : hover.at
    if (el) {
      el.style.display = at ? '' : 'none'
      if (at) {
        const dx = at.x - x, dy = at.y - y, n = Math.hypot(dx, dy) || 1, R = 0.2, p = (a: number, b: number) => { v.current.set(at.x / 1000 + a, 0, at.y / 1000 + b).project(cam); return [((v.current.x + 1) * size.width) / 2, ((1 - v.current.y) * size.height) / 2, v.current.z] }
        const c = p(0, 0), side = p((-dy / n) * R, (dx / n) * R), deep = p((dx / n) * R, (dy / n) * R)
        if (c[2] > 1) el.style.display = 'none'
        el.style.width = `${2 * Math.hypot(side[0] - c[0], side[1] - c[1])}px`; el.style.height = `${2 * Math.hypot(deep[0] - c[0], deep[1] - c[1])}px`
        el.style.transform = `translate(${c[0]}px,${c[1]}px) translate(-50%,-50%)`
      }
    }
    if (turn || f || r || rise || path.length) invalidate()
  })
  return null
}
