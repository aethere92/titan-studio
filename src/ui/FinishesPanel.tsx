import { useEffect } from 'react'
import herringbone from '../assets/herringbone.webp'
import oak from '../assets/oak.webp'
import { sideList, wallNames } from '../model/describe'
import { floorById, floors, paintById, paints, type Floor } from '../model/finishes'
import { openingRect, roomAt } from '../model/house'
import type { Finish, House, Room, Side } from '../model/types'
import { paint, useDesign, useHouse, useStore } from '../state/store'
import { goRoom } from '../state/teleport'
import { useWalker } from '../state/walker'
import { Chips } from './kit'
import s from './Panels.module.css'

const look = (f: Floor): React.CSSProperties => f.pattern === 'herringbone' ? { backgroundImage: `url(${herringbone})`, backgroundSize: '150px' }
  : f.pattern === 'planks' ? { backgroundImage: `linear-gradient(${f.color}, ${f.color}), url(${oak})`, backgroundBlendMode: 'multiply', backgroundSize: 'auto, 130px' }
  : f.pattern === 'tiles' ? { backgroundColor: f.color, backgroundImage: 'linear-gradient(rgb(0 0 0 / .2) 1px, transparent 1px), linear-gradient(90deg, rgb(0 0 0 / .2) 1px, transparent 1px)', backgroundSize: '22px 22px' }
  : { backgroundColor: f.color }

export function FinishesPanel() {
  const house = useHouse(), finishes = useDesign().finishes, focus = useStore((v) => v.room), painted = useStore((v) => v.paintRoom), surface = useStore((v) => v.surface)
  const view = useStore((v) => v.view), walking = useStore((v) => v.view === 'walk' || (v.view === 'split' && v.splitWalk))
  const here = useWalker((w) => (walking ? roomAt(house, w.x, w.y)?.id : undefined))
  const id = painted ?? (walking ? here : focus) ?? 'living', room = house.rooms.find((r) => r.id === id)!, f = finishes[id], names = wallNames(house, id)
  // In the tour the panel follows the visitor into the next room.
  useEffect(() => { useStore.setState({ paintRoom: walking ? here ?? null : useStore.getState().paintRoom ?? focus ?? 'living' }) }, [here, walking]) // eslint-disable-line
  useEffect(() => () => useStore.setState({ paintRoom: null, surface: 'walls' }), [])
  const set = (v: typeof surface) => useStore.setState({ surface: v }), side = surface !== 'floor' && surface !== 'walls' ? surface : null
  const current = side ? f.sides?.[side] ?? f.walls : f.walls
  return (
    <>
      <div className={s.top}>
        <Chips label="Camera" value={id} options={house.rooms.map((r) => [r.id, r.name])} onChange={(r) => { useStore.setState({ paintRoom: r, surface: side ? 'walls' : surface }); goRoom(r, walking) }} />
      </div>
      <div className={s.scroll}>
        <h3 className={s.sectionTitle}>Ce vopsești sau schimbi</h3>
        <div className={s.pick}>
          <RoomMap house={house} room={room} f={f} side={side} names={names} onPick={set} />
          <div className={s.surfaces} role="group" aria-label="Suprafața">
            <button type="button" aria-pressed={surface === 'floor'} onClick={() => set('floor')}><i style={look(floorById(f.floor))} />Podeaua</button>
            <button type="button" aria-pressed={surface === 'walls'} onClick={() => set('walls')}><i style={{ background: paintById(f.walls).color }} />Toți pereții</button>
            <p>{side ? 'Un singur perete, marcat și în cameră.' : view === 'plan' ? 'Pentru un singur perete, apasă pe el în desen.' : 'Pentru un singur perete, apasă pe el în desen sau direct în 3D.'}</p>
          </div>
        </div>
        {surface === 'floor' ? (
          <section className={s.group}><h3>Podea: {floorById(f.floor).name}</h3>
            <div className={s.floors}>{floors.map((x) => <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={f.floor === x.id} style={look(x)} onClick={() => paint(id, 'floor', x.id)} />)}</div>
          </section>
        ) : (
          <section className={s.group}><h3>{side ? names[side] : 'Toți pereții'}: {paintById(current).name}</h3>
            <div className={s.paints}>{paints.map((x) => <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={current === x.id} style={{ background: x.color }} onClick={() => paint(id, surface, x.id)} />)}</div>
            {side && f.sides?.[side] && <button type="button" className={s.textBtn} onClick={() => paint(id, side, null)}>Fă-l ca restul camerei</button>}
          </section>
        )}
      </div>
    </>
  )
}

/** The room from above. Each wall is a button and shows its colour, windows and doors. */
function RoomMap({ house, room, f, side, names, onPick }: { house: House; room: Room; f: Finish; side: Side | null; names: Record<Side, string>; onPick: (s: Side) => void }) {
  const k = 104 / Math.max(room.w, room.d), w = room.w * k, d = room.d * k, t = 13, X = 16, Y = 16
  const bar: Record<Side, [number, number, number, number]> = { n: [X, Y - t, w, t], s: [X, Y + d, w, t], w: [X - t, Y, t, d], e: [X + w, Y, t, d] }
  const holes = house.walls.flatMap((q) => q.openings.map((o) => ({ kind: o.kind, r: openingRect(q, o) }))).filter(({ r }) => r.x < room.x + room.w + 20 && r.x + r.w > room.x - 20 && r.y < room.y + room.d + 20 && r.y + r.d > room.y - 20)
  return (
    <svg className={s.map} width={w + 32} height={d + 32} role="group" aria-label={`Pereții din ${room.name}`}>
      <rect x={X} y={Y} width={w} height={d} fill={floorById(f.floor).color} opacity=".45" />
      {sideList.map((q) => {
        const [x, y, bw, bh] = bar[q]
        return <rect key={q} className={s.wall} x={x} y={y} width={bw} height={bh} rx={2} fill={paintById(f.sides?.[q] ?? f.walls).color} tabIndex={0} role="button" aria-label={names[q]} aria-pressed={side === q} onClick={() => onPick(q)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(q) } }}><title>{names[q]}</title></rect>
      })}
      <g pointerEvents="none">{holes.map(({ kind, r }, i) => {
        const flat = r.w > r.d, a = Math.max(0, ((flat ? r.x - room.x : r.y - room.y)) * k), b = Math.min(flat ? w : d, (flat ? r.x + r.w - room.x : r.y + r.d - room.y) * k), far = flat ? r.y + r.d / 2 > room.y + room.d / 2 : r.x + r.w / 2 > room.x + room.w / 2
        const off = far ? (flat ? d : w) + t / 2 - 2.5 : -t / 2 - 2.5
        return b > a ? <rect key={i} x={X + (flat ? a : off)} y={Y + (flat ? off : a)} width={flat ? b - a : 5} height={flat ? 5 : b - a} fill={kind === 'door' ? '#8a6a4c' : '#6fb2dd'} rx={1} /> : null
      })}</g>
    </svg>
  )
}
