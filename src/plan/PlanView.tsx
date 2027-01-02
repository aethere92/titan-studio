import { ChecksPlan } from './ChecksPlan'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { parts, shade, type Part } from '../catalog/parts'
import { isFlat, productById } from '../catalog/products'
import { itemBounds } from '../model/geometry'
import { dimLine } from '../model/describe'
import { area, openingRect, roomAt, roomById } from '../model/house'
import { floorById, paintById } from '../model/finishes'
import { gaps, issues } from '../model/placement'
import type { Finishes, House, Item, Opening, Point, Rect, Side, Wall } from '../model/types'
import { cm, m2 } from '../model/units'
import { cameras } from '../state/session'
import { registerDrop } from '../state/drop'
import { additive, begin, end, moveItem, pickItem, select, selectMany, turnItem, useDesign, useHouse, useSelected, useStore } from '../state/store'
import { useWalker } from '../state/walker'
import { wheelKind, swipe, zoomFactor, safariPinch } from '../state/wheel'
import s from './PlanView.module.css'

/** Below this pane height the chains would crowd out the plan itself. */
const CHAINS_MIN = 430
interface Cam { x: number; y: number; k: number }
const pad = (r: Rect, n: number): Rect => ({ x: r.x - n, y: r.y - n, w: r.w + 2 * n, d: r.d + 2 * n })

