import { planSide, useViewQuarter, viewAlignment } from '../state/keyboard'
import { EditTools } from './EditTools'
import { DropdownMenu as M, Popover } from 'radix-ui'
import {
  ArrowLeftRight,
  ListChecks,
  LockKeyhole,
  LockKeyholeOpen,
  ArrowUpRight,
  ChevronDown,
  CopyPlus,
  RotateCcw,
  RotateCw,
  Trash2,
  TriangleAlert,
  X,
  Ellipsis,
  Eye,
  EyeOff,
  Copy,
  Check,
  Link2,
  Unlink,
  RotateCcwSquare,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Box,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { customId, equipment, productById, swatches } from '../catalog/products'
import { useLibrary } from '../cloud/library'
import { publicFile } from '../pages'
import { roomAt } from '../model/house'
import { gaps, issues } from '../model/placement'
import { alignTo, resize, support } from '../model/editor'
import type { Item, Side } from '../model/types'
import { dims } from '../model/units'
import {
  begin,
  end,
  copySelection,
  duplicateItem,
  nudge,
  pickItem,
  patchItem,
  removeSelection,
  selectionMembers,
  translate,
  rotateItem,
  select,
  toggleHidden,
  useDesign,
  useHouse,
  useStore,
} from '../state/store'
import { canSit, viewpoint } from '../state/teleport'
import { isPhone } from './responsive'
import { wallUnits } from '../catalog/kitchen'
import { livingDefaults, livingTitle } from '../catalog/living'
import { LivingOptions } from './LivingOptions'
import { KitchenOptions, hasKitchen } from './KitchenOptions'
import { Btn, CmField, cx, IconBtn } from './kit'
import s from './Inspector.module.css'
import menu from './menu.module.css'

const sideName: Record<Side, string> = { w: 'Stânga', e: 'Dreapta', n: 'Sus', s: 'Jos' }
const turn = (v: number) => ((v % 360) + 360) % 360
function Section({ title, children, initial = false }: { title: string; children: ReactNode; initial?: boolean }) {
  const key = 'titan.inspector.' + title
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved === null ? initial : saved === '1'
    } catch {
      return initial
    }
  })
  return (
    <section className={s.section}>
      <button
        className={s.summary}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
          try {
            localStorage.setItem(key, open ? '0' : '1')
          } catch {
            /* optional */
          }
        }}
      >
        {title}
        <ChevronDown />
      </button>
      {open && <div className={s.content}>{children}</div>}
    </section>
  )
}

function Rotation({ item }: { item: Item }) {
  const drag = useRef<{ start: number; rot: number; active: boolean } | null>(null)
  const update = (angle: number) => patchItem(item.id, { rot: turn(angle) })
  return (
    <div className={s.turn}>
      <IconBtn disabled={item.locked} label="Rotește 90° spre stânga" tone="soft" onClick={() => rotateItem(item.id, -90)}>
        <RotateCcw />
      </IconBtn>
      <div
        title="Trage orizontal sau introdu unghiul"
        onPointerDown={e => {
          if (item.locked || e.pointerType !== 'mouse' || e.button !== 0) return
          ;(e.target as Element).setPointerCapture(e.pointerId)
          drag.current = { start: e.clientX, rot: item.rot, active: false }
        }}
        onPointerMove={e => {
          const d = drag.current
          if (!d || !e.buttons) return
          const dx = e.clientX - d.start
          if (!d.active) {
            if (Math.abs(dx) < 4) return
            e.currentTarget.querySelector('input')?.blur()
            d.active = true
            begin()
          }
          update(d.rot + Math.round(dx * (e.altKey ? 0.25 : 1)))
        }}
        onPointerUp={() => {
          if (drag.current?.active) end()
          drag.current = null
        }}
        onLostPointerCapture={() => {
          if (drag.current?.active) end()
          drag.current = null
        }}
        onPointerCancel={() => {
          if (drag.current?.active) end(true)
          drag.current = null
        }}
      >
        <CmField
          label="Unghi"
          hideLabel
          unit="°"
          min={-360}
          value={item.rot}
          disabled={item.locked}
          onCommit={update}
          onStep={v => nudge(() => update(v))}
        />
      </div>
      <IconBtn disabled={item.locked} label="Rotește 90° spre dreapta" tone="soft" onClick={() => rotateItem(item.id, 90)}>
        <RotateCw />
      </IconBtn>
    </div>
  )
}

