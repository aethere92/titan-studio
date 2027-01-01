import { RemoveModel } from './RemoveModel'
import { portable } from '../model/editor'
import { publicFile } from '../pages'
import { ArrowLeft, ArrowLeftRight, Plus, Search, X } from 'lucide-react'
import { savedOnDevice, useLibrary } from '../cloud/library'
import { lazy, Suspense, memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { customId, categories, products, productById, type Category, type Product } from '../catalog/products'
import { getHouse, roomAt, roomById } from '../model/house'
import { autoPlace, insideRoom, lookPoint, newItem, orient, placeNear } from '../model/placement'
import type { Item } from '../model/types'
import { cm } from '../model/units'
import { filters } from '../state/session'
import { useWalker } from '../state/walker'
import { dropPoint, viewCenter } from '../state/drop'
import {
  addItem,
  begin,
  design,
  end,
  moveItem,
  patchItem,
  replaceItem,
  select,
  toast,
  useDesign,
  useHouse,
  useStore,
} from '../state/store'
import { Btn, Chips, IconBtn } from './kit'
import s from './Panels.module.css'

const ImportModel = lazy(() => import('./ImportModel'))
const PAGE = 30
const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('-', ' ')
const index = new Map(products.map(p => [p.id, plain([p.name, p.type, p.brand, p.cat, cm(p.w), cm(p.d)].join(' '))]))

function place(p: Product) {
  const st = useStore.getState()
  if (st.preview) return void toast('Salvează întâi amenajarea nouă.')
  if (st.incoming) return void toast('Salvează copia primită ca să o poți edita.')
  const d = design(),
    h = getHouse(d.house),
    walking = st.view === 'walk' || (st.view === 'split' && st.splitWalk),
    gaze = walking ? lookPoint(h, useWalker.getState(), st.fly) : null,
    center = viewCenter(p, st.view !== 'plan') ?? (st.view === 'split' ? viewCenter(p, false) : null),
    point = gaze?.point ?? center,
    room = gaze?.room ?? (point && roomAt(h, point.x, point.y)) ?? (st.room && roomById(h, st.room))
  if (!room) return toast('Îndreaptă vederea spre o cameră sau alege una din listă.')
  const middle = { x: room.x + room.w / 2, y: room.y + room.d / 2 }
  const aim = center?.rot !== undefined && roomAt(h, center.x, center.y)?.id === room.id ? center : (point ?? middle)
  const at = placeNear(p, room, h, d.items, aim)
  const fresh = newItem(p)
  addItem(at ?? { ...fresh, z: portable(fresh) ? 0 : fresh.z, ...insideRoom(aim, room, p.w, p.d) })
  if (at && !at.z && portable(at)) return toast('N-am găsit un blat liber. Trage obiectul pe suprafața dorită.')
  toast(at ? `${p.name} · adăugat în ${room.name}` : `${p.name} nu are loc liber în ${room.name}. Verifică poziția.`)
}
/** Mouse: drag a card straight into the plan or the 3D room; it snaps while it moves. */
function startDrag(p: Product, e: React.PointerEvent) {
  if (e.pointerType !== 'mouse' || e.button !== 0) return
  const x0 = e.clientX,
    y0 = e.clientY
  let id: string | null = null,
    went = false
  const move = (m: PointerEvent) => {
    if (!went && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return
    if (!went) {
      went = true
      document.body.style.cursor = 'grabbing'
    }
    const at = dropPoint(m.clientX, m.clientY, p)
    if (!at) {
      if (id) {
        end(true)
        select(null)
        id = null
      }
      return
    }
    if (!id) {
      begin()
      const fresh = newItem(p)
      id = addItem({ ...fresh, z: portable(fresh) ? 0 : fresh.z, ...at })
      if (!id) return stop()
    }
    patchItem(id, { ...at, rot: at.rot ?? orient(p, at, getHouse(design().house)) })
    moveItem(id, at.x, at.y, 120)
  }
  const stop = () => {
    document.body.style.cursor = ''
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', up)
  }
  const up = (u: PointerEvent) => {
    stop()
    end(u.type === 'pointercancel')
    if (went) addEventListener('click', c => c.stopPropagation(), { capture: true, once: true })
  }
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
}

export function CatalogPanel({ target }: { target?: Item }) {
  const [importing, setImporting] = useState(false)
  const { models, published } = useLibrary()
  const cloud = useStore(s => s.cloud)
  const replacing = target && productById(target.product)
  const mode = target ? 'replacement' : 'catalog'
  const [initial] = useState(() => filters[mode])
  const [q, setQ] = useState(initial?.q ?? ''),
    [cat, setCat] = useState<Category | 'device' | null>(initial ? initial.cat : (replacing?.cat ?? null))
  const [fits, setFits] = useState(initial?.fits ?? false),
    [limit, setLimit] = useState(initial?.limit ?? PAGE)
  const house = useHouse(),
    items = useDesign().items,
    roomId = useStore(v => v.room),
    room = roomId && roomById(house, roomId)
  const query = useDeferredValue(q),
    list = useRef<HTMLDivElement>(null)
  const found = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean)
    const catalog =
      cat === 'device' ? models.filter(p => savedOnDevice(p.id)) : [...models.filter(p => !cloud || published.has(p.id)), ...products]
    return catalog.filter(
      p =>
        p.id !== replacing?.id &&
        (!cat || cat === 'device' || p.cat === cat) &&
        words.every(w => (index.get(p.id) ?? plain(p.name + ' GLB Decor')).includes(w)),
    )
  }, [query, cat, replacing, models, cloud, published])
  const shown = useMemo(
    () => (fits && room ? found.filter(p => autoPlace(p, room, house, items)) : found),
    [found, fits, room, house, items],
  )
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      list.current?.scrollTo(0, initial?.top ?? 0)
      return
    }
    setLimit(PAGE)
    list.current?.scrollTo(0, 0)
  }, [query, cat, fits, roomId, initial])
  useEffect(() => {
    filters[mode] = { q, cat, fits, limit, top: list.current?.scrollTop ?? 0 }
    return () => {
      delete filters[mode]
    }
  }, [q, cat, fits, limit, mode])
  return (
    <>
      <div className={s.top}>
        {replacing && (
          <div className={s.replace}>
            <IconBtn label="Renunță la înlocuire" onClick={() => useStore.setState({ replacing: false })}>
              <ArrowLeft />
            </IconBtn>
            <div>
              <h3>Înlocuiește · {replacing.name}</h3>
              <p>Se păstrează poziția și unghiul.</p>
            </div>
          </div>
        )}
        {importing && (
          <Suspense fallback={<p>Se deschide…</p>}>
            <ImportModel close={() => setImporting(false)} place={place} />
          </Suspense>
        )}
        <div className={s.find}>
          <label className={s.search}>
            <Search />
            <input
              type="search"
              placeholder="Caută: canapea, BILLY, 80 cm"
              aria-label="Caută în catalog"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            {q && (
              <button type="button" aria-label="Șterge căutarea" onClick={() => setQ('')}>
                <X />
              </button>
            )}
          </label>
          {!target && (
            <Btn tone="soft" onClick={() => setImporting(true)}>
              + GLB
            </Btn>
          )}
        </div>
        <Chips
          label="Categoria"
          value={cat ?? ''}
          options={[['', 'Toate'], ['device', 'Pe dispozitiv'], ...categories.map(c => [c, c] as const)]}
          onChange={c => setCat((c || null) as Category | 'device' | null)}
        />
        {!target && room && (
          <label className={s.fits}>
            <input type="checkbox" checked={fits} onChange={() => setFits(!fits)} />
            Doar ce încape liber în {room.name}
          </label>
        )}
      </div>
      <div
        ref={list}
        className={s.scroll}
        onScroll={e => {
          const t = e.currentTarget
          if (filters[mode]) filters[mode].top = t.scrollTop
          if (t.scrollTop + t.clientHeight > t.scrollHeight - 400 && limit < shown.length) setLimit(limit + PAGE)
        }}
      >
        {shown.length ? (
          <div className={s.cards}>
            {shown.slice(0, limit).map(p =>
              cat === 'device' && !target ? (
                <div key={p.id} className={s.deviceCard}>
                  <Card p={p} replace={false} localOnly={cloud && !published.has(p.id)} />
                  <RemoveModel product={p} />
                </div>
              ) : (
                <Card key={p.id} p={p} replace={!!target} localOnly={cloud && cat === 'device' && !published.has(p.id)} />
              ),
            )}
          </div>
        ) : (
          <p className={s.empty}>
            {cat === 'device' && !models.some(p => savedOnDevice(p.id))
              ? 'Nu ai obiecte salvate în acest browser. Folosește „+ GLB” din Obiecte pentru a importa un model.'
              : fits
                ? 'Nimic din listă nu mai încape liber în cameră. Oprește filtrul sau eliberează spațiu.'
                : 'Niciun obiect găsit. Încearcă un cuvânt mai scurt sau altă categorie.'}
          </p>
        )}
      </div>
    </>
  )
}
const Card = memo(function Card({ p, replace, localOnly }: { p: Product; replace: boolean; localOnly: boolean }) {
  return (
    <button
      type="button"
      className={s.card}
      data-product={p.id}
      disabled={localOnly}
      onPointerDown={replace || localOnly ? undefined : e => startDrag(p, e)}
      onClick={() => (replace ? replaceItem(p) : place(p))}
      aria-label={`${localOnly ? 'Doar local' : replace ? 'Înlocuiește cu' : 'Adaugă'} ${p.name}, ${cm(p.w)} pe ${cm(p.d)} pe ${cm(p.h)} centimetri`}
    >
      <span className={s.pic}>
        {customId(p.id) && !p.thumbnail ? (
          <span className={s.glb}>GLB</span>
        ) : (
          <img
            src={p.thumbnail ?? publicFile(`thumbs/${p.id}.webp`)}
            alt=""
            width={220}
            height={160}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        )}
        {!localOnly && (replace ? <ArrowLeftRight /> : <Plus />)}
      </span>
      <b>{p.name}</b>
      <small>
        {cm(p.w)} × {cm(p.d)} × {cm(p.h)}
      </small>
      {localOnly && <small>Publică din „+ GLB” pentru cloud</small>}
      {p.brand && <small>{p.brand}</small>}
    </button>
  )
})