export function PlanView() {
  const house = useHouse(), design = useDesign(), selected = useSelected()
  const selection = useStore(v => v.selection), multi = useStore(v => v.multi), replacing = useStore(v => v.replacing)
  const room = useStore((st) => st.room), showDims = useStore((st) => st.showDims), measuring = useStore((st) => st.measuring)
  const view = useStore((st) => st.view), splitWalk = useStore((st) => st.splitWalk), dragging = useStore((st) => st.dragging), dims = useStore((st) => !!st.dimFocus)
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [resume] = useState(() => cameras.plan?.room === room ? cameras.plan : undefined)
  const [cam, setCam] = useState<Cam>(resume ?? { x: 0, y: 0, k: 10 })
  const live = useRef({ cam, size }); live.current = { cam, size }
  const moved = useRef(!!resume)

  const fit = useCallback((w: number, h: number) => {
    if (!w || !h) return
    // Screen space kept free for the floating buttons and, when shown, the dimension chains.
    const chains = !room && showDims && h > CHAINS_MIN, side = room ? 20 : chains ? 48 : 14, top = 66 + (chains ? 52 : 0), bottom = room ? 14 : chains ? 48 : 14
    const r = room ? pad(roomById(house, room), 350) : house.bounds
    const k = Math.max(r.w / Math.max(80, w - 2 * side), r.d / Math.max(80, h - top - bottom))
    setCam({ x: r.x + r.w / 2, y: r.y + r.d / 2 - ((top - bottom) / 2) * k, k })
  }, [house, room, showDims])
  const fitRef = useRef(fit); fitRef.current = fit

  useLayoutEffect(() => {
    const el = svg.current!
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight
      setSize({ w, h }); if (!moved.current) fitRef.current(w, h)
    })
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const framing = useRef({ room, showDims })
  useLayoutEffect(() => {
    if (framing.current.room !== room || framing.current.showDims !== showDims) {
      moved.current = false
      framing.current = { room, showDims }
      fitRef.current(live.current.size.w, live.current.size.h)
    }
    cameras.plan = moved.current ? { ...cam, room } : undefined
  }, [room, showDims, cam])

  const toPlan = useCallback((cx: number, cy: number): Point => {
    const r = svg.current!.getBoundingClientRect(), { cam: c, size: z } = live.current
    return { x: c.x + (cx - r.left - z.w / 2) * c.k, y: c.y + (cy - r.top - z.h / 2) * c.k }
  }, [])
  useEffect(() => registerDrop(svg.current as unknown as HTMLElement, toPlan), [toPlan])

  const zoom = useCallback((f: number, cx: number, cy: number) => {
    moved.current = true
    const r = svg.current!.getBoundingClientRect()
    const dx = cx - r.left - r.width / 2, dy = cy - r.top - r.height / 2
    setCam(c => {
      const k = Math.max(1.2, Math.min(40, c.k * f))
      return { k, x: c.x + dx * (c.k - k), y: c.y + dy * (c.k - k) }
    })
  }, [])
  useEffect(() => {
    const el = svg.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (wheelKind(e) !== 'pad') return zoom(zoomFactor(e), e.clientX, e.clientY)
      const [dx,dy] = swipe(e.deltaX,e.deltaY)
      moved.current = true
      setCam(c => ({ ...c, x: c.x + dx * c.k, y: c.y + dy * c.k }))
    }
    const removePinch = safariPinch(el, zoom)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { removePinch(); el.removeEventListener('wheel', wheel) }
  }, [zoom])

  /* One pointer drags an object or pans; two pointers pinch. */
  const pointers = useRef(new Map<number, Point>())
  const act = useRef<{ mode: 'box' | 'pan' | 'item' | 'rotate'; id?: string; dx: number; dy: number; start: Point; went: boolean } | null>(null)
  const [box, setBox] = useState<Rect>()
  const selectionBox = (start: Point, e: React.PointerEvent): Rect => {
    const p = toPlan(start.x, start.y), q = toPlan(e.clientX, e.clientY)
    return { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(p.x - q.x), d: Math.abs(p.y - q.y) }
  }
  const [measure, setMeasure] = useState<{ a?: Point; b?: Point; done?: boolean }>({})
  useEffect(() => setMeasure({}), [measuring])

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 2) return
    svg.current!.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size > 1) { setBox(undefined); if (act.current?.mode !== 'pan') end(true); act.current = { mode: 'pan', dx: 0, dy: 0, start: { x: 0, y: 0 }, went: true }; return }
    const start = { x: e.clientX, y: e.clientY }, target = e.target as Element
    const id = measuring || replacing ? undefined : target.closest('[data-item]')?.getAttribute('data-item') ?? undefined
    if (!measuring && !replacing && (useStore.getState().marquee || (!id && e.shiftKey))) {
      act.current = { mode:'box', start, dx:0, dy:0, went:false }
    } else if (target.closest('[data-rotate]') && selected) act.current = { mode: 'rotate', id: selected.id, dx: 0, dy: 0, start, went: false }
    else if (id && (selection.includes(id) || (e.pointerType === 'mouse' && !multi && !additive(e)))) {
      const it = design.items.find((i) => i.id === id)!, p = toPlan(e.clientX, e.clientY)
      if (!selection.includes(id)) select(id)
      act.current = { mode: 'item', id, dx: it.x - p.x, dy: it.y - p.y, start, went: false }
    } else act.current = { mode: 'pan', id, dx: 0, dy: 0, start, went: false }
  }
  const move = (e: React.PointerEvent) => {
    const last = pointers.current.get(e.pointerId), a = act.current
    if (measuring && measure.a && !measure.done) setMeasure((m) => ({ ...m, b: corner(toPlan(e.clientX, e.clientY), house, live.current.cam.k * 12, m.a) }))
    if (!last || !a) return
    const now = { x: e.clientX, y: e.clientY }
    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)![1]
      const before = Math.hypot(last.x - other.x, last.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y)
      pointers.current.set(e.pointerId, now)
      zoom(before / Math.max(1, after), (now.x + other.x) / 2, (now.y + other.y) / 2)
      const k = live.current.cam.k; setCam((c) => ({ ...c, x: c.x - ((now.x - last.x) / 2) * k, y: c.y - ((now.y - last.y) / 2) * k }))
      return
    }
    if (!a.went && Math.hypot(now.x - a.start.x, now.y - a.start.y) < (e.pointerType === 'mouse' ? 3 : 7)) return
    if (a.mode === 'box') {
      setBox(selectionBox(a.start, e))
      return
    }
    if (!a.went) { a.went = true; if (a.mode !== 'pan') begin() }
    pointers.current.set(e.pointerId, now)
    const k = live.current.cam.k
    if (a.mode === 'pan') { moved.current = true; setCam((c) => ({ ...c, x: c.x - (now.x - last.x) * k, y: c.y - (now.y - last.y) * k })) }
    else if (a.mode === 'item') { const p = toPlan(now.x, now.y); moveItem(a.id!, p.x + a.dx, p.y + a.dy, e.altKey ? 0 : Math.min(150, 9 * k)) }
    else if (selected) {
      const p = toPlan(now.x, now.y), deg = (Math.atan2(p.y - selected.y, p.x - selected.x) * 180) / Math.PI + 90
      turnItem(selected.id, deg, e.altKey)
    }
  }
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    const a = act.current; if (pointers.current.size) return
    act.current = null; end(e.type === 'pointercancel')
    if (a?.mode === 'box') {
      if (e.type !== 'pointercancel') {
        const box = selectionBox(a.start, e)
        const ids = sorted.filter(i => {
          const b = itemBounds(i)
          return b.x>=box.x && b.y>=box.y && b.x+b.w<=box.x+box.w && b.y+b.d<=box.y+box.d
        }).map(i => i.id)
        selectMany(e.shiftKey ? [...selection,...ids] : ids)
      }
      setBox(undefined); useStore.setState({marquee:false}); return
    }
    if (!a || a.went || e.type === 'pointercancel') return
    if (measuring) {
      const p = corner(toPlan(e.clientX, e.clientY), house, live.current.cam.k * 12, measure.done ? undefined : measure.a)
      setMeasure((m) => (!m.a || m.done ? { a: p } : { a: m.a, b: p, done: true }))
    } else if (a.id && a.mode !== 'rotate' && (a.mode === 'pan' || multi || additive(e))) {
      pickItem(a.id, additive(e))
    } else if (a.mode === 'pan' && !replacing) {
      select(null)
      if (!a.id && useStore.getState().panel === 'finishes') pickSurface(toPlan(e.clientX, e.clientY))
    }
  }

  /** With the finishes panel open, a click near a wall picks that wall, elsewhere the floor. */
  const pickSurface = (p: Point) => {
    const reach = Math.max(160, 14 * live.current.cam.k), r = house.rooms.find((q) => p.x > q.x - 90 && p.x < q.x + q.w + 90 && p.y > q.y - 90 && p.y < q.y + q.d + 90 && roomAt(house, Math.max(q.x, Math.min(q.x + q.w, p.x)), Math.max(q.y, Math.min(q.y + q.d, p.y)))?.id === q.id)
    if (!r) return
    const near = ([['n', p.y - r.y], ['s', r.y + r.d - p.y], ['w', p.x - r.x], ['e', r.x + r.w - p.x]] as const).toSorted((a, b) => a[1] - b[1])[0]
    useStore.setState({ paintRoom: r.id, surface: near[1] < Math.min(reach, Math.min(r.w, r.d) * 0.3) ? near[0] : 'floor' })
  }
  const hovered = useStore(v=>v.hoverItem)
  const locate = useStore(v=>v.locate)
  const lastLocate = useRef(locate)
  useLayoutEffect(()=>{
    if(!locate || locate===lastLocate.current)return
    lastLocate.current=locate
    moved.current=true
    setCam({x:locate.x,y:locate.y,k:Math.max(2,Math.max(locate.w,locate.d)*2.5/Math.max(100,Math.min(size.w,size.h)))})
  },[locate,size])
  const k = cam.k, vb = `${cam.x - (size.w / 2) * k} ${cam.y - (size.h / 2) * k} ${size.w * k || 1} ${size.h * k || 1}`
  const sorted = useMemo(() => design.items.filter(i => !i.hidden).sort((a, b) => a.z + a.h - b.z - b.h), [design.items])
  const showWalker = view === 'walk' || (view === 'split' && splitWalk)

  return (
    <div className={s.wrap}>
      <svg ref={svg} className={s.svg} data-measuring={measuring || undefined} data-dragging={dragging || undefined} viewBox={vb} role="application" aria-label="Planul apartamentului"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <Structure house={house} finishes={design.finishes} />
        {sorted.map((i) => <PlanItem key={i.id} item={i} />)}
        <ChecksPlan />
        <Openings house={house} />
        <Marked house={house} k={k} />
        <Labels house={house} k={k} hide={!!selected || measuring || dims} />
        {showDims && !room && size.h > CHAINS_MIN && <Chains house={house} k={k} />}
        {sorted.filter(i=>i.id===hovered).map(i=><rect key={i.id} transform={`translate(${i.x} ${i.y}) rotate(${i.rot})`} x={-i.w/2} y={-i.d/2} width={i.w} height={i.d} pointerEvents="none" stroke="var(--accent)" strokeWidth={3*k} fill="var(--accent)" fillOpacity={.2}/>)}
        <DimFocus house={house} k={k} />
        {selected && (selection.length > 1 || multi || replacing
          ? sorted.filter(i => selection.includes(i.id)).map(i =>
            <g key={i.id} data-selected-item={i.id} pointerEvents="none" transform={`translate(${i.x} ${i.y}) rotate(${i.rot})`}
              className={issues(i, house, design.items, i.id).length ? s.bad : s.sel}>
              <rect x={-i.w / 2} y={-i.d / 2} width={i.w} height={i.d} />
            </g>)
          : <Selection item={selected} house={house} items={design.items} k={k} />)}
        {measuring && measure.a && <Measure a={measure.a} b={measure.b} k={k} />}
        {box && <rect x={box.x} y={box.y} width={box.w} height={box.d} stroke="var(--accent)" strokeWidth={2*k} fill="var(--accent)" fillOpacity=".15" pointerEvents="none" />}
        {showWalker && <WalkerMark k={k} />}
      </svg>
      {measuring && <p className={s.hint} role="status">{!measure.a ? 'Alege primul punct' : measure.done ? 'Apasă pentru o măsurătoare nouă' : 'Alege al doilea punct'}</p>}
    </div>
  )
}

