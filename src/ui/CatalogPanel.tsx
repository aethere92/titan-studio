import { portable } from '../model/editor'
import { publicFile } from '../pages'
import { ArrowLeft, ArrowLeftRight, Plus, Search, X } from 'lucide-react'
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { categories, products, productById, type Category, type Product } from '../catalog/products'
import { getHouse, roomById } from '../model/house'
import { autoPlace, newItem, orient } from '../model/placement'
import type { Item, RoomId } from '../model/types'
import { cm } from '../model/units'
import { filters } from '../state/session'
import { dropPoint } from '../state/drop'
import { addItem, begin, design, end, moveItem, patchItem, replaceItem, select, toast, useDesign, useHouse, useStore } from '../state/store'
import { Chips, IconBtn } from './kit'
import s from './Panels.module.css'

const homeRoom: Partial<Record<Category, RoomId>> = { Paturi: 'dormitor', Bucătărie: 'bucatarie', Baie: 'baie' }
const PAGE = 30
const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('-', ' ')
const index = new Map(products.map((p) => [p.id, plain([p.name, p.type, p.brand, p.cat, cm(p.w), cm(p.d)].join(' '))]))

function place(p: Product) {
  const st = useStore.getState(); if (st.preview) return void toast('Salvează întâi amenajarea nouă.')
  if (st.incoming) return void toast('Salvează copia primită ca să o poți edita.')
  const d = design(), h = getHouse(d.house), room = roomById(h, st.room ?? homeRoom[p.cat] ?? 'living'), at = autoPlace(p, room, h, d.items)
  const fresh = newItem(p)
  addItem(at ?? { ...fresh, z: portable(fresh) ? 0 : fresh.z, x: room.x + room.w / 2, y: room.y + room.d / 2 })
  if (at && !at.z && portable(at)) return toast('N-am găsit un blat liber. Trage obiectul pe suprafața dorită.')
  toast(at ? `${p.name} · adăugat în ${room.name}` : `${p.name} nu are loc liber în ${room.name}. L-am pus în centru.`)
}
/** Mouse: drag a card straight into the plan or the 3D room; it snaps while it moves. */
function startDrag(p: Product, e: React.PointerEvent) {
  if (e.pointerType !== 'mouse' || e.button !== 0) return
  const x0 = e.clientX, y0 = e.clientY; let id: string | null = null, went = false
  const move = (m: PointerEvent) => {
    if (!went && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return
    if (!went) { went = true; document.body.style.cursor = 'grabbing' }
    const at = dropPoint(m.clientX, m.clientY, p)
    if (!at) { if (id) { end(true); select(null); id = null } return }
    if (!id) { begin(); const fresh = newItem(p); id = addItem({ ...fresh, z: portable(fresh) ? 0 : fresh.z, ...at }); if (!id) return stop() }
    patchItem(id, { ...at, rot: at.rot ?? orient(p, at, getHouse(design().house)) }); moveItem(id, at.x, at.y, 120)
  }
  const stop = () => { document.body.style.cursor = ''; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  const up = (u: PointerEvent) => { stop(); end(u.type === 'pointercancel'); if (went) addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true }) }
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
}

export function CatalogPanel({ target }: { target?: Item }) {
  const replacing = target && productById(target.product)
  const mode = target ? 'replacement' : 'catalog'
  const [initial] = useState(() => filters[mode])
  const [q, setQ] = useState(initial?.q ?? ''), [cat, setCat] = useState<Category | null>(initial ? initial.cat : replacing?.cat ?? null)
  const [fits, setFits] = useState(initial?.fits ?? false), [limit, setLimit] = useState(initial?.limit ?? PAGE)
  const house = useHouse(), items = useDesign().items, roomId = useStore((v) => v.room), room = roomId && roomById(house, roomId)
  const query = useDeferredValue(q), list = useRef<HTMLDivElement>(null)
  const found = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean)
    return products.filter((p) => p.id !== replacing?.id && (!cat || p.cat === cat) && words.every((w) => index.get(p.id)!.includes(w)))
  }, [query, cat, replacing])
  const shown = useMemo(() => (fits && room ? found.filter((p) => autoPlace(p, room, house, items)) : found), [found, fits, room, house, items])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; list.current?.scrollTo(0, initial?.top ?? 0); return }
    setLimit(PAGE); list.current?.scrollTo(0, 0)
  }, [query, cat, fits, roomId, initial])
  useEffect(() => {
    filters[mode] = { q, cat, fits, limit, top: list.current?.scrollTop ?? 0 }
    return () => { delete filters[mode] }
  }, [q, cat, fits, limit, mode])
  return (
    <>
      <div className={s.top}>
        {replacing && <div className={s.replace}>
          <IconBtn label="Renunță la înlocuire" onClick={() => useStore.setState({ replacing: false })}><ArrowLeft /></IconBtn>
          <div><h3>Înlocuiește · {replacing.name}</h3><p>Se păstrează poziția și unghiul.</p></div>
        </div>}
        <label className={s.search}><Search /><input type="search" placeholder="Caută: canapea, BILLY, 80 cm" aria-label="Caută în catalog" value={q} onChange={(e) => setQ(e.target.value)} />{q && <button type="button" aria-label="Șterge căutarea" onClick={() => setQ('')}><X /></button>}</label>
        <Chips label="Categoria" value={cat ?? ''} options={[['', 'Toate'], ...categories.map((c) => [c, c] as const)]} onChange={(c) => setCat((c || null) as Category | null)} />
        {!target && room && <label className={s.fits}><input type="checkbox" checked={fits} onChange={() => setFits(!fits)} />Doar ce încape liber în {room.name}</label>}
      </div>
      <div ref={list} className={s.scroll} onScroll={(e) => { const t = e.currentTarget; if (filters[mode]) filters[mode].top = t.scrollTop; if (t.scrollTop + t.clientHeight > t.scrollHeight - 400 && limit < shown.length) setLimit(limit + PAGE) }}>
        {shown.length ? <div className={s.cards}>{shown.slice(0, limit).map((p) => <Card key={p.id} p={p} replace={!!target} />)}</div>
          : <p className={s.empty}>{fits ? 'Nimic din listă nu mai încape liber în cameră. Oprește filtrul sau eliberează spațiu.' : 'Niciun obiect găsit. Încearcă un cuvânt mai scurt sau altă categorie.'}</p>}
      </div>
    </>
  )
}
const Card = memo(function Card({ p, replace }: { p: Product; replace: boolean }) {
  return (
    <button type="button" className={s.card} data-product={p.id} onPointerDown={replace ? undefined : (e) => startDrag(p, e)} onClick={() => replace ? replaceItem(p) : place(p)} aria-label={`${replace ? 'Înlocuiește cu' : 'Adaugă'} ${p.name}, ${cm(p.w)} pe ${cm(p.d)} pe ${cm(p.h)} centimetri`}>
      <span className={s.pic}><img src={publicFile(`thumbs/${p.id}.webp`)} alt="" width={220} height={160} loading="lazy" decoding="async" draggable={false} />{replace ? <ArrowLeftRight /> : <Plus />}</span>
      <b>{p.name}</b><small>{cm(p.w)} × {cm(p.d)} × {cm(p.h)}</small>{p.brand && <small>{p.brand}</small>}
    </button>
  )
})
