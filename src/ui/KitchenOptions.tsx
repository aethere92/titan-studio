import { Children, lazy, Suspense, useState, type CSSProperties, type ReactNode } from 'react'
import {
  cabinets,
  config,
  configurable,
  counters,
  faces,
  islands,
  lights,
  options,
  lightColor,
  presetFor,
  presets,
  stones,
  strips,
  wallUnits,
  type Field,
  type Kitchen,
} from '../catalog/kitchen'
import { cm } from '../model/units'
import { roomAt } from '../model/house'
import type { Item } from '../model/types'
import { applyKitchen, kitchenPreview, useDesign, useHouse, type KitchenEdit } from '../state/store'
import { Check, Rotate3D, SlidersHorizontal, RotateCcw } from 'lucide-react'
import { productById, swatches } from '../catalog/products'
import walnut from '../assets/worktop-walnut.webp'
import honey from '../assets/worktop-honey.webp'
import pale from '../assets/worktop-pale.webp'
import oak from '../assets/oak.webp'
import ash from '../assets/ash.webp'
import stone from '../assets/stone.webp'
import plaster from '../assets/plaster.webp'
import { Btn, CmField, Dialog } from './kit'
import s from './KitchenOptions.module.css'

const labels: Record<Field, string> = {
  front: 'Fronturi',
  body: 'Carcasă',
  style: 'Profil front',
  grain: 'Fibra lemnului',
  layout: 'Compartimentare',
  upper: 'Fronturi suspendate',
  tall: 'Compartimentare',
  handle: 'Mânere',
  metal: 'Finisaj mâner',
  plinth: 'Culoare soclu',
  toe: 'Înălțime soclu · mm',
  recess: 'Retragere · mm',
  back: 'Spate',
  corner: 'Colț închis',
  waterfall: 'Blat pe lateral',
  top: 'Material blat',
  topGrain: 'Direcția fibrei blatului',
  thickness: 'Grosime · mm',
  insert: 'Decupaj',
  bowl: 'Material chiuvetă',
  count: 'Cuve',
  tap: 'Baterie',
  tapMetal: 'Finisaj baterie',
  mount: 'Montaj',
  fuel: 'Tip plită',
  zones: 'Zone de gătit',
  appliance: 'Finisaj cuptor',
  stack: 'Electrocasnice',
  fridge: 'Tip frigider',
  retro: 'Finisaj espressor',
  hood: 'Formă hotă',
  weave: 'Material boluri',
  opening: 'Deschidere · %',
  power: 'Iluminare',
  kelvin: 'Temperatură · K',
  brightness: 'Intensitate · %',
}
export const hasKitchen = (i: Item) => configurable(i.product)
const styled = (i: Item) => cabinets.includes(i.product) || i.product === 'k-splash'
const Preview = lazy(() => import('./ProductPreview'))
const colorNames = [
  'Alb',
  'Negru',
  'Antracit',
  'Salvie',
  'Nisip',
  'Stejar deschis',
  'Maro',
  'Albastru',
  'Ocru',
  'Cărămiziu',
  'Gri',
  'Verde',
]
const materialColors: Record<string, string> = {
  steel: '#babdc0',
  brass: '#b59869',
  black: '#26272a',
  white: '#f0ede7',
  cream: '#e7d5b9',
  wood: '#b78551',
  ceramic: '#ece3d8',
}
const worktopMaps: Record<string, string> = { walnut, honey, pale, wood: oak, cement: plaster }
const painted = ['k-hood', 'k-spot', 'k-rattan', 'k-mushroom', 'k-blind', 'k-bowls']
function sample(key: Field, v: string, i: Item): CSSProperties | undefined {
  const o = config(i.product, i.kitchen)
  if (key === 'topGrain') return sample('top', o.top, i)
  const front = v === 'match' ? o.front : v
  const isTop = key === 'top'
  const color = isTop
    ? stones[v as keyof typeof stones]?.[1]
    : ['front', 'body', 'plinth'].includes(key)
      ? (faces[front as keyof typeof faces]?.[1] ?? i.color ?? productById(i.product)?.color)
      : key === 'kelvin'
        ? lightColor(v)
        : ['metal', 'bowl', 'tapMetal', 'appliance', 'retro', 'weave'].includes(key)
          ? materialColors[v]
          : undefined
  if (!color) return
  const texture = isTop
    ? (worktopMaps[v] ?? stone)
    : ['front', 'body', 'plinth'].includes(key)
      ? front === 'dark' || front === 'walnut'
        ? ash
        : front === 'oak' || front === 'smoked'
          ? oak
          : null
      : v === 'wood'
        ? oak
        : null
  return {
    backgroundColor: color,
    backgroundSize: isTop && ['walnut', 'honey', 'pale'].includes(v) ? '180% auto' : undefined,
    backgroundImage: texture
      ? 'url(' + texture + ')'
      : v === 'steel' || v === 'brass'
        ? 'linear-gradient(115deg,#0002,#fff7,#0002)'
        : undefined,
  }
}
const patterns: Record<string, string[]> = {
  single: ['1'],
  double: ['11'],
  two: ['1', '1'],
  three: ['1', '1', '1'],
  four: ['1', '1', '1', '1'],
  mix: ['1', '11'],
  one: ['1'],
  pair: ['11'],
  stack: ['1', '1'],
  grid: ['11', '11'],
  lift: ['1'],
}
function SymbolView({ field, v }: { field: Field; v: string }) {
  if (['layout', 'upper', 'tall'].includes(field))
    return (
      <span aria-hidden className={s.diagram}>
        {patterns[v].map((row, j) => (
          <span key={j}>
            {[...row].map((_, k) => (
              <i key={k} data-lift={v === 'lift' || undefined} />
            ))}
          </span>
        ))}
      </span>
    )
  if (['style', 'grain', 'handle', 'waterfall'].includes(field)) return <span aria-hidden className={s.diagram} data-design={v} />
  return null
}
type Group = { name: string; content: ReactNode }
export function KitchenOptions({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false)
  const selected = items.filter(hasKitchen)
  const i = selected[0],
    o = config(i.product, i.kitchen)
  const summary =
    selected.length === 1 && styled(i)
      ? [
          wallUnits.includes(i.product) && 'Înălțime ' + cm(i.h) + ' cm',
          cabinets.includes(i.product) && faces[o.front as keyof typeof faces]?.[0],
          (counters.includes(i.product) || i.product === 'k-splash') && stones[o.top as keyof typeof stones][0],
        ]
          .filter(Boolean)
          .join(' · ')
      : ''
  return (
    <>
      <Btn tone="soft" onClick={() => setOpen(true)}>
        <SlidersHorizontal />
        Configurează {selected.length > 1 ? selected.length + ' piese' : 'piesa'}
      </Btn>
      {summary && <span className={s.summary}>{summary}</span>}
      {open && <KitchenDialog items={selected} close={() => setOpen(false)} />}
    </>
  )
}
function WallHeight({
  unit,
  ceiling,
  count,
  canExtend,
  onChange,
}: {
  unit: Item
  ceiling: number
  count: number
  canExtend: boolean
  onChange: (height?: number) => void
}) {
  const max = Math.min(ceiling, 5000)
  const change = (height: number) => onChange(Math.min(max, height))
  const gap = ceiling - unit.z - unit.h
  return (
    <section className={s.field} role="group" aria-label="Înălțime corp suspendat">
      <div className={s.elevation}>
        <div aria-hidden className={s.wall}>
          <i style={{ top: Math.max(0, (gap / ceiling) * 100) + '%', height: Math.min(100, (unit.h / ceiling) * 100) + '%' }} />
        </div>
        <div>
          <h3>Tavan la {cm(ceiling)} cm</h3>
          <p>{gap === 0 ? 'Lipit de tavan' : cm(gap) + ' cm până la tavan'}</p>
          <p>Baza la {cm(unit.z)} cm de podea</p>
        </div>
      </div>
      {count === 0 ? (
        <p>Deblochează poziția pentru a modifica înălțimea.</p>
      ) : (
        <>
          <Btn className={s.extend} tone="soft" disabled={!canExtend} onClick={() => onChange()}>
            Extinde până la tavan
          </Btn>
          <CmField label="Înălțime corp" min={10} value={unit.h} onCommit={change} onStep={change} />
          <div className={s.chips}>
            {[600, 700, 800, 900, 1000, 1100, 1200, 1400]
              .filter(h => h <= max)
              .map(h => (
                <button key={h} aria-pressed={unit.h === h} onClick={() => change(h)}>
                  {cm(h)} cm
                </button>
              ))}
          </div>
          <p className={s.summary}>
            {gap === 0 ? 'Înălțimea se măsoară de la tavan în jos.' : 'Extinderea până la tavan păstrează baza pe loc.'}
            {count > 1 && ' Modifici ' + count + ' corpuri.'}
          </p>
        </>
      )}
    </section>
  )
}
function KitchenDialog({ items, close }: { items: Item[]; close: () => void }) {
  const house = useHouse(),
    all = useDesign().items
  const [reset, resetCamera] = useState(0)
  const [edits, setEdits] = useState(new Map<string, KitchenEdit>())
  const [page, setPage] = useState(wallUnits.includes(items[0].product) ? 'Înălțime' : ''),
    [focus, setFocus] = useState(items[0].id)
  const [scope, setScope] = useState(false)
  const [styleName, setStyleName] = useState('')
  const source = items[0],
    location = roomAt(house, source.x, source.y)
  const room = location ? all.filter(i => styled(i) && roomAt(house, i.x, i.y)?.id === location.id) : []
  const multi = items.length > 1
  const result = new Map(edits)
  if (scope && !multi && styleName)
    for (const i of room) if (i.id !== source.id) result.set(i.id, { product: i.product, kitchen: presetFor(styleName, i.product) })
  const selected = items.map(i => kitchenPreview(i, result.get(i.id)))
  const item = selected.find(i => i.id === focus) ?? selected[0],
    id = item.product
  const paint = selected.filter(styled),
    units = selected.filter(i => cabinets.includes(i.product))
  const base = units.filter(i => !['k-side', 'k-shelf', 'k-toe', 'k-niche'].includes(i.product))
  const tops = selected.filter(i => counters.includes(i.product))
  const under = selected.filter(i => counters.includes(i.product) || ['k-tall', 'k-tower', 'k-cold'].includes(i.product))
  const lit = selected.filter(
    i => lights.includes(i.product) || strips.includes(i.product) || under.includes(i) || i.product === 'k-toe',
  )
  const targets = (...ids: string[]) => selected.filter(i => ids.includes(i.product))
  const change = (list: Item[], patch: (i: Item) => Kitchen, color?: string) => {
    if (!list.includes(item)) setFocus(list[0].id)
    setEdits(current => {
      const next = new Map(current)
      for (const i of list) {
        const prev = next.get(i.id)
        next.set(i.id, {
          ...prev,
          product: i.product,
          ...(color && { color: color === 'original' ? productById(i.product)?.color : color }),
          kitchen: { ...prev?.kitchen, ...patch(i) },
        })
      }
      return next
    })
  }
  const field = (key: Field, list = selected, label = labels[key]) => {
    if (!list.length) return null
    const values = new Set(list.map(i => config(i.product, i.kitchen)[key]))
    const value = values.size === 1 ? [...values][0] : undefined
    const original = key === 'front' && list.every(i => !i.kitchen?.front && (!i.color || i.color === productById(i.product)?.color))
    const choices = Object.entries(options[key])
    if (key === 'front') choices.unshift(['original', 'Original'])
    const illustrated =
      !!sample(key, choices[0][0], list[0]) || ['layout', 'tall', 'upper', 'grain', 'style', 'handle', 'waterfall'].includes(key)
    return (
      <section key={key} role="group" aria-label={label} className={s.field}>
        <h3>
          {label}
          {values.size > 1 && <small>Valori diferite</small>}
        </h3>
        <div className={illustrated ? s.tiles : s.chips} data-count={choices.length}>
          {choices.map(([v, name]) => {
            const background = v === 'original' ? { backgroundColor: productById(list[0].product)?.color } : sample(key, v, list[0])
            const active = value === v || (v === 'original' && original)
            return (
              <button
                key={v}
                aria-pressed={active}
                onClick={() =>
                  v === 'original' ? change(list, () => ({ front: undefined }), 'original') : change(list, () => ({ [key]: v }))
                }
              >
                {background ? (
                  <span
                    aria-hidden
                    className={s.sample}
                    data-turn={
                      (key === 'topGrain' && (v === 'across') !== (config(list[0].product, list[0].kitchen).top === 'wood')) ||
                      undefined
                    }
                    style={background}
                  />
                ) : (
                  <SymbolView field={key} v={v} />
                )}
                <span>{name}</span>
                {active && illustrated && <Check aria-hidden className={s.check} />}
              </button>
            )
          })}
        </div>
      </section>
    )
  }
  const fields = (keys: Field[], list: Item[]) => (list.length ? keys.map(key => field(key, list)) : null)
  const colors = (list: Item[]) =>
    list.length ? (
      <section className={s.field} role="group" aria-label="Culori simple">
        <h3>{list === units ? 'Culori simple pentru fronturi' : 'Culoare'}</h3>
        <div className={s.colors}>
          {swatches.map((color, j) => (
            <button
              key={color}
              title={colorNames[j]}
              aria-label={colorNames[j]}
              aria-pressed={list.every(
                i =>
                  !i.kitchen?.front &&
                  (list !== units || i.color !== productById(i.product)?.color) &&
                  (i.color ?? productById(i.product)?.color) === color &&
                  (list !== units || !!i.color),
              )}
              onClick={() => change(list, () => ({ front: undefined }), color)}
            >
              <i style={{ background: color }} />
            </button>
          ))}
        </div>
      </section>
    ) : null
  const groups: Group[] = []
  const group = (name: string, ...children: ReactNode[]) => {
    const content = Children.toArray(children)
    if (content.length) groups.push({ name, content })
  }
  if (paint.length)
    group(
      'Stil',
      <div className={s.styles}>
        {Object.keys(presets).map(name => {
          const preset = presetFor(name, paint[0].product)
          return (
            <button
              key={name}
              aria-pressed={paint.every(i =>
                Object.entries(presetFor(name, i.product)).every(([k, v]) => config(i.product, i.kitchen)[k as Field] === v),
              )}
              onClick={() => {
                setStyleName(name)
                change(paint, i => presetFor(name, i.product))
              }}
            >
              <span className={s.palette}>
                <i style={sample('front', preset.front!, paint[0])} />
                <i style={sample('top', preset.top!, paint[0])} />
                <i style={sample('plinth', name === 'Warm Japandi' ? 'cream' : preset.plinth!, paint[0])} />
              </span>
              <span>
                {name}
                <small>
                  {faces[preset.front as keyof typeof faces][0]} · {stones[preset.top as keyof typeof stones][0]}
                </small>
              </span>
            </button>
          )
        })}
        {!multi && room.length > 1 && (
          <label className={s.scope}>
            <input type="checkbox" checked={scope} onChange={e => setScope(e.target.checked)} />
            Aplică stilul în toată camera ({room.length})
          </label>
        )}
      </div>,
    )
  const suspended = selected.filter(i => wallUnits.includes(i.product))
  if (suspended.length) {
    const adjustable = suspended.filter(i => !i.locked)
    const current = adjustable.find(i => i.id === item.id) ?? adjustable[0] ?? suspended[0]
    group(
      'Înălțime',
      <WallHeight
        unit={current}
        ceiling={house.ceiling}
        count={adjustable.length}
        onChange={height => {
          if (!adjustable.includes(item)) setFocus(current.id)
          setEdits(prev => {
            const next = new Map(prev)
            for (const i of adjustable) {
              const h = height ?? house.ceiling - i.z
              const z = i.z + i.h === house.ceiling ? house.ceiling - h : Math.min(i.z, house.ceiling - h)
              next.set(i.id, { ...prev.get(i.id), product: i.product, size: { h, z } })
            }
            return next
          })
        }}
        canExtend={
          adjustable.length > 0 &&
          adjustable.every(i => i.z < house.ceiling && house.ceiling - i.z <= 5000) &&
          adjustable.some(i => i.z + i.h !== house.ceiling)
        }
      />,
    )
  }
  group(
    'Corp',
    field('layout', targets('k-base', 'k-drawers', 'k-island', 'k-peninsula', 'k-sink')),
    field('corner', targets('k-corner')),
    field('back', targets(...islands)),
    field('upper', targets('k-upper', 'k-hood-in')),
    field('tall', targets('k-tall')),
    field('fridge', targets('k-cold')),
    field('stack', targets('k-tower')),
    fields(['style', 'grain', 'handle'], base),
    field(
      'metal',
      base.filter(i => ['knob', 'gola', 'bar'].includes(config(i.product, i.kitchen).handle)),
    ),
  )
  group(
    'Finisaje',
    field('front', units, base.length ? 'Fronturi' : 'Finisaj'),
    colors(units),
    field(
      'body',
      units.filter(i => base.includes(i) || i.product === 'k-niche'),
    ),
    colors(targets(...painted)),
    field('appliance', targets('k-tower', 'k-built', 'k-oven')),
    field('retro', targets('k-retro')),
    field('weave', targets('k-bowls')),
  )
  group(
    'Blat',
    field(
      'top',
      paint.filter(i => tops.includes(i) || i.product === 'k-splash'),
      tops.length ? 'Material blat' : 'Placaj',
    ),
    field(
      'topGrain',
      tops.filter(i => ['wood', 'pale', 'honey', 'walnut'].includes(config(i.product, i.kitchen).top)),
    ),
    field('thickness', tops),
    field('waterfall', targets(...islands)),
  )
  const inserted = (type: string) => tops.filter(i => config(i.product, i.kitchen).insert === type)
  group(
    'Dotări',
    field('insert', targets('k-island', 'k-peninsula', 'k-base', 'k-drawers')),
    fields(['bowl', 'count', 'mount', 'tap', 'tapMetal'], inserted('sink')),
    fields(['fuel', 'zones'], [...inserted('hob'), ...targets('k-hob')]),
    field('hood', targets('k-hood')),
    field('opening', targets('k-blind')),
  )
  group(
    under.length ? 'Soclu și LED' : 'Lumină',
    fields(['plinth', 'toe', 'recess'], under),
    field('power', lit, multi || lights.includes(id) ? 'Iluminare' : strips.includes(id) ? 'LED sub corp' : 'LED la soclu'),
    fields(
      ['kelvin', 'brightness'],
      lit.filter(i => config(i.product, i.kitchen).power === 'on'),
    ),
  )
  const active = groups.find(g => g.name === page) ?? groups[0]
  const p = productById(id)!
  return (
    <Dialog open title={multi ? 'Configurează selecția' : item.label || p.name} onClose={close} className={s.dialog}>
      <div className={s.body}>
        <div className={s.preview}>
          <Suspense fallback={<span>Se încarcă…</span>}>
            <Preview p={p} item={item} reset={reset} className={s.stage} />
          </Suspense>
          <Btn
            icon
            className={s.home}
            aria-label="Recentrează previzualizarea"
            title="Recentrează previzualizarea"
            onClick={() => resetCamera(n => n + 1)}
          >
            <RotateCcw />
          </Btn>
          <div className={s.caption}>
            {multi ? (
              <select aria-label="Piesa previzualizată" value={item.id} onChange={e => setFocus(e.target.value)}>
                {selected.map((i, n) => (
                  <option key={i.id} value={i.id}>
                    {n + 1}. {i.label || productById(i.product)?.name}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <Rotate3D />
                Trage pentru rotire
              </>
            )}
          </div>
        </div>
        <div className={s.controls}>
          {groups.length > 1 && (
            <nav aria-label="Opțiuni bucătărie" className={s.nav}>
              {groups.map(g => (
                <button key={g.name} aria-pressed={active === g} onClick={() => setPage(g.name)}>
                  {g.name}
                </button>
              ))}
            </nav>
          )}
          <div className={s.scroll} key={active.name}>
            {active.content}
          </div>
        </div>
      </div>
      <div className={s.footer}>
        <Btn
          disabled={!edits.size}
          onClick={() => {
            setEdits(new Map())
            setStyleName('')
            setScope(false)
          }}
        >
          Resetează
        </Btn>
        <Btn onClick={close}>Anulează</Btn>
        <Btn
          tone="primary"
          disabled={!edits.size}
          onClick={() => {
            applyKitchen(result)
            close()
          }}
        >
          Aplică{result.size > 1 ? ' (' + result.size + ')' : ''}
        </Btn>
      </div>
    </Dialog>
  )
}
