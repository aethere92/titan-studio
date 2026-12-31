import { EditTools } from './EditTools'
import { ArrowLeftRight, ListChecks, LockKeyhole, ArrowUpRight, ChevronDown, ChevronUp, CopyPlus, RotateCcw, RotateCw, Trash2, TriangleAlert, X } from 'lucide-react'
import { useMemo } from 'react'
import { equipment, productById, swatches } from '../catalog/products'
import { roomAt } from '../model/house'
import { gaps, issues } from '../model/placement'
import type { Item, Side } from '../model/types'
import { dims } from '../model/units'
import { duplicateItem, nudge, pickItem, patchItem, removeItem, rotateItem, select, useDesign, useHouse, useStore } from '../state/store'
import { isPhone } from './responsive'
import { Btn, CmField, cx, IconBtn } from './kit'
import s from './Inspector.module.css'

const sideName: Record<Side, string> = { w: 'Stânga', e: 'Dreapta', n: 'Sus', s: 'Jos' }
const turn = (v: number) => ((v % 360) + 360) % 360
export function Inspector({ item }: { item: Item }) {
  const house = useHouse(), items = useDesign().items, p = productById(item.product)!
  const selection = useStore(v => v.selection), multi = useStore(v => v.multi)
  const open = useStore(v => v.details ?? (!isPhone() && v.view !== 'split'))
  const bad = useMemo(() => issues(item, house, items, item.id), [item, house, items])
  const free = useMemo(() => gaps(item, house, items, item.id), [item, house, items])
  if (selection.length > 1 || multi) {
    return <GroupInspector items={items.filter(i => selection.includes(i.id))} multi={multi} />
  }
  const room = roomAt(house, item.x, item.y)
  const setGap = (side: Side, mm: number) => {
    const g = free.find((x) => x.side === side)!, d = Math.max(0, mm) - g.dist
    patchItem(item.id, side === 'w' ? { x: item.x + d } : side === 'e' ? { x: item.x - d } : side === 'n' ? { y: item.y + d } : { y: item.y - d })
  }
  const field = (label: string, value: number, set: (v: number) => void, o: Partial<Parameters<typeof CmField>[0]> = {}) => <CmField key={label} label={label} value={value} disabled={item.locked} onCommit={set} onStep={(v) => nudge(() => set(v))} {...o} />
  return (
    <aside data-drawer className={s.card} data-open={open || undefined} aria-label={`Obiect selectat: ${p.name}`}>
      <div className={s.head}>
        <div><h2>{p.name}</h2>{/* One line that changes its text, so a warning never moves the drawer or the picture above it. */}
          <p role="status" className={cx(bad.length > 0 && s.bad)} title={bad.map((b) => b.text).join('\n') || undefined}>{bad.length ? <><TriangleAlert />{bad.map((b) => b.text).join(' · ')}</> : [p.brand, room?.name, dims(item)].filter(Boolean).join(' · ')}</p></div>
        <Btn icon aria-label="Deselectează" onClick={() => select(null)}><X /></Btn>
      </div>
      <div className={s.turn}>
        <IconBtn disabled={item.locked} label="Rotește 90° spre stânga" tone="soft" onClick={() => rotateItem(item.id, -90)}><RotateCcw /></IconBtn>
        <input disabled={item.locked} type="range" min={0} max={360} step={5} value={item.rot} aria-label="Rotire" style={{ '--at': `${(item.rot / 360) * 100}%` } as React.CSSProperties} onChange={(e) => { const v = Number(e.target.value); nudge(() => patchItem(item.id, { rot: turn(v) })) }} />
        <IconBtn disabled={item.locked} label="Rotește 90° spre dreapta" tone="soft" onClick={() => rotateItem(item.id, 90)}><RotateCw /></IconBtn>
        {field('Unghi', item.rot, (v) => patchItem(item.id, { rot: turn(v) }), { unit: '°', min: -360, hideLabel: true })}
      </div>
      <div className={s.actions}>
        <Btn tone="soft" onClick={() => duplicateItem(item.id)}><CopyPlus />Duplică</Btn>
        <Btn disabled={item.locked} tone="danger" onClick={() => removeItem(item.id)}><Trash2 />Șterge</Btn>
        <Btn aria-expanded={open} onClick={() => useStore.setState({ details: !open })}>Detalii{open ? <ChevronDown /> : <ChevronUp />}</Btn>
      </div>
      <div className={s.tools}>
        <Btn tone="soft" onClick={() => useStore.setState({ multi: true })}><ListChecks />Selectare multiplă</Btn>
        <Btn tone="soft" disabled={item.locked} onClick={() => useStore.setState({ replacing: true })}><ArrowLeftRight />Înlocuiește</Btn>
      </div>
      <div className={s.details}>
        <div className={s.flags}>
          <label><input type="checkbox" checked={!!item.owned} onChange={e => patchItem(item.id, { owned: e.target.checked })} />Dețin piesa</label>
          <label><input type="checkbox" checked={!!item.locked} onChange={e => patchItem(item.id, { locked: e.target.checked })} />Blochează poziția</label>
        </div>
        <EditTools items={[item]} />
        <h3>Spațiu liber în jur, ca pe plan</h3>
        <div className={s.grid2}>
          {(['w', 'e', 'n', 's'] as Side[]).map((side) => { const g = free.find((x) => x.side === side); return g ? field(sideName[side], g.dist, (v) => setGap(side, v)) : <span key={side} /> })}
          {field('De la podea', item.z, (v) => patchItem(item.id, { z: Math.min(v, 5000) }))}
        </div>
        {p.note && <p className={s.tip}>{p.note}</p>}
        {p.brand && !equipment.includes(p) ? null : <>
          <h3>Dimensiuni</h3>
          <div className={s.grid3}>{([['w', 'Lățime'], ['d', 'Adâncime'], ['h', 'Înălțime']] as const).map(([k, label]) => field(label, item[k], (v) => patchItem(item.id, { [k]: Math.min(v, k === 'h' ? 5000 : 8000) }), { min: 10 }))}</div>
        </>}
        {!p.model && (!equipment.includes(p) || !p.brand) && <><h3>Culoare</h3>
          <div className={s.colors}>{swatches.map((c) => <button key={c} type="button" style={{ background: c }} aria-label={`Culoare ${c}`} aria-pressed={(item.color ?? p.color) === c} className={cx((item.color ?? p.color) === c && s.on)} onClick={() => patchItem(item.id, { color: c })} />)}</div></>}
        {p.url && <a className={s.shop} href={p.url} target="_blank" rel="noopener noreferrer">Vezi la {p.brand}<ArrowUpRight /></a>}
        <p className={s.tip}>Mută obiectul cu săgețile sau derulează peste o valoare. Pasul este de 1 cm, cu Alt de 1 mm și cu Shift de 10 cm.</p>
      </div>
    </aside>
  )
}