/** Measuring points stick to wall corners and faces; the second one also stays aligned with the first. */
function corner(p: Point, house: House, reach: number, from?: Point): Point {
  const out = { x: Math.round(p.x), y: Math.round(p.y) }
  const xs: number[] = from ? [from.x] : [], ys: number[] = from ? [from.y] : []
  for (const r of [...house.walls, ...house.solids]) {
    if (p.y > r.y - reach && p.y < r.y + r.d + reach) xs.push(r.x, r.x + r.w)
    if (p.x > r.x - reach && p.x < r.x + r.w + reach) ys.push(r.y, r.y + r.d)
    if ('openings' in r) for (const o of r.openings) (r.axis === 'x' ? (Math.abs(p.y - r.y - r.d / 2) < r.d / 2 + reach ? xs : []) : Math.abs(p.x - r.x - r.w / 2) < r.w / 2 + reach ? ys : []).push(o.start, o.start + o.width)
  }
  for (const [axis, all] of [['x', xs], ['y', ys]] as const) {
    let best = reach; for (const v of all) if (Math.abs(v - p[axis]) < best) { best = Math.abs(v - p[axis]); out[axis] = v }
  }
  return out
}

const sides: Side[] = ['n', 'e', 's', 'w']
const bar = (r: Rect, side: Side, t: number) => side === 'n' ? [r.x, r.y, r.w, t] : side === 's' ? [r.x, r.y + r.d - t, r.w, t] : side === 'w' ? [r.x, r.y, t, r.d] : [r.x + r.w - t, r.y, t, r.d]
/** The surface being painted. */
function Marked({ house, k }: { house: House; k: number }) {
  const id = useStore((v) => (v.panel === 'finishes' ? v.paintRoom : null)), surface = useStore((v) => v.surface)
  if (!id) return null
  const r = roomById(house, id), [x, y, w, h] = surface === 'floor' || surface === 'walls' ? [r.x, r.y, r.w, r.d] : bar(r, surface, Math.max(60, 6 * k))
  return <rect className={s.marked} fillOpacity={surface === 'walls' ? 0 : 1} x={x} y={y} width={w} height={h} />
}
/** The dimension pointed at in the panel. */
function DimFocus({ house, k }: { house: House; k: number }) {
  const key = useStore((v) => v.dimFocus), line = key && dimLine(key, house)
  if (!line) return null
  const [a, b] = line
  return <g className={s.focus}>{[a, b].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4.5 * k} />)}<DimLine a={a} b={b} k={k} text={cm(Math.hypot(a.x - b.x, a.y - b.y)) + ' cm'} tone="focus" /></g>
}
/** Drops shapes completely covered by something higher, so a bookcase is one rectangle and not fifty. */
function fromAbove(list: Part[]) {
  const top = (q: Part) => q.z + q.h, sorted = list.toSorted((a, b) => top(a) - top(b))
  return sorted.filter((q, i) => !sorted.slice(i + 1).some((o) => o.shape === 'box' && !o.glass && (o.r ?? 0) < 25 && Math.abs(q.x - o.x) + q.w / 2 <= o.w / 2 + 1 && Math.abs(q.y - o.y) + q.d / 2 <= o.d / 2 + 1))
}

