import { Check, ChevronRight, Image, RotateCcw, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import schita from '../assets/schita.webp'
import { area, checks, roomById } from '../model/house'
import { sketchDim, sketchKeys, type SketchKey } from '../model/sketch'
import type { RoomId } from '../model/types'
import { cm, m2 } from '../model/units'
import { setDimension, useDesign, useHouse, useStore } from '../state/store'
import { Btn, CmField, Dialog, cx } from './kit'
import s from './Panels.module.css'

/** What the drawing does not say. Everything else on it adds up. */
const questions: [SketchKey, string][] = [
  ['ceiling', 'Cât e de la podea la tavan?'],
  ['bathDoorY', 'Baie: cât e din colț până la ușă?'],
  ['entryX', 'Hol: cât e din colț până la ușa de intrare?'],
  ['passDoorY', 'Degajament: cât e din colț până la ușa spre camera de zi?'],
  ['balconyDoorW', 'Camera de zi: cât e de lată ușa de balcon?'],
  ['railH', 'Balcon: cât de înalt este parapetul sub geam?'],
]
const rooms: Record<string, RoomId> = { 'Camera de zi': 'living', Dormitor: 'dormitor', Bucătărie: 'bucatarie', Baie: 'baie', 'Hol și debarale': 'hol', Balcon: 'balcon' }
const groups = [...new Set(sketchKeys.map((k) => sketchDim(k).group))]
const focus = (k: SketchKey | null) => { if (useStore.getState().dimFocus !== k) useStore.setState({ dimFocus: k }) }

export function DimsPanel() {
  const house = useHouse(), over = useDesign().house, [sketch, setSketch] = useState(false), [open, setOpen] = useState<string | null>(null)
  const wrong = useMemo(() => checks(house).filter((c) => c.actual !== c.expected), [house])
  const left = questions.filter(([k]) => over[k] === undefined).length
  useEffect(() => () => focus(null), [])
  return (
    <>
      <div className={s.top}>
        <div className={s.titleRow}><h2>Dimensiunile casei</h2><Btn tone="soft" onClick={() => setSketch(true)}><Image />Schița</Btn></div>
        <p className={s.lead}>Planul e desenat după schiță. Dacă măsori acasă și iese altceva, scrie valoarea aici și casa se redesenează la milimetru.</p>
      </div>
      <div className={s.scroll} onPointerLeave={() => focus(null)}>
        <section className={s.todo}>
          <h3>{left ? 'De măsurat acasă' : 'Ai măsurat tot ce lipsea'}</h3>
          <p>Schița nu dă aceste valori. Până le măsori, folosesc estimări.</p>
          {questions.map(([k, q]) => <Row key={k} k={k} label={q} value={over[k]} question />)}
        </section>
        <h3 className={s.sectionTitle}>Pe camere</h3>
        {groups.map((g) => {
          const r = rooms[g] && roomById(house, rooms[g]), changed = sketchKeys.filter((k) => sketchDim(k).group === g && over[k] !== undefined).length
          return (
            <section key={g} className={s.fold}>
              <button type="button" className={s.foldHead} aria-expanded={open === g} onClick={() => { setOpen(open === g ? null : g); focus(null) }}>
                <ChevronRight /><b>{g}</b><small>{r ? `${cm(r.w)} × ${cm(r.d)} · ${m2(area(r))}` : g === 'Înălțimi' ? `tavan ${cm(house.ceiling)}` : ''}{changed > 0 && ` · ${changed} ${changed === 1 ? 'schimbată' : 'schimbate'}`}</small>
              </button>
              {open === g && <div className={s.foldBody}>{sketchKeys.filter((k) => sketchDim(k).group === g).map((k) => <Row key={k} k={k} label={sketchDim(k).label} value={over[k]} />)}</div>}
            </section>
          )
        })}
        {wrong.length > 0 && <div className={s.bad}><TriangleAlert /><div><b>Valorile schimbate nu se mai leagă cu restul schiței</b><ul>{wrong.map((c) => <li key={c.label}>{c.label}: {cm(c.actual)} acum, {cm(c.expected)} pe schiță</li>)}</ul></div></div>}
        <p className={s.note}>Dimensiunile sunt aceleași în toate configurațiile. Mobila rămâne unde ai pus-o.</p>
      </div>
      <Dialog wide open={sketch} onClose={() => setSketch(false)} title="Schița originală"><img className={s.sketch} src={schita} alt="Schița cotată a apartamentului" /></Dialog>
    </>
  )
}
function Row({ k, label, value, question }: { k: SketchKey; label: string; value?: number; question?: boolean }) {
  const d = sketchDim(k), now = useStore((v) => v.dimFocus === k)
  return (
    <div className={cx(s.dim, now && s.dimOn)} data-dim={k} onPointerEnter={() => focus(k)} onFocus={() => focus(k)}>
      <div><span>{question && value !== undefined && <Check aria-label="Măsurat" />}{label}</span>
        {value !== undefined ? <small>{d.source === 'estimat' ? 'Estimat inițial' : 'Pe schiță'}: {cm(d.mm)} cm</small> : null}</div>
      {value !== undefined && <button type="button" aria-label={`Revino la valoarea inițială pentru ${label}`} title="Revino la valoarea inițială" onClick={() => setDimension(k, null)}><RotateCcw /></button>}
      <CmField hideLabel label={label} value={value ?? d.mm} min={5} onCommit={(v) => setDimension(k, Math.min(v, 15000))} />
    </div>
  )
}
