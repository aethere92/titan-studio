import {
  Boxes,
  ClipboardPaste,
  Eye,
  EyeOff,
  Group,
  LockKeyhole,
  ShoppingBag,
  Search,
  X,
  Crosshair,
  Ellipsis,
  TriangleAlert,
  ListChecks,
  Check,
} from 'lucide-react'
import { memo, useState, useLayoutEffect, useRef, useEffect, useMemo } from 'react'
import { DropdownMenu as M } from 'radix-ui'
import { customId, productById } from '../catalog/products'
import { searchFor } from '../catalog/search'
import { roomAt } from '../model/house'
import { issues } from '../model/placement'
import type { Item } from '../model/types'
import { publicFile } from '../pages'
import {
  additive,
  editRows,
  pasteSelection,
  pickItem,
  select,
  toggleHidden,
  unitsFor,
  useSidebarItems,
  useHouse,
  useStore,
} from '../state/store'
import { lookAtItem } from '../state/teleport'
import { CatalogPanel } from './CatalogPanel'
import { Btn, cx, IconBtn, Dialog } from './kit'
import w from './Workspace.module.css'
import s from './Objects.module.css'
import menu from './menu.module.css'

let level = 1
export const ObjectsPanel = memo(function ObjectsPanel() {
  const project = useStore(v=>v.activeId)
  const list = useStore(v => v.list),
    copied = useStore(v => v.copied)
  const [height, setHeight] = useState(level)
  const change = (n: number) => {
    level = Math.max(0, Math.min(2, n))
    setHeight(level)
  }
  const down = useRef(0),
    swipe = useRef(false)
  return (
    <div
      className={s.panel}
      data-level={height}
      onFocus={e => {
        if (e.target.matches('input[type=search]') && matchMedia('(max-width:820px)').matches) change(2)
      }}
    >
      <button
        className={s.grip}
        aria-label={height === 2 ? 'Restrânge obiectele' : 'Extinde obiectele'}
        onPointerDown={e => {
          swipe.current = false
          down.current = e.clientY
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={e => {
          const delta = down.current - e.clientY
          if (Math.abs(delta) > 20) {
            swipe.current = true
            change(height + Math.sign(delta) * (Math.abs(delta) > 110 ? 2 : 1))
          }
        }}
        onClick={e => {
          if (!swipe.current || !e.detail) change((height + 1) % 3)
          swipe.current = false
        }}
      >
        <span />
      </button>
      <div className={cx(w.pair, w.tabs, s.tabs)} data-paste={!!copied || undefined}>
        <Btn
          tone="soft"
          aria-pressed={!list}
          onClick={() => {
            if (useStore.getState().pickingList) select(null)
            useStore.setState({ list: false })
          }}
        >
          <ShoppingBag />
          Catalog
        </Btn>
        <Btn tone="soft" aria-pressed={list} onClick={() => useStore.setState({ list: true })}>
          <Boxes />
          În proiect
        </Btn>
        {copied > 0 && (
          <IconBtn label={'Lipește · ' + copied} tone="soft" onClick={pasteSelection}>
            <ClipboardPaste />
          </IconBtn>
        )}
      </div>
      {list ? <ItemList key={project} project={project} /> : <CatalogPanel />}
    </div>
  )
})

// The phone unmounts the list when the inspector takes its place.
const listState = new Map<string, { q:string; filter:string; top:number; rooms:Map<string,boolean> }>()
function ItemList({project}:{project:string}) {
  const [memory] = useState(()=>listState.get(project) ?? {q:'',filter:'',top:0,rooms:new Map<string,boolean>()})
  useEffect(()=>{listState.set(project,memory)},[project,memory])
  const items = useSidebarItems(),
    house = useHouse(),
    room = useStore(v => v.room)
  const selection = useStore(v => v.selection),
    picking = useStore(v => v.pickingList)
  const [q, query] = useState(memory.q),
    [filter, setFilter] = useState(memory.filter)
  const [rename, setRename] = useState<{ ids: string[]; name: string; group: boolean }>()
  const body = useRef<HTMLDivElement>(null)
  const rooms = [...house.rooms].sort((a, b) => Number(b.id === room) - Number(a.id === room))
  const warnings = useMemo(() => new Map(items.map(i => [i.id, issues(i, house, items, i.id)[0]?.text])), [house, items])
  const matches = searchFor(q)
  const match = (i: Item) =>
    matches(productById(i.product)!, [i.label, i.groupLabel].join(' '), i) &&
    (!filter || (filter === 'issues' ? warnings.get(i.id) : i[filter as 'locked' | 'hidden' | 'owned']))
  const units = unitsFor(items).filter(unit => unit.some(match))
  const hover = (hoverItem?: string) => useStore.setState({ hoverItem })
  useEffect(
    () => () => {
      hover()
    },
    [],
  )
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = memory.top
  }, [])
  useLayoutEffect(() => {
    const row = body.current?.querySelector<HTMLElement>('[data-selected=true]')
    if (!row) return
    for (let d = row.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true
    row.scrollIntoView({ block: 'nearest' })
  }, [selection])
  function actions(unit: Item[], name: string, group: boolean) {
    const ids = unit.map(i => i.id),
      locked = unit.every(i => i.locked),
      hidden = unit.every(i => i.hidden)
    return (
      <M.Root modal={false}>
        <M.Trigger asChild>
          <Btn icon aria-label={'Opțiuni ' + name}>
            <Ellipsis />
          </Btn>
        </M.Trigger>
        <M.Portal>
          <M.Content className={menu.menu} align="end" collisionPadding={8}>
            <M.Item className={menu.item} onSelect={() => setRename({ ids, name, group })}>
              Redenumește
            </M.Item>
            <M.Item className={menu.item} onSelect={() => editRows(ids, { locked: !locked })}>
              {locked ? 'Deblochează' : 'Blochează'}
            </M.Item>
            {group && (
              <M.Item className={menu.item} onSelect={() => editRows(ids, { hidden: !hidden })}>
                {hidden ? 'Arată grupul' : 'Ascunde grupul'}
              </M.Item>
            )}
            <M.Separator className={menu.sep} />
            <M.Item
              className={cx(menu.item, menu.danger)}
              disabled={unit.some(i => i.locked)}
              onSelect={() => editRows(ids, 'delete')}
            >
              {group ? 'Șterge grupul' : 'Șterge piesa'}
            </M.Item>
          </M.Content>
        </M.Portal>
      </M.Root>
    )
  }
  function row(i: Item) {
    const p = productById(i.product)!,
      name = i.label || p.name,
      warning = warnings.get(i.id),
      active = selection.includes(i.id)
    const thumb = p.thumbnail ?? (!customId(p.id) ? publicFile('thumbs/' + p.id + '.webp') : null)
    return (
      <div
        key={i.id}
        className={s.row}
        data-selected={active}
        onPointerEnter={e => {
          if (e.pointerType === 'mouse' && !i.hidden) hover(i.id)
        }}
        onPointerLeave={() => hover()}
      >
        <button
          className={s.name}
          disabled={i.hidden}
          aria-label={name}
          title={warning || name}
          aria-pressed={active}
          onClick={e => {
            hover()
            pickItem(i.id, picking || additive(e))
          }}
        >
          {thumb && <img src={thumb} alt="" loading="lazy" />}
          <span>{name}</span>
          {i.locked && <LockKeyhole />}
          {warning && <TriangleAlert className={s.warning} aria-label={warning} />}
        </button>
        <IconBtn
          label={'Localizează ' + name}
          disabled={i.hidden}
          onClick={() => {
            select(i.id)
            lookAtItem(i)
          }}
        >
          <Crosshair />
        </IconBtn>
        <IconBtn label={(i.hidden ? 'Arată ' : 'Ascunde ') + name} onClick={() => toggleHidden(i)}>
          {i.hidden ? <EyeOff /> : <Eye />}
        </IconBtn>
        {actions([i], name, false)}
      </div>
    )
  }
  return (
    <>
      <div className={s.tools}>
        <div className={s.line}>
          <label className={s.search}>
            <Search />
            <input
              type="search"
              aria-label="Caută în proiect"
              placeholder="Caută în proiect"
              value={q}
              onChange={e => query((memory.q = e.target.value))}
              onKeyDown={e => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            {q && (
              <button aria-label="Șterge căutarea" onClick={() => query((memory.q = ''))}>
                <X />
              </button>
            )}
          </label>
          <IconBtn
            label={picking ? 'Încheie selectarea' : 'Selectare multiplă'}
            tone="soft"
            aria-pressed={!!picking}
            onClick={() => useStore.setState({ pickingList: !picking })}
          >
            {picking ? <Check /> : <ListChecks />}
          </IconBtn>
        </div>
        <div className={s.options}>
          <select aria-label="Stare obiecte" value={filter} onChange={e => setFilter((memory.filter = e.target.value))}>
            <option value="">Toate obiectele</option>
            <option value="hidden">Ascunse</option>
            <option value="locked">Blocate</option>
            <option value="owned">Deținute</option>
            <option value="issues">Cu avertismente</option>
          </select>
          <span>{picking ? selection.length + ' selectate' : units.flat().length + ' / ' + items.length}</span>
        </div>
      </div>
      <div
        className={s.scroll}
        ref={body}
        onScroll={e => {
          memory.top = e.currentTarget.scrollTop
        }}
      >
        {!units.length && <p className={s.empty}>{items.length ? 'Niciun obiect găsit.' : 'Adaugă prima piesă din Catalog.'}</p>}
        {[...rooms, undefined].map(r => {
          const group = units.filter(([i]) => roomAt(house, i.x, i.y) === r)
          if (!group.length) return null
          const key = r?.id ?? '-'
          return (
            <details
              key={key + !!(q || filter)}
              className={s.room}
              open={!!q || !!filter || (memory.rooms.get(key) ?? (!room || room === r?.id))}
              onToggle={e => {
                if (!q && !filter) memory.rooms.set(key, e.currentTarget.open)
              }}
            >
              <summary>
                {r?.name ?? 'În afara camerelor'} · {group.flat().length}
              </summary>
              {group.map(unit => {
                const i = unit[0]
                if (!i.group) return row(i)
                const name = i.groupLabel || 'Grup'
                const visible = unit.find(x => !x.hidden)
                return (
                  <details key={i.group} className={s.group} open={!!q || !!filter || unit.some(x => selection.includes(x.id))}>
                    <summary>
                      <Group />
                      <span className={s.cut}>
                        {name} · {unit.length}
                      </span>
                      <IconBtn
                        label={'Selectează ' + name}
                        disabled={!visible}
                        onClick={e => {
                          e.preventDefault()
                          if (visible) pickItem(visible.id, !!picking)
                        }}
                      >
                        <ListChecks />
                      </IconBtn>
                      {actions(unit, name, true)}
                    </summary>
                    {unit.map(row)}
                  </details>
                )
              })}
            </details>
          )
        })}
      </div>
      {rename && (
        <Dialog open title={rename.group ? 'Redenumește grupul' : 'Redenumește piesa'} onClose={() => setRename(undefined)}>
          <form
            className={s.form}
            onSubmit={e => {
              e.preventDefault()
              const name = rename.name.trim() || undefined
              editRows(rename.ids, rename.group ? { groupLabel: name } : { label: name })
              setRename(undefined)
            }}
          >
            <label>
              Nume
              <input autoFocus maxLength={60} value={rename.name} onChange={e => setRename({ ...rename, name: e.target.value })} />
            </label>
            <Btn type="submit" tone="primary">
              Salvează
            </Btn>
          </form>
        </Dialog>
      )}
    </>
  )
}
