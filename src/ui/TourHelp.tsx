import { X } from 'lucide-react'
import { showHelp, useStore } from '../state/store'
import { Btn } from './kit'
import s from './Joystick.module.css'

const touch = matchMedia('(pointer: coarse)').matches
const rows = touch
  ? [['Privește', 'trage cu degetul pe imagine'], ['Mergi', 'joystickul din colț'], ['Du-te undeva', 'atinge podeaua'], ['Apropie', 'depărtează două degete']]
  : [['Privește', 'trage cu mouse-ul sau două degete pe touchpad'], ['Mergi', 'W A S D sau ↑ ↓'], ['Întoarce-te', '← → sau Q E'], ['Du-te undeva', 'click pe podea'], ['Apropie', 'rotița sau ciupește pe touchpad']]
const air = touch
  ? [['Privește', 'trage cu degetul pe imagine'], ['Zboară', 'joystickul, încotro privești'], ['Urci, cobori', 'săgețile din dreapta'], ['Aterizezi', 'apasă din nou Zbor']]
  : [['Privește', 'trage cu mouse-ul sau două degete pe touchpad'], ['Zboară', 'W A S D, încotro privești'], ['Urci, cobori', 'E și Q'], ['Mai repede', 'ține Shift'], ['Aterizezi', 'G sau butonul Zbor']]
export function TourHelp() {
  const on = useStore((v) => v.help), fly = useStore((v) => v.fly)
  const selected = useStore((v) => !!v.selection.length)
  if (!on) return null
  const tips = selected && !touch
    ? [['Mută obiectul', 'săgeți · 1 cm, Alt · 1 mm, Shift · 10 cm'], ['Deselectează', 'Esc'], ['Mergi', 'W A S D']]
    : fly ? air : rows
  return (
    <section className={s.card} aria-label="Cum te miști în tur">
      <Btn icon aria-label="Închide ajutorul" onClick={() => showHelp(false)}><X /></Btn>
      <dl>{tips.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    </section>
  )
}
