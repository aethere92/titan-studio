import { touch } from './frame'
import { MoveAxes } from './MoveAxes'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { useLibrary } from '../cloud/library'
import { customId, footprint, isFlat, productById } from '../catalog/products'
import { gaps, issues } from '../model/placement'
import type { Item, Point } from '../model/types'
import { cm } from '../model/units'
import { additive, begin, end, pickItem, turnItem, useDesign, useHouse, useStore } from '../state/store'
import { itemPieces } from './geometry'
import { request, useModels } from './models'
import { hover, overlay } from './rigs'
import { software } from './quality'

const box = new T.BoxGeometry(1, 1, 1), none = () => null
/** Pointer tests use the footprint, never the detailed model: cheap, and easy to hit. */
export const Item3D = memo(function Item3D({ item, walking, onGrab }: { item: Item; walking: boolean; onGrab: (e: ThreeEvent<PointerEvent>, i: Item) => void }) {
  const custom = useLibrary(s => customId(item.product) ? s.models.find(p=>p.id===item.product) : undefined)
  const p = productById(item.product), model = customId(item.product) ? custom?.model : p?.model
  const source = useModels((m) => (model ? m.ready[model] : undefined))
  useEffect(() => { if (model && (!software || customId(model))) request(model) }, [model])
  const detailed = useMemo(() => { const g = source?.clone(); g?.traverse((o) => { o.raycast = none }); return g }, [source])
  if (!p) return null
  const flat = isFlat(p), passes = () => {
    const { selection, multi, pickObjects, replacing, tourFull } = useStore.getState()
    return tourFull || replacing || (walking && !pickObjects && !multi && !selection.includes(item.id))
  }
  return (
    <group position={[item.x / 1000, item.z / 1000, item.y / 1000]} rotation-y={(-item.rot * Math.PI) / 180}>
      {itemPieces(item, !!detailed).map((q, i) => <mesh key={i} geometry={q.geometry} material={q.material} castShadow={q.shadow} receiveShadow raycast={none} />)}
      {detailed && <primitive object={detailed} scale={[(p.flip ? -item.w : item.w) / 1000, item.h / 1000, item.d / 1000]} />}
      <group
        onPointerDown={(e) => { if (flat && passes()) return; onGrab(e, item); e.stopPropagation() }}
        onPointerMove={(e) => { if (flat && passes()) return; e.stopPropagation(); hover.at = null }}
        onClick={(e) => { if (flat && passes()) return; e.stopPropagation(); if (e.delta < 5 && !passes()) pickItem(item.id, additive(e.nativeEvent)) }}>
        {footprint(p, item.w, item.d).map((r, i) => <mesh key={i} visible={false} geometry={box} position={[(r.x + r.w / 2) / 1000, item.h / 2000, (r.y + r.d / 2) / 1000]} scale={[r.w / 1000, Math.max(item.h, 20) / 1000, r.d / 1000]} />)}
      </group>
    </group>
  )
})

const lineOk = new T.LineBasicMaterial({ color: '#6a45c9', depthTest: false, transparent: true }), lineBad = new T.LineBasicMaterial({ color: '#c0362c', depthTest: false, transparent: true })
const lineFocus = new T.LineBasicMaterial({ color: '#e39118', depthTest: false, transparent: true })
const edges = new T.EdgesGeometry(box)
const circle = new T.BufferGeometry().setFromPoints(Array.from({ length: 73 }, (_, i) => new T.Vector3(Math.cos((i * Math.PI) / 36), 0, Math.sin((i * Math.PI) / 36))))
const ring = new T.Line(circle, lineOk); ring.renderOrder = 5
const TURN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>'

export function Outline({ item, bad }: { item: Item; bad: boolean }) {
  return (
      <lineSegments raycast={none} geometry={edges} material={bad ? lineBad : lineOk} renderOrder={5} position={[item.x / 1000, (item.z + item.h / 2) / 1000, item.y / 1000]} rotation-y={(-item.rot * Math.PI) / 180} scale={[item.w / 1000 + 0.01, item.h / 1000 + 0.01, item.d / 1000 + 0.01]} />
  )
}

