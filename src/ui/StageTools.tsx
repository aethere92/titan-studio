import { DropdownMenu as M, Popover as P } from 'radix-ui'
import { Axis3D, PersonStanding, Scan, Sun, Sunrise, Sunset, Moon, BrickWall, Check, ChevronDown, CircleHelp, DoorClosed, DoorOpen, Footprints, MapPin, MousePointerClick, Orbit, PencilRuler, Plane, Ruler } from 'lucide-react'
import { area, roomAt } from '../model/house'
import type { RoomId } from '../model/types'
import { cm, m2 } from '../model/units'
import { select, showHelp, useHouse, selectionMembers, useDesign, useStore } from '../state/store'
import { standUp, goRoom, setFly } from '../state/teleport'
import { useWalker } from '../state/walker'
import { Btn, IconBtn } from './kit'
import { useStage } from './responsive'
import s from './StageTools.module.css'
import menu from './menu.module.css'

const wallModes = { auto: 'Pereți: automat', low: 'Pereți: joși', high: 'Pereți: întregi' } as const
export function StageTools() {
  const view = useStore((v) => v.view), splitWalk = useStore((v) => v.splitWalk), walls = useStore((v) => v.walls)
  const selection = useStore(v => v.selection), items = useDesign().items
  const axes = useStore(v => v.axes), canMove = useStore(v => !v.replacing && !v.tourFull)
  const movable = selection.length && !selectionMembers(items, selection).some(i => i.locked)
  const marquee = useStore(v => v.marquee), seated = useWalker(w => w.seated)
  const showDims = useStore((v) => v.showDims), measuring = useStore((v) => v.measuring)
  const doors = useStore((v) => v.showDoors), objects = useStore((v) => v.pickObjects), help = useStore((v) => v.help), fly = useStore((v) => v.fly)
  const { plan, scene, split } = useStage(), walking = view === 'walk' || (view === 'split' && splitWalk), orbit = view === '3d' || (view === 'split' && scene && !splitWalk)
  return (
    <>
      <div className={s.left}><RoomPicker walking={walking} />{scene && !split && <DayTime />}</div>
      {plan && (
        <div className={s.plan} data-split={split || undefined}>
          <IconBtn label="Selectează prin dreptunghi" aria-pressed={marquee} onClick={() => useStore.setState({marquee: !marquee, measuring: false})}><Scan /></IconBtn>
          <IconBtn label="Lanțuri de cote" aria-pressed={showDims} onClick={() => useStore.setState({ showDims: !showDims })}><PencilRuler /></IconBtn>
          <IconBtn label="Măsoară între două puncte" aria-pressed={measuring} onClick={() => { select(null); useStore.setState({ measuring: !measuring, marquee: false }) }}><Ruler /></IconBtn>
        </div>
      )}
      {scene && canMove && !!movable && <div className={s.axisTool}>
        <IconBtn label="Axe 3D" aria-pressed={axes} onClick={() => useStore.setState({ axes: !axes })}><Axis3D /></IconBtn>
      </div>}
      {scene && (
        <div className={s.scene} data-walking={walking || undefined} data-split={split || undefined}>
          {orbit && !plan && <IconBtn label="Selectează prin dreptunghi" aria-pressed={marquee} onClick={() => useStore.setState({marquee: !marquee, measuring: false})}><Scan /></IconBtn>}
          {split && <DayTime />}
          {view === 'split' && <IconBtn label={splitWalk ? 'Vezi din exterior' : 'Plimbă-te aici'} aria-pressed={splitWalk} onClick={() => useStore.setState({ splitWalk: !splitWalk })}>{splitWalk ? <Orbit /> : <Footprints />}</IconBtn>}
          {walking && seated && <IconBtn label="Ridică-te" onClick={standUp}><PersonStanding /></IconBtn>}
          {walking && !seated && <Btn aria-label="Zbor" aria-pressed={fly} title={fly ? 'Aterizează (G)' : 'Zboară liber, și prin pereți (G)'} onClick={() => setFly(!fly)}><Plane /><span>Zbor</span></Btn>}
          <Btn aria-label="Uși" aria-pressed={doors} title={doors ? 'Ascunde ușile' : 'Arată ușile'} onClick={() => useStore.setState({ showDoors: !doors })}>{doors ? <DoorClosed /> : <DoorOpen />}<span>Uși</span></Btn>
          {walking && <IconBtn label={objects ? 'Click-ul selectează obiecte. Apasă ca să mergi din nou' : 'Selectează obiecte cu click'} aria-pressed={objects} onClick={() => { select(null); useStore.setState({ pickObjects: !objects }) }}><MousePointerClick /></IconBtn>}
          {walking && <IconBtn label="Cum mă mișc" aria-pressed={help} onClick={() => showHelp(!help)}><CircleHelp /></IconBtn>}
          {orbit && (
            <M.Root modal={false}>
              <M.Trigger asChild><Btn icon aria-label={wallModes[walls]} title={wallModes[walls]}><BrickWall /></Btn></M.Trigger>
              <M.Portal><M.Content className={menu.menu} align="end" sideOffset={6}>
                <M.RadioGroup value={walls} onValueChange={(v) => useStore.setState({ walls: v as 'auto' })}>
                  {Object.entries(wallModes).map(([k, label]) => <M.RadioItem key={k} value={k} className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span>{label}</M.RadioItem>)}
                </M.RadioGroup>
              </M.Content></M.Portal>
            </M.Root>
          )}
        </div>
      )}
    </>
  )
}

