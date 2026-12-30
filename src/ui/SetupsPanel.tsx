import { Check } from 'lucide-react'
import { memo, useMemo } from 'react'
import { ItemShapes } from '../plan/PlanView'
import { shade } from '../catalog/parts'
import { floorById } from '../model/finishes'
import { openingRect, roomAt } from '../model/house'
import type { House, RoomId } from '../model/types'
import { covers, isCurrent, setupItems, setups, type Setup } from '../state/setups'
import { applySetup, toast, useDesign, useHouse, useStore } from '../state/store'
import { goRoom } from '../state/teleport'
import { useWalker } from '../state/walker'
import { Chips, cx } from './kit'
import s from './Panels.module.css'

const rooms = [...new Set(setups.map((x) => x.room))]
export function SetupsPanel() {
  const house = useHouse(), design = useDesign(), focus = useStore((v) => v.room), locked = useStore((v) => !!v.incoming)
  const walking = useStore((v) => v.view === 'walk' || (v.view === 'split' && v.splitWalk)), fly = useStore((v) => v.fly)
  const here = useWalker((w) => (walking ? roomAt(house, w.x, w.y)?.id : undefined)), at = walking ? here : focus
  const near = at === 'degajament' ? 'baie' : at, room = near && rooms.includes(near) ? near : 'living'
  const list = useMemo(() => setups.filter((x) => x.room === room), [room])
  const go = (id: RoomId) => goRoom(id, walking && !fly)
  return (
    <>
      <div className={s.top}>
        <Chips label="Camera" value={room} options={rooms.map((id) => [id, house.rooms.find((r) => r.id === id)!.name])} onChange={go} />
        <p className={s.lead}>Alegi o amenajare și ea înlocuiește mobila din camera asta. Restul casei rămâne la fel, iar pasul se poate anula.</p>
      </div>
      <div className={s.scroll}>
        <div className={s.setups}>
          {list.map((x) => {
            const on = isCurrent(design, x)
            return (
              <button key={x.id} type="button" className={cx(s.setup, on && s.setupOn)} data-setup={x.id} aria-pressed={on}
                onClick={() => { if (locked) return toast('Salvează varianta primită ca să o poți edita.'); if (on) return; applySetup(x); go(x.room); toast(`${x.name}. Nu-ți place? Apasă Anulează.`) }}>
                <Preview setup={x} house={house} />
                <span><b>{x.name}</b>{on && <em><Check />În cameră acum</em>}<small>{x.why}</small></span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

/** The arranged room from above, drawn from the same data that furnishes it. */
const Preview = memo(function Preview({ setup, house }: { setup: Setup; house: House }) {
  const items = useMemo(() => setupItems(setup, house).sort((a, b) => a.z + a.h - b.z - b.h), [setup, house])
  const own = house.rooms.filter((r) => covers(setup).includes(r.id)), x = Math.min(...own.map((r) => r.x)) - 130, y = Math.min(...own.map((r) => r.y)) - 130
  const w = Math.max(...own.map((r) => r.x + r.w)) + 130 - x, d = Math.max(...own.map((r) => r.y + r.d)) + 130 - y
  return (
    <svg className={s.preview} viewBox={`${x} ${y} ${w} ${d}`} aria-hidden="true">
      <rect x={x} y={y} width={w} height={d} fill="var(--wall-2)" />
      {own.map((r) => <rect key={r.id} x={r.x} y={r.y} width={r.w} height={r.d} fill={shade(floorById('stejar-deschis').color, 1.45)} />)}
      {house.walls.flatMap((q) => q.openings.map((o) => { const r = openingRect(q, o); return <rect key={o.id} x={r.x} y={r.y} width={r.w} height={r.d} fill={o.kind === 'door' ? '#fff' : '#a9d3ec'} /> }))}
      <g stroke="rgb(43 34 56 / .35)" strokeWidth="12">{items.filter((i) => i.product !== 'curtain').map((i) => <g key={i.id} transform={`translate(${i.x} ${i.y}) rotate(${i.rot})`} opacity={i.z > 1100 ? 0.5 : 1}><ItemShapes item={i} /></g>)}</g>
    </svg>
  )
})
