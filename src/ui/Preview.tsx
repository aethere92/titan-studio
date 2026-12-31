import { memo, useMemo } from 'react'
import { ItemShapes } from '../plan/PlanView'
import { shade } from '../catalog/parts'
import { floorById } from '../model/finishes'
import { openingRect } from '../model/house'
import type { House, RoomId } from '../model/types'
import { parts, type Contents } from '../state/layouts'
import s from './SetupsPanel.module.css'

/** The arranged room from above, drawn from the same data that furnishes it. */
export const Preview = memo(function Preview({ room, data, house }: { room: RoomId; data: Contents; house: House }) {
  const items = useMemo(() => data.items.filter(i => !i.hidden).sort((a, b) => a.z + a.h - b.z - b.h), [data])
  const own = house.rooms.filter((r) => parts(room).includes(r.id)), x = Math.min(...own.map((r) => r.x)) - 130, y = Math.min(...own.map((r) => r.y)) - 130
  const w = Math.max(...own.map((r) => r.x + r.w)) + 130 - x, d = Math.max(...own.map((r) => r.y + r.d)) + 130 - y
  return (
    <svg className={s.preview} preserveAspectRatio="xMidYMid meet" viewBox={`${x} ${y} ${w} ${d}`} aria-hidden="true">
      <rect x={x} y={y} width={w} height={d} fill="var(--wall-2)" />
      {own.map((r) => <rect key={r.id} x={r.x} y={r.y} width={r.w} height={r.d} fill={shade(floorById(data.finishes[r.id]?.floor ?? 'stejar-deschis').color, 1.45)} />)}
      {house.walls.flatMap((q) => q.openings.map((o) => { const r = openingRect(q, o); return <rect key={o.id} x={r.x} y={r.y} width={r.w} height={r.d} fill={o.kind === 'door' ? '#fff' : '#a9d3ec'} /> }))}
      <g stroke="rgb(43 34 56 / .35)" strokeWidth="12">{items.filter((i) => i.product !== 'curtain').map((i) => <g key={i.id} transform={`translate(${i.x} ${i.y}) rotate(${i.rot})`} opacity={i.z > 1100 ? 0.5 : 1}><ItemShapes item={i} /></g>)}</g>
    </svg>
  )
})