function SheetHandle({ level }: { level: 0 | 1 | 2 }) {
  const start = useRef(0),
    swiped = useRef(false)
  const change = (next: number) => useStore.setState({ details: next < 1 ? 0 : next > 1 ? 2 : 1 })
  return (
    <button
      className={s.grip}
      aria-label={['Extinde panoul', 'Arată toate proprietățile', 'Restrânge panoul'][level]}
      onPointerDown={e => {
        start.current = e.clientY
        swiped.current = false
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerUp={e => {
        const delta = start.current - e.clientY
        if (Math.abs(delta) > 20) {
          swiped.current = true
          change(level + Math.sign(delta) * (Math.abs(delta) > 120 ? 2 : 1))
        }
      }}
      onClick={e => {
        if (!swiped.current || !e.detail) change((level + 1) % 3)
        swiped.current = false
      }}
    >
      <span />
    </button>
  )
}

export function Inspector({ item }: { item: Item }) {
  const selection = useStore(v => v.selection),
    multi = useStore(v => v.multi),
    items = useDesign().items
  const members = selectionMembers(items, selection)
  if (members.length > 1 || multi) return <GroupInspector items={members} multi={multi} />
  return <Single key={item.id} item={item} />
}
function Single({ item }: { item: Item }) {
  const house = useHouse(),
    items = useDesign().items
  const model = useLibrary(v => (customId(item.product) ? v.models.find(p => p.id === item.product) : undefined))
  const p = model ?? productById(item.product)!
  const view = useStore(v => v.view)
  const turns = useViewQuarter(view)
  const living = !customId(p.id) && livingDefaults(p)
  const level = useStore(v => v.details) ?? (living || hasKitchen(item) ? 1 : 0)
  const [linked, link] = useState(customId(p.id))
  const sliding = useRef(false)
  const [roomRef, setRoomRef] = useState(false)
  const bad = useMemo(() => issues(item, house, items, item.id), [item, house, items])
  const free = useMemo(() => gaps(item, house, items, item.id), [item, house, items])
  const room = roomAt(house, item.x, item.y),
    base = support(item, items)
  const target = roomRef ? room : (base ?? room)
  const title = item.label || livingTitle(p,item.living)
  const variant = item.living?.shape ?? item.living?.pattern ?? item.living?.species
  const thumb = p.thumbnail ?? (customId(p.id) ? null : publicFile(`thumbs/${variant ? 'l-'+variant : p.id}.webp`))
  const editable = !p.brand || equipment.includes(p)
  const changed = (!customId(item.product) || !!model) && (item.w !== p.w || item.d !== p.d || item.h !== p.h)
  const patch = (data: Partial<Item>) => patchItem(item.id, data)
  const field = (label: string, value: number, set: (n: number) => void, min = 0) => (
    <CmField label={label} value={value} min={min} disabled={item.locked} onCommit={set} onStep={n => nudge(() => set(n))} />
  )
  const focus = useStore(v => v.gapFocus)
  useEffect(
    () => () => {
      useStore.setState({ gapFocus: undefined })
    },
    [],
  )
  const selectedGap = free.find(g => g.side === focus?.side)
  const screenGap = selectedGap && planSide(selectedGap.side, -turns)
  const alignmentTurns = useViewQuarter(view, base && target === base ? base.rot : 0)
  const status = bad.map(b => b.text).join(' · ')
  return (
    <aside data-drawer data-level={level} className={cx(s.card, s.single)} aria-label={'Obiect selectat: ' + title}>
      <SheetHandle level={level} />
      <div className={s.head}>
        {thumb ? <img src={thumb} alt="" width={42} height={42} /> : <Box />}
        <div className={s.identity}>
          <h2 title={title}>{title}</h2>
          <p>{[p.brand, room?.name].filter(Boolean).join(' · ')}</p>
        </div>
        <span role="status" className={s.status}>
          {!!bad.length && (
            <Popover.Root>
              <Popover.Trigger asChild>
                <Btn icon tone="danger" aria-label="Vezi avertismentele" title={status}>
                  <TriangleAlert />
                  <span className={s.sr}>{status}</span>
                </Btn>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content className={s.warnings} collisionPadding={12} sideOffset={5}>
                  {bad.map((b, i) => (
                    <p key={i}>{b.text}</p>
                  ))}
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          )}
        </span>
        <M.Root modal={false}>
          <M.Trigger asChild>
            <Btn icon aria-label="Opțiuni obiect" title="Opțiuni obiect">
              <Ellipsis />
            </Btn>
          </M.Trigger>
          <M.Portal>
            <M.Content className={menu.menu} align="end" sideOffset={6} collisionPadding={10}>
              <M.Item className={menu.item} onSelect={copySelection}>
                <Copy />
                Copiază<small>Ctrl / ⌘ C</small>
              </M.Item>
              <M.Item className={menu.item} onSelect={() => useStore.setState({ multi: true })}>
                <ListChecks />
                Selectare multiplă
              </M.Item>
              <M.CheckboxItem className={menu.item} checked={!!item.owned} onCheckedChange={owned => patch({ owned })}>
                <span className={menu.check}>
                  <M.ItemIndicator>
                    <Check />
                  </M.ItemIndicator>
                </span>
                Dețin piesa
              </M.CheckboxItem>
              {canSit(item) && (
                <M.Item className={menu.item} onSelect={() => viewpoint(item)}>
                  <Eye />
                  Privește
                </M.Item>
              )}
              <M.Separator className={menu.sep} />
              <M.Item className={cx(menu.item, menu.danger)} disabled={item.locked} onSelect={removeSelection}>
                <Trash2 />
                Șterge<small>Del</small>
              </M.Item>
            </M.Content>
          </M.Portal>
        </M.Root>
        <IconBtn label="Deselectează" onClick={() => select(null)}>
          <X />
        </IconBtn>
      </div>
      <div className={s.actions}>
        <Btn tone="soft" onClick={() => duplicateItem(item.id)}>
          <CopyPlus />
          Duplică
        </Btn>
        <Btn tone="soft" disabled={item.locked} onClick={() => useStore.setState({ replacing: true })}>
          <ArrowLeftRight />
          Înlocuiește
        </Btn>
        <IconBtn
          label={item.locked ? 'Deblochează poziția' : 'Blochează poziția'}
          aria-pressed={!!item.locked}
          onClick={() => patch({ locked: !item.locked })}
        >
          {item.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
        </IconBtn>
        <IconBtn label="Ascunde" onClick={() => toggleHidden(item)}>
          <EyeOff />
        </IconBtn>
      </div>

      <div className={s.details}>
        {living && <Section title="Aspect și materiale" initial><LivingOptions key={item.id} item={item} base={living} /></Section>}
        {hasKitchen(item) && <Section title="Bucătărie" initial><KitchenOptions key={item.id} items={[item]} /></Section>}
        <Section title="Transformare" initial>
          {['k-tall','k-cold','k-tower','k-side'].includes(item.product) && (
            <Btn tone="soft" disabled={item.locked || house.ceiling <= item.z} onClick={() => patch({ h: house.ceiling - item.z })}>
              Extinde până la tavan
            </Btn>
          )}
          <div className={s.transform}>
            <div className={s.rotation}>
              <span>Rotire</span>
              <Rotation item={item} />
            </div>
            {field('De la podea', item.z, v => patch({ z: Math.min(v, 5000) }))}
          </div>
          <input
            className={s.slider}
            type="range"
            min={0}
            max={360}
            step={5}
            value={item.rot}
            aria-label="Rotire"
            disabled={item.locked}
            onPointerDown={() => {
              sliding.current = true
              begin()
            }}
            onPointerUp={() => {
              if (sliding.current) end()
              sliding.current = false
            }}
            onPointerCancel={() => {
              if (sliding.current) end(true)
              sliding.current = false
            }}
            onLostPointerCapture={() => {
              if (sliding.current) end()
              sliding.current = false
            }}
            onChange={e => {
              const rot = turn(Number(e.target.value))
              if (sliding.current) patch({ rot })
              else nudge(() => patch({ rot }))
            }}
          />
          {editable ? (
            <>
              <div className={s.dimHeader}>
                <span>{changed ? 'Dimensiuni modificate' : 'Dimensiuni'}</span>
                <IconBtn disabled={item.locked} label="Păstrează proporțiile" aria-pressed={linked} onClick={() => link(!linked)}>
                  {linked ? <Link2 /> : <Unlink />}
                </IconBtn>
                <IconBtn
                  label="Revino la dimensiunile originale"
                  disabled={!changed || item.locked}
                  onClick={() => patch({ w: p.w, d: p.d, h: p.h })}
                >
                  <RotateCcwSquare />
                </IconBtn>
              </div>
              <div className={s.grid3}>
                {(
                  [
                    ['w', 'Lățime'],
                    ['d', 'Adâncime'],
                    ['h', 'Înălțime'],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k}>{field(label, item[k], v => {
                    const size = resize(item, k, v, linked)
                    if (size.h && wallUnits.includes(item.product) && item.z + item.h === house.ceiling) {
                      const h = Math.min(size.h, house.ceiling)
                      patch({ ...size, h, z: house.ceiling - h })
                    } else patch(size)
                  }, k === 'h' ? 1 : 10)}</div>
                ))}
              </div>
            </>
          ) : (
            <div className={s.fixed}>
              Dimensiuni fixe <b>{dims(item)}</b>
            </div>
          )}
        </Section>
        <Section title="Poziție și distanțe">
          <div className={s.cross}>
            {(['w', 'e', 'n', 's'] as const).map(screen => {
              const side = planSide(screen, turns)
              const g = free.find(g => g.side === side)
              if (!g)
                return (
                  <div key={side} style={{ gridArea: screen }} className={s.unavailable}>
                    {sideName[screen]}
                    <span aria-label="Distanță indisponibilă">—</span>
                  </div>
                )
              const set = (n: number) => {
                const delta = n - g.dist
                patch(
                  side === 'w'
                    ? { x: item.x + delta }
                    : side === 'e'
                      ? { x: item.x - delta }
                      : side === 'n'
                        ? { y: item.y + delta }
                        : { y: item.y - delta },
                )
              }
              return (
                <div
                  key={side}
                  style={{ gridArea: screen }}
                  onFocus={() => useStore.setState({ gapFocus: { id: item.id, side } })}
                  onBlur={() => useStore.setState({ gapFocus: undefined })}
                >
                  {field(sideName[screen], g.dist, set)}
                </div>
              )
            })}
            <div className={s.diagram} aria-hidden="true" data-side={screenGap}>
              <span
                style={{
                  transform: 'rotate(' + (item.rot + turns * 90) + 'deg)',
                  width: Math.max(8, (38 * item.w) / Math.max(item.w, item.d)),
                  height: Math.max(8, (38 * item.d) / Math.max(item.w, item.d)),
                }}
              />
            </div>
          </div>
          <p className={s.reference}>
            {selectedGap
              ? sideName[screenGap!] +
                ' · ' +
                (selectedGap.wall
                  ? 'Perete sau stâlp'
                  : (productById(items.find(i => i.id === selectedGap.obstacle.id)?.product ?? '')?.name ?? 'Obiect'))
              : view === 'walk' || view === '3d'
                ? 'Față de privire · pe axele cele mai apropiate'
                : 'Distanțe în plan până la primul obstacol'}
          </p>
        </Section>
        {target && (
          <Section title="Aliniere">
            {base && room ? (
              <select
                className={s.referenceSelect}
                aria-label="Aliniază față de"
                value={roomRef ? 'room' : 'support'}
                onChange={e => setRoomRef(e.target.value === 'room')}
              >
                <option value="support">Suport · {productById(base.product)?.name}</option>
                <option value="room">Cameră · {room.name}</option>
              </select>
            ) : (
              <span>Față de {room?.name}</span>
            )}
            <div className={s.align}>
              {(
                [
                  ['x', 'start', 'Aliniază la stânga', AlignStartVertical],
                  ['x', 'center', 'Centrează pe orizontală', AlignCenterVertical],
                  ['x', 'end', 'Aliniază la dreapta', AlignEndVertical],
                  ['y', 'start', 'Aliniază sus', AlignStartHorizontal],
                  ['y', 'center', 'Centrează pe verticală', AlignCenterHorizontal],
                  ['y', 'end', 'Aliniază jos', AlignEndHorizontal],
                ] as const
              ).map(([axis, how, label, Icon]) => (
                <IconBtn
                  key={label}
                  disabled={item.locked}
                  label={label}
                  onClick={() => patch(alignTo(item, target, ...viewAlignment(axis, how, alignmentTurns)))}
                >
                  <Icon />
                </IconBtn>
              ))}
            </div>
          </Section>
        )}
        {!living && !hasKitchen(item) && !p.model && (!equipment.includes(p) || !p.brand) && (
          <Section title="Aspect și materiale">
            <div className={s.colors}>
              {swatches.map(c => (
                <button
                  key={c}
                  type="button"
                  style={{ background: c }}
                  aria-label={'Culoare ' + c}
                  aria-pressed={(item.color ?? p.color) === c}
                  className={cx((item.color ?? p.color) === c && s.on)}
                  onClick={() => patch({ color: c })}
                />
              ))}
            </div>
          </Section>
        )}
        <Section title="Informații produs">
          <b>{p.name}</b>
          <span>{[p.brand, p.cat, p.type].filter(Boolean).join(' · ')}</span>
          {changed && <span>Original · {dims(p)}</span>}
          {p.note && <p>{p.note}</p>}
          {p.url && (
            <a className={s.shop} href={p.url} target="_blank" rel="noopener noreferrer">
              Vezi la {p.brand}
              <ArrowUpRight />
            </a>
          )}
        </Section>
      </div>
    </aside>
  )
}

function GroupInspector({ items, multi }: { items: Item[]; multi: boolean }) {
  const house = useHouse(),
    all = useDesign().items
  const locked = items.some(i => i.locked)
  const grouped = items[0]?.group && items.every(i => i.group === items[0].group)
  const floor = Math.min(...items.map(i => i.z))
  const lift = (value: number) =>
    translate(
      items.map(i => i.id),
      0,
      0,
      value - floor,
    )
  return (
    <aside data-drawer className={cx(s.card, s.group)} aria-label="Selectare multiplă">
      <div className={s.head}>
        <h2>{grouped && items[0].groupLabel || (items.length === 1 ? 'Un obiect selectat' : items.length + ' obiecte selectate')}</h2>
        <IconBtn label="Deselectează tot" onClick={() => select(null)}>
          <X />
        </IconBtn>
      </div>
      <p className={s.hint}>
        {multi
          ? 'Atinge obiectele pentru a le adăuga sau scoate.'
          : isPhone()
            ? 'Folosește „Adaugă piese” pentru selecție.'
            : 'Shift + click schimbă selecția.'}{' '}
        Trage de o piesă pentru a muta grupul.
      </p>
      {locked && <p className={s.warning}>Deblochează piesele înainte de a muta sau șterge grupul.</p>}
      <div className={s.groupTools}>
        <CmField label="De la podea" value={floor} disabled={locked} onCommit={lift} onStep={v => nudge(() => lift(v))} />
        <Btn tone="danger" disabled={locked} onClick={removeSelection}>
          <Trash2 />
          {grouped ? 'Șterge grupul' : 'Șterge selecția'}
        </Btn>
      </div>
      <EditTools items={items} />
      {items.some(hasKitchen) && <Section title="Finisaje bucătărie"><KitchenOptions items={items} /></Section>}
      <div className={s.members}>
        {items.map(i => {
          const label = i.label || productById(i.product)!.name,
            conflict = issues(i, house, all, i.id)[0]
          return (
            <div key={i.id}>
              <span>
                {i.locked && <LockKeyhole />}
                {label}
                {i.hidden && ' (ascuns)'}
                {conflict && <small className={s.warning}>{conflict.text}</small>}
              </span>
              <IconBtn label={'Scoate din selecție · ' + label} onClick={() => pickItem(i.id, true)}>
                <X />
              </IconBtn>
            </div>
          )
        })}
      </div>
      <Btn tone="soft" aria-pressed={multi} onClick={() => useStore.setState({ multi: !multi })}>
        <ListChecks />
        {multi ? 'Încheie selectarea' : 'Adaugă piese'}
      </Btn>
    </aside>
  )
}