const Structure = memo(function Structure({ house, finishes }: { house: House; finishes: Finishes }) {
  return (
    <g>
      <defs>
        <pattern id="hatch" width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V90" stroke="var(--ink)" strokeWidth="14" opacity=".45" /></pattern>
      </defs>
      {house.rooms.map(r => {
        const { color, tile } = floorById(finishes[r.id].floor)
        return <g key={r.id}>
          <rect x={r.x} y={r.y} width={r.w} height={r.d} fill={shade(color, 1.45)} />
          {tile && <>
            <pattern id={`joint-${r.id}`} x={r.x} y={r.y + r.d} width={tile.width} height={tile.height} patternUnits="userSpaceOnUse">
              <path d={`M0 ${tile.height}V0H${tile.width}`} fill="none" stroke="var(--ink)" strokeWidth="9" opacity=".16" />
            </pattern>
            <rect x={r.x} y={r.y} width={r.w} height={r.d} fill={`url(#joint-${r.id})`} />
          </>}
        </g>
      })}
      {house.walls.map((w) => <rect key={w.id} x={w.x} y={w.y} width={w.w} height={w.d} fill={w.kind === 'interior' ? 'var(--wall-2)' : 'var(--wall)'} />)}
      {house.solids.map((w) => w.kind === 'column'
        ? <rect key={w.id} x={w.x} y={w.y} width={w.w} height={w.d} fill="var(--wall)" />
        : <g key={w.id}><rect x={w.x} y={w.y} width={w.w} height={w.d} fill="#fff" /><rect x={w.x} y={w.y} width={w.w} height={w.d} fill="url(#hatch)" /></g>)}
      {house.rooms.flatMap((r) => {
        const f = finishes[r.id], plain = paintById(f.walls)
        return sides.flatMap((q) => { const c = f.sides?.[q] ? paintById(f.sides[q]!) : plain; if (c.id === 'alb') return []; const [x, y, w, h] = bar(r, q, 34); return [<rect key={r.id + q} x={x} y={y} width={w} height={h} fill={c.color} />] })
      })}
    </g>
  )
})

