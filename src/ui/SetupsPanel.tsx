import { Check, ChevronDown, Eye, Star, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { roomAt, roomById } from '../model/house'
import { issues } from '../model/placement'
import type { RoomId } from '../model/types'
import { productById } from '../catalog/products'
import { addLayout, leavePreview, previewSetup, useLayout } from '../state/layoutActions'
import { capture, rooms, zone } from '../state/layouts'
import { setups, withSetup } from '../state/setups'
import { useApartment, useHouse, useStore } from '../state/store'
import { goRoom } from '../state/teleport'
import { useWalker } from '../state/walker'
import { Btn, cx, Dialog } from './kit'
import { LayoutMenu, NameDialog, NewLayout, stamp } from './LayoutMenu'
import { Preview } from './Preview'
import { isPhone } from './responsive'
import s from './SetupsPanel.module.css'

export function SetupsPanel() {
  const shared = useStore(v=>v.cloud)
  const a = useApartment(), house = useHouse()
  const focus = useStore(v => v.room), incoming = useStore(v => v.incoming), saving = useStore(v => v.saving)
  const walking = useStore(v => v.view === 'walk' || (v.view === 'split' && v.splitWalk)), fly = useStore(v => v.fly)
  const here = useWalker(w => walking ? roomAt(house, w.x, w.y)?.id : undefined)
  const preview = useStore(v => v.preview)
  const room = preview?.setup.room ?? zone((fly ? focus : here) ?? focus ?? 'living')
  const go = (r: RoomId) => goRoom(r, walking && !fly)
  const list = a.layouts.filter(l => l.room === room).sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite))
  const active = list.find(l => l.active)!
  const templates = useMemo(() => setups.filter(x => x.room === room).map(x => ({
    setup: x, data: capture(withSetup({ ...a.design, items: [] }, x), room),
  })), [room, house, a.design.finishes])
  if (incoming) return <p className={s.info}>Salvează copia primită sau închide-o ca să revii la amenajările tale.</p>
  return <>
    <div className={s.top}>
      <select aria-label="Camera" value={room} onChange={e => { leavePreview(); go(e.target.value as RoomId) }}>
        {rooms.map(r => <option key={r} value={r}>{r === 'baie' ? 'Baie și degajament' : roomById(house, r).name}</option>)}
      </select><ChevronDown />
    </div>
    <div key={room} className={s.scroll}>
      <p className={s.info}>Proiectul „{a.name}” cuprinde tot apartamentul. O amenajare păstrează mobilierul și finisajele unei camere.</p>
      <details className={s.guide}><summary>Cum modific o cameră?</summary>Alege o variantă și mută obiectele în plan sau în 3D. Schimbă materialele din „Finisaje”. Editările se salvează automat{shared ? ' pentru toți colaboratorii' : ' pe dispozitiv'}. Pentru a păstra originalul, apasă „Amenajare nouă” înainte să editezi.</details>
      <div className={s.heading}><h3>Amenajările mele</h3><span>{list.length}</span></div>
      {list.map(l => {
        const on = l.active && !preview
        return <div key={l.id} className={cx(s.row, on && s.active)}>
          <button type="button" className={s.card} aria-pressed={on} onClick={() => { if (!on) useLayout(l.id); go(room) }}>
            <Preview house={house} room={room} data={l.data} />
            <span><b>{l.favorite && <Star aria-label="Preferată" fill="currentColor" />}{l.name}</b>
              <small>{l.data.items.length} obiecte · {stamp(l.updated)}</small>
              {on && <em><Check />Activă · {saving === 'error' ? 'Salvare eșuată' : saving === 'pending' ? 'Se salvează…' : shared ? 'În cloud' : 'Salvată local'}</em>}
              {!on && <em>Activează în proiect</em>}
            </span>
          </button>
          {!preview && <LayoutMenu layout={l} only={list.length === 1} />}
        </div>
      })}
      {!preview && <NewLayout layout={active} />}
      {templates.length > 0 && <>
        <div className={s.heading}><h3>Inspirație</h3><span>{templates.length}</span></div>
        <p className={s.info}>Încearcă un șablon fără să schimbi amenajarea salvată.</p>
        {templates.map(({ setup, data }) => {
          const on = preview?.setup.id === setup.id
          return <div className={cx(s.row, on && s.active)} key={setup.id}>
            <button type="button" className={s.card} data-setup={setup.id} aria-pressed={on}
              onClick={() => {
                previewSetup(setup, preview?.keepOwned)
                go(room)
                if (isPhone()) useStore.setState({ panel: null })
              }}>
              <Preview room={room} data={data} house={house} />
              <span><b>{setup.name}</b><small>{setup.why}</small><em><Eye />{on ? 'În previzualizare' : 'Previzualizează'}</em></span>
            </button>
          </div>
        })}
      </>}
    </div>
  </>
}

export function PreviewBar() {
  const { setup, keepOwned, design } = useStore(v => v.preview)!
  const a = useApartment(), house = useHouse(), room = setup.room
  const [naming, setNaming] = useState(false)
  const original = a.layouts.find(l => l.active && l.room === room)!
  const conflicts = useMemo(() => capture(design, room).items.flatMap(i => {
    const problem = issues(i, house, design.items, i.id)[0]
    return problem ? [productById(i.product)?.name + ' · ' + problem.text] : []
  }), [design, house, room])
  const [report, setReport] = useState(false)

  const taken = (n: string) => a.layouts.some(l => l.room === room && l.name === n)
  let name = setup.name, count = 2
  while (taken(name)) name = setup.name + ' · ' + count++
  return <section className={s.bar} aria-label="Previzualizare">
    <strong><Eye />Previzualizare · {setup.name}</strong>
    {original.data.items.some(i => i.owned && !i.locked) &&
      <label><input type="checkbox" checked={keepOwned} onChange={e => previewSetup(setup, e.target.checked)} />Păstrează piesele deținute</label>}
    {conflicts.length > 0 && <Btn onClick={() => setReport(true)}><TriangleAlert />De verificat ({conflicts.length})</Btn>}
    <div><Btn onClick={leavePreview}>Revino</Btn><Btn tone="primary" onClick={() => setNaming(true)}>Salvează ca nouă</Btn></div>
    {naming && <NameDialog title="Salvează ca amenajare nouă" initial={name} close={() => setNaming(false)} save={n => addLayout(room, n)} />}
    <Dialog open={report} title="Poziții de verificat" onClose={() => setReport(false)}>
      {conflicts.map((c, i) => <p key={i}>{c}</p>)}
    </Dialog>
  </section>
}
