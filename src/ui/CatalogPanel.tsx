import { RemoveModel } from './RemoveModel'
import { portable } from '../model/editor'
import { publicFile } from '../pages'
import {
  ArrowLeft,
  ArrowLeftRight,
  Plus,
  Search,
  X,
  Upload,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Heart,
  History,
  CopyPlus,
  Ellipsis,
  LockKeyhole,
} from 'lucide-react'
import { savedOnDevice, useLibrary } from '../cloud/library'
import { lazy, Suspense, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { customId, categories, products, productById, type Category, type Product } from '../catalog/products'
import { getHouse, roomAt, roomById } from '../model/house'
import { autoPlace, insideRoom, lookPoint, newItem, orient, placeNear } from '../model/placement'
import type { Item } from '../model/types'
import { dims } from '../model/units'
import { filters, type CatalogFilters } from '../state/session'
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
  useSidebarItems,
  useHouse,
  useStore,
} from '../state/store'
import { Btn, Dialog, IconBtn, cx } from './kit'
import { DropdownMenu as M } from 'radix-ui'
import { searchFor } from '../catalog/search'
import s from './Objects.module.css'
import menu from './menu.module.css'

const ImportModel = lazy(() => import('./ImportModel'))
const PAGE = 30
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
  if (!addItem(at ?? { ...fresh, z: portable(fresh) ? 0 : fresh.z, ...insideRoom(aim, room, p.w, p.d) })) return false
  if (at && !at.z && portable(at)) toast('N-am găsit un blat liber. Trage obiectul pe suprafața dorită.')
  else toast(at ? `${p.name} · adăugat în ${room.name}` : `${p.name} nu are loc liber în ${room.name}. Verifică poziția.`)
  return true
}
/** Mouse: drag a card straight into the plan or the 3D room; it snaps while it moves. */
function startDrag(p: Product, e: React.PointerEvent, done: () => void) {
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
    if (id && u.type === 'pointerup') done()
    if (went) {
      const suppress = (c: MouseEvent) => c.stopPropagation()
      addEventListener('click', suppress, { capture: true, once: true })
      setTimeout(() => removeEventListener('click', suppress, true), 0)
    }
  }
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
}