export const Openings = memo(function Openings({ house }: { house: House }) {
  return <g className={s.openings}>{house.walls.flatMap((w) => w.openings.map((o) => <OpeningMark key={o.id} w={w} o={o} />))}</g>
})
function OpeningMark({ w, o }: { w: Wall; o: Opening }) {
  const r = openingRect(w, o)
  const gap = <rect x={r.x} y={r.y} width={r.w} height={r.d} fill="#fff" />
  if (!o.hinge) {
    const c = w.axis === 'x' ? r.y + r.d / 2 : r.x + r.w / 2
    return <g>{gap}{o.id === 'f-balcon' && [1, 2, 3].map(i => <rect key={i} x={r.x + r.w * i / 4 - 20} y={r.y} width={40} height={r.d} fill="var(--wall)" />)}<rect x={r.x} y={r.y} width={r.w} height={r.d} className={s.line} />{[-18, 18].map((d) => <line key={d} className={s.line} {...(w.axis === 'x' ? { x1: r.x, x2: r.x + r.w, y1: c + d, y2: c + d } : { y1: r.y, y2: r.y + r.d, x1: c + d, x2: c + d })} />)}</g>
  }
  const hinge = o.hinge === 'start' ? o.start : o.start + o.width, free = o.hinge === 'start' ? o.start + o.width : o.start
  const face = w.axis === 'x' ? (o.swing! > 0 ? r.y + r.d : r.y) : o.swing! > 0 ? r.x + r.w : r.x, tip = face + o.swing! * o.width
  const P = (along: number, across: number) => (w.axis === 'x' ? `${along} ${across}` : `${across} ${along}`)
  const sweep = (o.hinge === 'start') === (o.swing! > 0) ? 1 : 0
  return <g>{gap}<path className={s.leaf} d={`M${P(hinge, face)}L${P(hinge, tip)}`} /><path className={s.swing} d={`M${P(hinge, tip)}A${o.width} ${o.width} 0 0 ${w.axis === 'x' ? 1 - sweep : sweep} ${P(free, face)}`} /></g>
}