function GroupInspector({ items, multi }: { items: Item[]; multi: boolean }) {
  const house = useHouse(), all = useDesign().items
  const locked = items.some(i => i.locked)
  return (
    <aside data-drawer className={cx(s.card, s.group)} aria-label="Selectare multiplă">
      <div className={s.head}>
        <h2>{items.length === 1 ? 'Un obiect selectat' : items.length + ' obiecte selectate'}</h2>
        <IconBtn label="Deselectează tot" onClick={() => select(null)}><X /></IconBtn>
      </div>
      <p className={s.hint}>{multi ? 'Atinge obiectele pentru a le adăuga sau scoate.' : isPhone() ? 'Folosește „Adaugă piese” pentru selecție.' : 'Shift + click schimbă selecția.'} Trage de o piesă pentru a muta grupul.</p>
      {locked && <p className={s.warning}>Scoate piesele blocate pentru a muta grupul.</p>}
      <EditTools items={items} />
      <div className={s.members}>
        {items.map(i => {
          const label = productById(i.product)!.name, conflict = issues(i, house, all, i.id)[0]
          return <div key={i.id}>
            <span>{i.locked && <LockKeyhole />}{label}{conflict && <small className={s.warning}>{conflict.text}</small>}</span>
            <IconBtn label={'Scoate din selecție · ' + label} onClick={() => pickItem(i.id, true)}><X /></IconBtn>
          </div>
        })}
      </div>
      <Btn tone="soft" aria-pressed={multi} onClick={() => useStore.setState({ multi: !multi })}>
        <ListChecks />{multi ? 'Încheie selectarea' : 'Adaugă piese'}
      </Btn>
    </aside>
  )
}