const ProductPreview = lazy(() => import('./ProductPreview'))
const defaults: CatalogFilters = {
  q: '',
  cat: null,
  source: '',
  sort: '',
  mode: '',
  brand: '',
  w: '',
  d: '',
  h: '',
  fits: false,
  limit: PAGE,
  top: 0,
  layout: matchMedia('(max-width:820px), (max-height:480px)').matches ? 'list' : 'grid',
}
function stored(key: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem('titan.' + key) ?? '[]')
    return Array.isArray(ids) ? ids.filter(i => typeof i === 'string') : []
  } catch {
    return []
  }
}
function persist(key: string, ids: string[]) {
  try {
    localStorage.setItem('titan.' + key, JSON.stringify(ids))
  } catch {
    /* optional */
  }
}
let repeat = false
export function CatalogPanel({ target }: { target?: Item }) {
  const { models, published } = useLibrary()
  const cloud = useStore(s => s.cloud),
    house = useHouse(),
    items = useSidebarItems(),
    roomId = useStore(s => s.room)
  const room = roomId && roomById(house, roomId)
  const replacing = target && productById(target.product)
  const mode = target ? 'replacement' : 'catalog'
  const [f, set] = useState<CatalogFilters>(() => {
    const saved = filters[mode]
    return { ...defaults, cat: replacing?.cat ?? null, ...saved, ...(saved?.cat === 'device' ? { cat: null, source: 'device' } : {}) }
  })
  const list = useRef<HTMLDivElement>(null)
  const [favorites, fav] = useState(() => stored('favorites')),
    [recent, rec] = useState(() => stored('recent'))
  const [multiple, multi] = useState(repeat)
  const [extra, expand] = useState(false)
  const [preview, show] = useState<Product>()
  const [importing, manage] = useState<Product | true>()
  const [removing, remove] = useState<Product>()
  const update = (patch: Partial<CatalogFilters>, reset = true) => {
    if (reset) list.current?.scrollTo(0, 0)
    set(prev => ({ ...prev, ...(reset ? { top: 0, limit: PAGE } : {}), ...patch }))
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = f.top
  }, [mode])
  useLayoutEffect(() => {
    filters[mode] = { ...f, top: list.current?.scrollTop ?? 0 }
  }, [mode, f])
  const query = useDeferredValue(f.q)
  const brands = useMemo(() => [...new Set(products.map(p => p.brand).filter((b): b is string => !!b))].sort(), [])
  const counts = useMemo(() => {
    const result = new Map<string, number>()
    for (const i of items) result.set(i.product, (result.get(i.product) ?? 0) + 1)
    return result
  }, [items])
  const shown = useMemo(() => {
    const matches = searchFor(query)
    const result = [...models, ...products].filter(p => {
      if (replacing?.id === p.id || (f.cat && p.cat !== f.cat) || (f.brand && p.brand !== f.brand)) return false
      if (
        (f.source === 'device' && !savedOnDevice(p.id)) ||
        (f.source === 'shared' && !published.has(p.id)) ||
        (f.source === 'built' && customId(p.id))
      )
        return false
      if ((f.mode === 'favorites' && !favorites.includes(p.id)) || (f.mode === 'recent' && !recent.includes(p.id))) return false
      for (const k of ['w', 'd', 'h'] as const) if (f[k] && p[k] > Number(f[k]?.replace(',', '.')) * 10) return false
      return matches(p) && (!f.fits || !room || !!autoPlace(p, room, house, items))
    })
    if (f.sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name, 'ro'))
    else if (f.sort === 'width') result.sort((a, b) => a.w - b.w)
    else if (f.sort === 'area') result.sort((a, b) => a.w * a.d - b.w * b.d)
    else if (f.mode === 'recent') result.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
    return result
  }, [
    models,
    published,
    query,
    f.cat,
    f.brand,
    f.source,
    f.mode,
    f.w,
    f.d,
    f.h,
    f.fits,
    f.sort,
    replacing,
    room,
    house,
    items,
    favorites,
    recent,
  ])
  const remember = (p: Product) => {
    const ids = [p.id, ...recent.filter(id => id !== p.id)].slice(0, 30)
    rec(ids)
    persist('recent', ids)
  }
  const toggle = (p: Product) => {
    const ids = favorites.includes(p.id) ? favorites.filter(id => id !== p.id) : [...favorites, p.id]
    fav(ids)
    persist('favorites', ids)
  }
  const unavailable = (p: Product) => cloud && customId(p.id) && !published.has(p.id)
  const add = (p: Product) => {
    if (unavailable(p)) return
    if (target) replaceItem(p)
    else if (!place(p)) return
    remember(p)
    show(undefined)
    if (!target && multiple) select(null)
  }
  const reset = () => update({ ...defaults, layout: f.layout })
  const filtersCount = [f.brand, f.source, f.w, f.d, f.h, f.fits, f.sort].filter(Boolean).length
  const source = (p: Product) => (published.has(p.id) ? 'Comun' : customId(p.id) ? 'Dispozitiv' : 'Catalog')
  const action = (p: Product) => (target ? 'Înlocuiește cu ' : 'Adaugă ') + p.name
  return (
    <>
      <div className={s.tools}>
        {replacing && (
          <div className={s.line}>
            <IconBtn label="Renunță la înlocuire" onClick={() => useStore.setState({ replacing: false })}>
              <ArrowLeft />
            </IconBtn>
            <strong className={s.cut}>Înlocuiește · {replacing.name}</strong>
          </div>
        )}
        <div className={s.line}>
          <label className={s.search}>
            <Search />
            <input
              type="search"
              placeholder="Nume, 80 cm…"
              aria-label="Caută în catalog"
              value={f.q}
              onChange={e => update({ q: e.target.value })}
              onKeyDown={e => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            {f.q && (
              <button aria-label="Șterge căutarea" onClick={() => update({ q: '' })}>
                <X />
              </button>
            )}
          </label>
          {!target && (
            <Btn tone="soft" onClick={() => manage(true)} title="Importă model GLB">
              <Upload />
              Import
            </Btn>
          )}
        </div>
        <div className={s.options}>
          <select aria-label="Categoria" value={f.cat ?? ''} onChange={e => update({ cat: (e.target.value as Category) || null })}>
            <option value="">Toate categoriile</option>
            {categories.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Btn tone="soft" aria-label="Filtre" aria-pressed={!!filtersCount} onClick={() => expand(true)}>
            <SlidersHorizontal />
            Filtre{filtersCount ? ' · ' + filtersCount : ''}
          </Btn>
          <IconBtn
            label={f.layout === 'list' ? 'Grilă' : 'Listă compactă'}
            onClick={() => update({ layout: f.layout === 'list' ? 'grid' : 'list' })}
          >
            {f.layout === 'list' ? <LayoutGrid /> : <List />}
          </IconBtn>
        </div>
        <div className={s.quick}>
          <IconBtn
            label="Favorite"
            aria-pressed={f.mode === 'favorites'}
            onClick={() => update({ mode: f.mode === 'favorites' ? '' : 'favorites' })}
          >
            <Heart />
          </IconBtn>
          <IconBtn
            label="Recente"
            aria-pressed={f.mode === 'recent'}
            onClick={() => update({ mode: f.mode === 'recent' ? '' : 'recent' })}
          >
            <History />
          </IconBtn>
          {!target && (
            <IconBtn
              label="Adaugă mai multe"
              aria-pressed={multiple}
              onClick={() => {
                repeat = !multiple
                multi(repeat)
              }}
            >
              <CopyPlus />
            </IconBtn>
          )}
          <span aria-live="polite">
            {shown.length} {shown.length === 1 ? 'obiect' : 'obiecte'}
          </span>
          {!!(f.cat || filtersCount || f.mode || f.q) && (
            <button className={s.link} onClick={reset}>
              Resetează
            </button>
          )}
        </div>
      </div>
      {extra && (
        <Dialog title="Filtre și sortare" open onClose={() => expand(false)}>
          <div className={s.form}>
            <label>
              Sursă
              <select value={f.source} onChange={e => update({ source: e.target.value })}>
                <option value="">Toate sursele</option>
                <option value="device">Pe dispozitiv</option>
                <option value="shared">Biblioteca comună</option>
                <option value="built">Catalog standard</option>
              </select>
            </label>
            <label>
              Brand
              <select value={f.brand} onChange={e => update({ brand: e.target.value })}>
                <option value="">Toate brandurile</option>
                {brands.map(b => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <label>
              Sortare
              <select value={f.sort} onChange={e => update({ sort: e.target.value })}>
                <option value="">Implicită</option>
                <option value="name">Nume A–Z</option>
                <option value="width">Lățime crescătoare</option>
                <option value="area">Suprafață crescătoare</option>
              </select>
            </label>
            <strong>Dimensiuni maxime (cm)</strong>
            <div className={s.dim}>
              {(['w', 'd', 'h'] as const).map((k, i) => (
                <label key={k}>
                  {['Lățime', 'Adâncime', 'Înălțime'][i]}
                  <input
                    inputMode="decimal"
                    placeholder="Oricare"
                    value={f[k]}
                    onChange={e => {
                      if (/^\d{0,4}([.,]\d?)?$/.test(e.target.value)) update({ [k]: e.target.value })
                    }}
                  />
                </label>
              ))}
            </div>
            {!target && (
              <label className={s.check}>
                <input
                  type="checkbox"
                  disabled={!room}
                  checked={!!room && f.fits}
                  onChange={e => update({ fits: e.target.checked })}
                />
                {room ? 'Doar ce încape liber în ' + room.name : 'Alege o cameră pentru filtrarea după spațiu'}
              </label>
            )}
            <div className={s.line}>
              <Btn onClick={reset}>Resetează</Btn>
              <Btn tone="primary" onClick={() => expand(false)}>
                Vezi rezultate ({shown.length})
              </Btn>
            </div>
          </div>
        </Dialog>
      )}
      <div
        className={s.scroll}
        ref={list}
        onScroll={e => {
          const t = e.currentTarget
          if (filters[mode]) filters[mode].top = t.scrollTop
          if (t.scrollTop + t.clientHeight > t.scrollHeight - 400 && f.limit < shown.length) update({ limit: f.limit + PAGE }, false)
        }}
      >
        <div className={s.cards} data-layout={f.layout}>
          {shown.slice(0, f.limit).map(p => {
            const local = savedOnDevice(p.id),
              favorite = favorites.includes(p.id),
              count = counts.get(p.id)
            return (
              <article className={s.card} key={p.id} data-card={p.id}>
                <button
                  className={s.preview}
                  aria-label={'Previzualizează ' + p.name}
                  onClick={() => show(p)}
                  onPointerDown={target || unavailable(p) ? undefined : e => startDrag(p, e, () => remember(p))}
                >
                  <span className={s.pic}>
                    {customId(p.id) && !p.thumbnail ? (
                      'GLB'
                    ) : (
                      <img src={p.thumbnail ?? publicFile('thumbs/' + p.id + '.webp')} alt="" loading="lazy" draggable={false} />
                    )}
                    {!!count && <span title="În proiect">×{count}</span>}
                  </span>
                  <span className={s.meta}>
                    <b title={p.name}>{p.name}</b>
                    <small>{dims(p)}</small>
                    <small>{[source(p), p.brand].filter(Boolean).join(' · ')}</small>
                  </span>
                </button>
                <div className={s.controls}>
                  <IconBtn
                    label={(favorite ? 'Scoate din favorite ' : 'Adaugă la favorite ') + p.name}
                    aria-pressed={favorite}
                    onClick={() => toggle(p)}
                  >
                    <Heart fill={favorite ? 'currentColor' : 'none'} />
                  </IconBtn>
                  {customId(p.id) && (
                    <M.Root modal={false}>
                      <M.Trigger asChild>
                        <Btn icon aria-label={'Opțiuni ' + p.name}>
                          <Ellipsis />
                        </Btn>
                      </M.Trigger>
                      <M.Portal>
                        <M.Content className={menu.menu} align="end" collisionPadding={8}>
                          <M.Item className={menu.item} onSelect={() => show(p)}>
                            Previzualizare 3D
                          </M.Item>
                          {local && !published.has(p.id) && (
                            <M.Item className={menu.item} onSelect={() => manage(p)}>
                              Redenumește, testează sau publică
                            </M.Item>
                          )}
                          {local && (
                            <M.Item className={cx(menu.item, menu.danger)} onSelect={() => remove(p)}>
                              Șterge de pe dispozitiv
                            </M.Item>
                          )}
                        </M.Content>
                      </M.Portal>
                    </M.Root>
                  )}
                  <IconBtn
                    label={unavailable(p) ? 'Doar local · ' + p.name : action(p)}
                    data-product={p.id}
                    tone="soft"
                    disabled={unavailable(p)}
                    onClick={() => add(p)}
                  >
                    {unavailable(p) ? <LockKeyhole /> : target ? <ArrowLeftRight /> : <Plus />}
                  </IconBtn>
                </div>
                {unavailable(p) && <small>Publică pentru a folosi în cloud</small>}
              </article>
            )
          })}
        </div>
        {!shown.length && (
          <p className={s.empty}>
            {f.source === 'device' && !models.some(p => savedOnDevice(p.id))
              ? 'Nu ai obiecte salvate în acest browser. Folosește Import pentru un model GLB.'
              : f.mode === 'favorites' && !favorites.length
                ? 'Apasă pe inimă pentru a salva favorite.'
                : f.mode === 'recent' && !recent.length
                  ? 'Aici vor apărea piesele adăugate recent.'
                  : 'Niciun obiect găsit. Schimbă filtrele sau căutarea.'}
          </p>
        )}
      </div>
      {preview && (
        <Dialog open title={preview.name} onClose={() => show(undefined)}>
          <Suspense fallback={<p>Se încarcă…</p>}>
            <ProductPreview p={preview} />
          </Suspense>
          <strong>{dims(preview)}</strong>
          <p>{[source(preview), preview.brand, preview.cat, preview.type].filter(Boolean).join(' · ')}</p>
          {preview.note && <p>{preview.note}</p>}
          {preview.url && (
            <a href={preview.url} target="_blank" rel="noopener noreferrer">
              Vezi la {preview.brand}
            </a>
          )}
          <Btn tone="primary" disabled={unavailable(preview)} onClick={() => add(preview)}>
            {unavailable(preview) ? 'Disponibil doar local' : target ? 'Înlocuiește' : 'Adaugă în cameră'}
          </Btn>
        </Dialog>
      )}
      {importing && (
        <Suspense fallback={null}>
          <ImportModel initial={importing === true ? undefined : importing} close={() => manage(undefined)} place={add} />
        </Suspense>
      )}
      {removing && <RemoveModel product={removing} close={() => remove(undefined)} />}
    </>
  )
}