/** What an object looks like from above, around its own centre. */
export const ItemShapes = memo(function ItemShapes({ item }: { item: Item }) {
  const p = productById(item.product)
  const shapes = useMemo(() => (p ? fromAbove(parts(p, item, item.color ?? p.color)) : []), [p, item.w, item.d, item.h, item.color, item.kitchen, item.living])
  if (!p) return null
  return (
    <>
      {shapes.map((q, i) => q.shape === 'box'
        ? <rect key={i} x={q.x - q.w / 2} y={q.y - q.d / 2} width={q.w} height={q.d} rx={Math.min(q.r ?? 0, q.w / 2, q.d / 2)} fill={shade(q.color, isFlat(p) ? 1.3 : 1.15)} />
        : <ellipse key={i} cx={q.x} cy={q.y} rx={q.w / 2} ry={q.d / 2} fill={shade(q.color, 1.15)} />)}
    </>
  )
})
const PlanItem = memo(function PlanItem({ item }: { item: Item }) {
  const p = productById(item.product)
  if (!p) return null
  return (
    <g data-item={item.id} data-product={p.id} className={s.item} transform={`translate(${item.x} ${item.y}) rotate(${item.rot})`} opacity={item.z > 1300 ? 0.55 : 1}>
      <title>{p.name}</title>
      <rect x={-item.w / 2} y={-item.d / 2} width={item.w} height={item.d} fill="transparent" stroke="none" />
      <ItemShapes item={item} />
    </g>
  )
})

function Labels({ house, k, hide }: { house: House; k: number; hide: boolean }) {
  return (
    <g className={s.labels} opacity={hide ? 0.35 : 1}>
      {house.rooms.map((r) => {
        const wide = r.w / k > 88, tall = r.d / k > 46
        const x = r.x + r.w / 2, y = r.y + r.d / 2, small = !wide
        const fs = small ? Math.min(11, (r.w / k - 6) / (r.name.length * 0.58)) : 13
        if (!tall || fs < 6.5) return null
        return (
          <g key={r.id} transform={`translate(${x} ${y}) scale(${k})`}>
            <text className={s.name} y={small ? 4 : -4} fontSize={fs}>{r.name}</text>
            {!small && <text className={s.sub} y={11} fontSize="11">{r.w / k > 130 ? `${cm(r.w)} × ${cm(r.d)} · ${m2(area(r))}` : m2(area(r))}</text>}
          </g>
        )
      })}
    </g>
  )
}