export function Selection3D({ item, ground }: { item: Item; ground: (x: number, y: number, h?: number) => Point | null }) {
  const axes = useStore(v => v.axes)
  const house = useHouse(), items = useDesign().items
  const bad = issues(item, house, items, item.id).length > 0
  const focus = useStore(v => v.gapFocus)
  const side = focus?.id === item.id ? focus.side : undefined
  useEffect(touch, [side])
  const list = useMemo(() => axes && !side ? [] : gaps(item, house, items, item.id).filter(g => side ? g.side === side : g.dist > 0), [axes, side, item, house, items])
  const obstacle = side && list[0]?.obstacle
  const y = item.z / 1000 + 0.03, radius = Math.max(0.35, Math.hypot(item.w, item.d) / 2000 + 0.12)
  const geo = useMemo(() => new T.BufferGeometry().setFromPoints(list.flatMap((g) => [new T.Vector3(g.from.x / 1000, y, g.from.y / 1000), new T.Vector3(g.to.x / 1000, y, g.to.y / 1000)])), [list, y])
  useEffect(() => () => geo.dispose(), [geo])
  const nodes = useRef<HTMLSpanElement[]>([]), knob = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const host = overlay.host; if (!host) return
    nodes.current = list.map((g) => { const el = document.createElement('span'); if (side) el.style.background = 'var(--warn)'; el.textContent = cm(g.dist); host.append(el); return el })
    return () => { nodes.current.forEach((n) => n.remove()); nodes.current = [] }
  }, [list, side])
  const live = useRef(item); live.current = item
  // The turning knob is an ordinary button over the picture: always reachable, large enough for a finger.
  useEffect(() => {
    const host = overlay.host; if (!host) return
    const el = document.createElement('button'); el.type = 'button'; el.setAttribute('aria-label', 'Trage ca să rotești obiectul'); el.title = 'Trage ca să rotești. Alt: grad cu grad'; el.innerHTML = TURN + '<b></b>'; host.append(el); knob.current = el
    const move = (e: PointerEvent) => {
      const i = live.current, p = ground(e.clientX, e.clientY, i.z / 1000); if (!p) return
      turnItem(i.id, (Math.atan2(p.y - i.y, p.x - i.x) * 180) / Math.PI - 90, e.altKey)
    }
    el.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.dataset.on = ''; begin(); el.onpointermove = move }
    el.onpointerup = el.onpointercancel = (e) => { el.onpointermove = null; delete el.dataset.on; end(e.type === 'pointercancel') }
    return () => { el.remove(); knob.current = null }
  }, [item.id, ground])
  useEffect(() => { const b = knob.current?.querySelector('b'); if (b) b.textContent = `${item.rot}°` }, [item.rot, item.id])
  const v = useMemo(() => new T.Vector3(), [])
  useFrame(({ camera, size }) => {
    const put = (el: HTMLElement | null | undefined, x: number, z: number) => {
      if (!el) return
      v.set(x, y, z).project(camera); el.style.display = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? '' : 'none'
      el.style.transform = `translate(${((v.x + 1) * size.width) / 2}px,${((1 - v.y) * size.height) / 2}px) translate(-50%,-50%)`
    }
    list.forEach((g, i) => put(nodes.current[i], (g.from.x + g.to.x) / 2000, (g.from.y + g.to.y) / 2000))
    const a = ((item.rot + 90) * Math.PI) / 180; put(knob.current, item.x / 1000 + Math.cos(a) * radius, item.y / 1000 + Math.sin(a) * radius)
  })
  return (
    <>
      {axes && !item.locked && <MoveAxes item={item} />}
      <Outline item={item} bad={bad} />
      <lineSegments geometry={geo} material={side ? lineFocus : lineOk} renderOrder={5} />
      {obstacle && <lineSegments geometry={edges} material={lineFocus} renderOrder={5} raycast={none}
        position={[(obstacle.x + obstacle.w/2)/1000, y, (obstacle.y + obstacle.d/2)/1000]}
        scale={[obstacle.w/1000, 0.012, obstacle.d/1000]}/>}
      <primitive object={ring} position={[item.x / 1000, y, item.y / 1000]} scale={radius} />
    </>
  )
}
