import { DropdownMenu as M } from 'radix-ui'
import { BrickWall, Check, ChevronDown, CircleHelp, DoorClosed, DoorOpen, Footprints, MapPin, MousePointerClick, Orbit, PencilRuler, Plane, Ruler } from 'lucide-react'
import { area, roomAt } from '../model/house'
import type { RoomId } from '../model/types'
import { cm, m2 } from '../model/units'
import { select, showHelp, useHouse, useStore } from '../state/store'
import { goRoom, setFly } from '../state/teleport'
import { useWalker } from '../state/walker'
import { Btn, IconBtn } from './kit'
import { useStage } from './responsive'
import s from './StageTools.module.css'
import menu from './menu.module.css'

const wallModes = { auto: 'Pereți: automat', low: 'Pereți: joși', high: 'Pereți: întregi' } as const
export function StageTools() {
  const view = useStore((v) => v.view), splitWalk = useStore((v) => v.splitWalk), walls = useStore((v) => v.walls)
  const showDims = useStore((v) => v.showDims), measuring = useStore((v) => v.measuring)
  const doors = useStore((v) => v.showDoors), objects = useStore((v) => v.pickObjects), help = useStore((v) => v.help), fly = useStore((v) => v.fly)
  const { plan, scene, split } = useStage(), walking = view === 'walk' || (view === 'split' && splitWalk), orbit = view === '3d' || (view === 'split' && scene && !splitWalk)
  return (
    <>
      <div className={s.left}><RoomPicker walking={walking} /></div>
      {plan && (
        <div className={s.plan} data-split={split || undefined}>
          <IconBtn label="Lanțuri de cote" aria-pressed={showDims} onClick={() => useStore.setState({ showDims: !showDims })}><PencilRuler /></IconBtn>
          <IconBtn label="Măsoară între două puncte" aria-pressed={measuring} onClick={() => { select(null); useStore.setState({ measuring: !measuring }) }}><Ruler /></IconBtn>
        </div>
      )}
      {scene && (
        <div className={s.scene} data-walking={walking || undefined} data-split={split || undefined}>
          {view === 'split' && <IconBtn label={splitWalk ? 'Vezi din exterior' : 'Plimbă-te aici'} aria-pressed={splitWalk} onClick={() => useStore.setState({ splitWalk: !splitWalk })}>{splitWalk ? <Orbit /> : <Footprints />}</IconBtn>}
          {walking && <Btn aria-label="Zbor" aria-pressed={fly} title={fly ? 'Aterizează (G)' : 'Zboară liber, și prin pereți (G)'} onClick={() => setFly(!fly)}><Plane /><span>Zbor</span></Btn>}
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
      <M.Trigger asChild><Btn><MapPin />{current?.name ?? (walking ? 'Alege camera' : 'Toată casa')}<ChevronDown /></Btn></M.Trigger>
      <M.Portal><M.Content className={menu.menu} align="start" sideOffset={6} collisionPadding={8}>
        <M.RadioGroup value={room ?? ''} onValueChange={pick}>
          {!walking && <M.RadioItem value="" className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span>Toată casa</M.RadioItem>}
          {house.rooms.map((r) => <M.RadioItem key={r.id} value={r.id} className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span>{r.name}<small>{cm(r.w)} × {cm(r.d)} · {m2(area(r))}</small></M.RadioItem>)}
        </M.RadioGroup>
      </M.Content></M.Portal>
    </M.Root>
  )
}