function DimLine({ a, b, k, text, tone = 'chain', out = 1 }: { out?: 1 | -1; a: Point; b: Point; k: number; text: string; tone?: 'chain' | 'gap' | 'measure' | 'focus' }) {
  const vertical = Math.abs(a.x - b.x) < Math.abs(a.y - b.y), len = Math.hypot(a.x - b.x, a.y - b.y) / k
  const t = vertical ? [4, 0] : [0, 4], fs = tone === 'chain' ? 11 : 12, tw = text.length * fs * 0.6 + 8
  const inside = len > tw + 6
  const off = inside ? [0, 0] : vertical ? [out * (tone === 'chain' ? 12 : tw / 2 + 6), 0] : [0, -out * 13]
  return (
    <g className={s[tone]}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {[a, b].map((p, i) => <line key={i} x1={p.x - t[0] * k} y1={p.y - t[1] * k} x2={p.x + t[0] * k} y2={p.y + t[1] * k} />)}
      {(tone !== 'chain' || len > tw * 0.62) && <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) scale(${k}) translate(${off[0]} ${off[1]}) ${vertical && tone === 'chain' ? 'rotate(-90)' : ''}`}>
        <rect x={-tw / 2} y={-8.5} width={tw} height={17} rx={4} /><text y={4} fontSize={fs}>{text}</text>
      </g>}
    </g>
  )
}

/** Dimension chains around the apartment, in the order used on the original drawing. */
const Chains = memo(function Chains({ house, k }: { house: House; k: number }) {
  const p = house.p, R = (id: Parameters<typeof roomById>[1]) => roomById(house, id)
  const liv = R('living'), kit = R('bucatarie'), bal = R('balcon'), hol = R('hol'), deb = R('debara1'), bath = R('baie'), deg = R('degajament')
  const b = house.bounds, top = b.y - 20 * k, left = b.x - 20 * k, bottom = b.y + b.d + 20 * k, right = b.x + b.w + 20 * k, far = 22 * k
  const h = (y: number, stops: number[]) => stops.slice(1).map((x, i) => <DimLine key={y + ':' + i} a={{ x: stops[i], y }} b={{ x, y }} k={k} text={cm(x - stops[i])} out={y > b.y ? -1 : 1} />)
  const v = (x: number, stops: number[]) => stops.slice(1).map((y, i) => <DimLine key={x + '|' + i} a={{ x, y: stops[i] }} b={{ x, y }} k={k} text={cm(y - stops[i])} out={x < b.x ? -1 : 1} />)
  const wl = p.bedWinL, ll = liv.x + p.livWinL, kl = kit.x + p.kitWinL
  return (
    <g>
      {h(top, [0, bath.w, deg.x, deg.x + deg.w, liv.x, liv.x + liv.w, hol.x, hol.x + hol.w, deb.x, deb.x + deb.w])}
      {h(top - far, [0, p.bedroomW, liv.x, liv.x + liv.w, hol.x, deb.x + deb.w])}
      {h(bottom, [0, wl, wl + p.bedWinW, p.bedroomW, liv.x, ll, ll + p.livWinW, liv.x + liv.w, kit.x, kl, kl + p.kitWinW, kit.x + kit.w])}
      {v(left, [0, p.bathZoneD, p.bathZoneD + p.wallThin, liv.d, bal.y, bal.y + bal.d])}
      {v(right, [0, hol.d, kit.y, kit.y + kit.d, kit.y + kit.d + p.wallFacade])}
    </g>
  )
})

function Selection({ item, house, items, k }: { item: Item; house: House; items: Item[]; k: number }) {
  const bad = issues(item, house, items, item.id).length > 0
  const focus = useStore(v => v.gapFocus)
  const b = itemBounds(item), g = gaps(item, house, items, item.id).filter(x => x.dist > 0 || (focus?.id === item.id && focus.side === x.side))
  const active = focus?.id === item.id && g.find(x=>x.side===focus.side)
  const obstacle = active && active.obstacle
  const hy = -item.d / 2 - 34 * k, turning = useStore((v) => v.dragging)
  return (
    <g>
      {obstacle && <rect x={obstacle.x} y={obstacle.y} width={obstacle.w} height={obstacle.d} stroke="var(--warn)" fill="var(--warn)" fillOpacity={0.15} strokeWidth={2*k} pointerEvents="none"/>}
      {g.map((x) => <DimLine key={x.side} a={x.from} b={x.to} k={k} text={cm(x.dist)} tone={active === x ? 'focus' : 'gap'} />)}
      {item.rot % 90 !== 0 && <rect className={s.aabb} x={b.x} y={b.y} width={b.w} height={b.d} />}
      <g transform={`translate(${item.x} ${item.y}) rotate(${item.rot})`} className={bad ? s.bad : s.sel}>
        <rect x={-item.w / 2} y={-item.d / 2} width={item.w} height={item.d} pointerEvents="none" />
        <line x1={0} x2={0} y1={-item.d / 2} y2={hy} />
        <g data-rotate className={s.handle}><circle cy={hy} r={24 * k} fill="transparent" stroke="none" /><circle cy={hy} r={14 * k} /><g transform={`translate(0 ${hy}) scale(${k * 0.72}) translate(-12 -12)`}><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /></g></g>
      </g>
      {(turning || item.rot % 90 !== 0) && <g className={s.angle} transform={`translate(${item.x} ${item.y}) scale(${k})`}><rect x={-23} y={-12} width={46} height={24} rx={7} /><text y={5} fontSize={13}>{item.rot}°</text></g>}
    </g>
  )
}
function Measure({ a, b, k }: { a: Point; b?: Point; k: number }) {
  return <g className={s.measure}><circle cx={a.x} cy={a.y} r={4 * k} />{b && <><circle cx={b.x} cy={b.y} r={4 * k} /><DimLine a={a} b={b} k={k} text={cm(Math.hypot(a.x - b.x, a.y - b.y)) + ' cm'} tone="measure" /></>}</g>
}
function WalkerMark({ k }: { k: number }) {
  const ref = useRef<SVGGElement>(null)
  useEffect(() => {
    const put = () => { const w = useWalker.getState(); ref.current?.setAttribute('transform', `translate(${w.x} ${w.y}) rotate(${(-w.yaw * 180) / Math.PI}) scale(${k})`) }
    put(); return useWalker.subscribe(put)
  }, [k])
  return <g ref={ref} className={s.walker}><path d="M0 0L-16 34A38 38 0 0 0 16 34Z" /><circle r="7" /></g>
}
