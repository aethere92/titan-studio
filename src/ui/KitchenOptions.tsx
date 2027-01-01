import { useState } from 'react'
import {
  cabinets,
  config,
  configurable,
  counters,
  faces,
  islands,
  lights,
  options,
  presetFor,
  presets,
  stones,
  strips,
  type Field,
  type Kitchen,
} from '../catalog/kitchen'
import { roomAt } from '../model/house'
import type { Item } from '../model/types'
import { patchItem, patchKitchen, useDesign, useHouse, toast } from '../state/store'
import { Btn } from './kit'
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
export function KitchenOptions({ items }: { items: Item[] }) {
  const house = useHouse(),
    all = useDesign().items
  const [scope, setScope] = useState(false)
  const selected = items.filter(hasKitchen),
    item = selected[0],
    id = item.product,
    multi = items.length > 1
  const o = config(id, item.kitchen),
    counter = counters.includes(id),
    cabinet = cabinets.includes(id)
  const location = roomAt(house, item.x, item.y)
  const room = location ? all.filter(i => styled(i) && roomAt(house, i.x, i.y)?.id === location.id) : []
  const paint = selected.filter(styled)
  const targets = scope && !multi ? room : paint
  const field = (key: Field, list = selected, label = labels[key]) => {
    if (!list.length) return null
    const values = new Set(list.map(i => config(i.product, i.kitchen)[key]))
    const value = values.size === 1 ? [...values][0] : ''
    const color =
      key === 'top'
        ? stones[value as keyof typeof stones]?.[1]
        : ['front', 'body', 'plinth'].includes(key)
          ? faces[value as keyof typeof faces]?.[1]
          : undefined
    return (
      <label className={s.field} key={key}>
        <span>{label}</span>
        <span className={s.choice}>
          {color && <i style={{ background: color }} />}
          <select
            aria-label={label}
            value={value ?? ''}
            onChange={e => {
              const patch: Kitchen = { [key]: e.currentTarget.value }
              patchKitchen(list, () => patch)
            }}
          >
            <option value="" disabled>
              {values.size > 1 ? 'Diferite' : 'Culoarea piesei'}
            </option>
            {Object.entries(options[key]).map(([v, name]) => (
              <option key={v} value={v}>
                {name}
              </option>
            ))}
          </select>
        </span>
      </label>
    )
  }
  const fields = (keys: Field[], list = selected) => keys.map(key => field(key, list))
  const presetsUI = paint.length > 0 && (
    <div className={s.styles}>
      {room.length > 1 && !multi && (
        <label className={s.all}>
          <input type="checkbox" checked={scope} onChange={e => setScope(e.target.checked)} />
          Aplică stilul în toată camera ({room.length})
        </label>
      )}
      {Object.keys(presets).map(name => (
        <button
          key={name}
          onClick={() => {
            patchKitchen(targets, i => presetFor(name, i.product))
            toast(name + ' · ' + targets.length + (targets.length === 1 ? ' piesă' : ' piese'))
          }}
        >
          <span>{name}</span>
          <span className={s.dots}>
            {[
              faces[presets[name].front as keyof typeof faces][1],
              name === 'Warm Japandi' ? '#e6dac7' : '#292526',
              stones[presets[name].top as keyof typeof stones][1],
            ].map(c => (
              <i key={c} style={{ background: c }} />
            ))}
          </span>
        </button>
      ))}
    </div>
  )
  const base = selected.filter(i => cabinets.includes(i.product) && !['k-side', 'k-shelf', 'k-toe', 'k-niche'].includes(i.product))
  const under = selected.filter(i => counters.includes(i.product) || ['k-tall', 'k-tower', 'k-cold'].includes(i.product))
  const lit = selected.filter(
    i => lights.includes(i.product) || strips.includes(i.product) || under.includes(i) || i.product === 'k-toe',
  )
  const lamp = lit.length > 0 && (
    <>
      {field('power', lit, multi || lights.includes(id) ? 'Iluminare' : strips.includes(id) ? 'LED sub corp' : 'LED la soclu')}
      {lit.some(i => config(i.product, i.kitchen).power === 'on') && fields(['kelvin', 'brightness'], lit)}
    </>
  )
  if (multi)
    return (
      <div className={s.form}>
        {presetsUI}
        {field(
          'front',
          selected.filter(i => cabinets.includes(i.product)),
        )}
        {fields(['body', 'style', 'grain', 'handle', 'metal'], base)}
        {field('plinth', under)}
        {field(
          'top',
          paint.filter(i => counters.includes(i.product) || i.product === 'k-splash'),
          'Blat și placaj',
        )}
        {field(
          'thickness',
          selected.filter(i => counters.includes(i.product)),
        )}
        {lamp}
      </div>
    )
  return (
    <div className={s.form}>
      {presetsUI}
      {['k-base', 'k-drawers', 'k-island', 'k-peninsula', 'k-sink'].includes(id) && field('layout')}
      {id === 'k-corner' && field('corner')}
      {islands.includes(id) && field('back')}
      {['k-upper', 'k-hood-in'].includes(id) && field('upper')}
      {id === 'k-tall' && field('tall')}
      {id === 'k-cold' && field('fridge')}
      {id === 'k-tower' && field('stack')}
      {['k-tower', 'k-built', 'k-oven'].includes(id) && field('appliance')}
      {['k-tall', 'k-cold', 'k-tower', 'k-upper', 'k-hood-in', 'k-side'].includes(id) && (
        <Btn
          tone="soft"
          disabled={item.locked || house.ceiling <= item.z}
          onClick={() => patchItem(item.id, { h: house.ceiling - item.z })}
        >
          Extinde până la tavan
        </Btn>
      )}
      {cabinet && field('front', selected, base.length ? 'Fronturi' : 'Finisaj')}
      {(base.length > 0 || id === 'k-niche') && field('body')}
      {fields(['style', 'grain', 'handle'], base)}
      {base.length > 0 && ['knob', 'gola', 'bar'].includes(o.handle) && field('metal')}
      {counter && (
        <>
          <strong>Blat</strong>
          {fields(['top', 'thickness'])}
          {islands.includes(id) && field('waterfall')}
          {['k-island', 'k-peninsula', 'k-base', 'k-drawers'].includes(id) && field('insert')}
        </>
      )}
      {o.insert === 'sink' && fields(['bowl', 'count', 'mount', 'tap', 'tapMetal'])}
      {(o.insert === 'hob' || id === 'k-hob') && fields(['fuel', 'zones'])}
      {id === 'k-hood' && field('hood')}
      {id === 'k-retro' && field('retro')}
      {id === 'k-blind' && field('opening')}
      {id === 'k-bowls' && field('weave')}
      {id === 'k-splash' && field('top', selected, 'Placaj')}
      {under.length > 0 && (
        <>
          <strong>Soclu</strong>
          {fields(['plinth', 'toe', 'recess'])}
        </>
      )}
      {lamp}
    </div>
  )
}