export function RoomPicker({ walking = false }: { walking?: boolean }) {
  const house = useHouse(), focus = useStore((v) => v.room), here = useWalker((w) => (walking ? roomAt(house, w.x, w.y)?.id : undefined))
  const room = walking ? here : focus, current = house.rooms.find((r) => r.id === room)
  const pick = (id: string) => goRoom((id || null) as RoomId | null, walking)
  return (
    <M.Root modal={false}>
      <M.Trigger asChild><Btn aria-label={current?.name ?? (walking ? 'Alege camera' : 'Toată casa')}><MapPin /><span>{current?.name ?? (walking ? 'Alege camera' : 'Toată casa')}</span><ChevronDown /></Btn></M.Trigger>
      <M.Portal><M.Content className={menu.menu} align="start" sideOffset={6} collisionPadding={8}>
        <M.RadioGroup value={room ?? ''} onValueChange={pick}>
          {!walking && <M.RadioItem value="" className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span>Toată casa</M.RadioItem>}
          {house.rooms.map((r) => <M.RadioItem key={r.id} value={r.id} className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span>{r.name}<small>{cm(r.w)} × {cm(r.d)} · {m2(area(r))}</small></M.RadioItem>)}
        </M.RadioGroup>
      </M.Content></M.Portal>
    </M.Root>
  )
}

const periods = [
  [7, 'Dimineață', Sunrise], [13, 'Prânz', Sun], [19, 'Apus', Sunset], [22, 'Noapte', Moon],
] as const

function DayTime() {
  const minutes = useStore(v => v.minutes), hour = Math.floor(minutes / 60)
  const time = [hour, minutes % 60].map(n => String(n).padStart(2, '0')).join(':')
  const Icon = hour < 6 || hour >= 21 ? Moon : hour < 10 ? Sunrise : hour < 17 ? Sun : Sunset
  return (
    <P.Root>
      <P.Trigger asChild><Btn className={s.clock} title="Ora zilei" aria-label={`Ora zilei, ${time}`}><Icon /><span>{time}</span></Btn></P.Trigger>
      <P.Portal>
        <P.Content aria-label="Lumina în apartament" className={s.light} align="start" sideOffset={8} collisionPadding={8}>
          <div><strong>Ora zilei</strong><output>{time}</output></div>
          <input type="range" min={0} max={1425} step={15} value={minutes} aria-label="Ora zilei" aria-valuetext={time} onChange={e => useStore.setState({ minutes: e.target.valueAsNumber })} />
          <div>{periods.map(([h, label, Symbol]) => (
            <button type="button" key={h} aria-pressed={minutes === h * 60} onClick={() => useStore.setState({ minutes: h * 60 })}><Symbol />{label}</button>
          ))}</div>
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}
