import { useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import { choices, type Living } from '../catalog/living'
import { productById, swatches } from '../catalog/products'
import type { Item } from '../model/types'
import { publicFile } from '../pages'
import { patchItem } from '../state/store'
import { Configurator } from './Configurator'
import { Btn } from './kit'
import s from './KitchenOptions.module.css'
import oak from '../assets/oak.webp'
import ash from '../assets/ash.webp'
import marble from '../assets/stone.webp'

type Field = keyof Living
const labels: Record<Field, string> = {
  textile: 'Țesătură',
  pillows: 'Perne decorative',
  throw: 'Pătură',
  feet: 'Picioare',
  front: 'Fronturi',
  mount: 'Montaj',
  led: 'LED sub comodă',
  shape: 'Formă',
  surface: 'Material blat',
  pattern: 'Model',
  species: 'Plantă',
  pot: 'Ghiveci',
  print: 'Compoziție',
  veil: 'Material',
}
const colors = [
  'Alb',
  'Negru',
  'Antracit',
  'Salvie',
  'Nisip',
  'Stejar',
  'Nuc',
  'Albastru',
  'Alamă',
  'Teracotă',
  'Gri',
  'Verde',
  'Ivoriu',
  'Coniac',
  'Nuc închis',
  'Olive',
]
const palette = [...swatches, '#f1ede5', '#bb7447', '#50382e', '#636648']
const images: Record<string, string> = {
  oval: 'oval',
  organic: 'organic',
  nest: 'nest',
  wool: 'wool',
  vintage: 'vintage',
  geo: 'geo',
  monstera: 'monstera',
  olive: 'olive',
  sheer: 'sheer',
  cane: 'media',
}
function sample(field: Field, v: string) {
  if (images[v] && (v !== 'olive' || field === 'species'))
    return 'center / contain no-repeat url(' + publicFile('thumbs/l-' + images[v] + '.webp') + ')'
  if (field === 'pillows')
    return (
      {
        mixed: 'linear-gradient(100deg,#839187 33%,#bd6a48 33% 66%,#e0cba9 66%)',
        olive: 'linear-gradient(100deg,#778158 33%,#b56040 33% 66%,#e4d6bb 66%)',
        cognac: 'linear-gradient(100deg,#bb7447 33%,#f2e7cd 33% 66%,#97603f 66%)',
      } as Record<string, string>
    )[v]
  if (field === 'print')
    return (
      {
        sand: 'linear-gradient(165deg,#f7efdf 48%,#c4a682 48% 65%,#927258 65%)',
        dusk: 'linear-gradient(#a4937d,#64604c,#292e2a)',
        sage: 'radial-gradient(ellipse at center,#606849 30%,#f7efdf 31%)',
      } as Record<string, string>
    )[v]
  return (
    {
      sand: '#d8c9b5',
      olive: '#777957',
      ivory: '#f3eddb',
      dark: '#573925',
      black: '#292829',
      oak: 'center/cover url(' + oak + ')',
      walnut: 'linear-gradient(#673b2380,#673b2380),center/cover url(' + ash + ')',
      marble: 'center/cover url(' + marble + ')',
      stone: 'linear-gradient(#ddc8a980,#ddc8a980),center/cover url(' + marble + ')',
      ceramic: '#e5dfce',
      clay: '#bc6f4a',
      basket: 'repeating-linear-gradient(45deg,#d9b685 0 3px,#99724d 3px 5px)',
      plain: '#c8a273',
      slats: 'repeating-linear-gradient(90deg,#c8a273 0 7px,#715638 7px 10px)',
      linen: '#dfd3bf',
      fabric: 'repeating-linear-gradient(90deg,#eee4d0 0 1px,#c7bca9 1px 2px)',
      knit: 'radial-gradient(#c0b29e 30%,#efe5d8 40%) 0 0/5px 5px',
    } as Record<string, string>
  )[v]
}
export function LivingOptions({ item, base }: { item: Item; base: Living }) {
  const [draft, set] = useState<Item>()
  const [page, setPage] = useState('')
  const close = () => set(undefined)
  if (!draft)
    return (
      <Btn tone="soft" onClick={() => set(item)}>
        <SlidersHorizontal />
        Configurează piesa
      </Btn>
    )
  const p = productById(item.product)!
  const o = { ...base, ...draft.living }
  function field(key: Field) {
    const entries = Object.entries(choices[key])
    const illustrated = key !== 'mount' && key !== 'led'
    return (
      <section className={s.field} role="group" key={key} aria-label={labels[key]}>
        <h3>{labels[key]}</h3>
        <div className={illustrated ? s.tiles : s.chips} data-count={entries.length}>
          {entries.map(([v, name]) => (
            <button
              key={v}
              disabled={key === 'mount' && item.locked}
              aria-pressed={o[key] === v}
              onClick={() => {
                const mount = key === 'mount' ? { z: v === 'legs' ? 0 : item.z || p.z || 230 } : {}
                set({ ...draft!, ...mount, living: { ...draft!.living, [key]: v } })
              }}
            >
              {illustrated && <span className={s.sample} style={{ background: sample(key, v) }} />}
              {name}
              {illustrated && o[key] === v && <Check className={s.check} />}
            </button>
          ))}
        </div>
        {key === 'mount' && item.locked && <p className={s.summary}>Deblochează poziția pentru a schimba montajul.</p>}
      </section>
    )
  }
  const tint = (
    <section className={s.field}>
      <h3>{o.textile ? 'Tapițerie' : o.front ? 'Finisaj lemn' : o.print ? 'Ramă' : 'Culoare'}</h3>
      <div className={s.colors}>
        {palette.map((color, j) => (
          <button
            key={color}
            title={colors[j]}
            aria-label={colors[j]}
            aria-pressed={(draft.color ?? p.color) === color}
            onClick={() => set({ ...draft, color })}
          >
            <i style={{ backgroundColor: color }} />
          </button>
        ))}
      </div>
    </section>
  )
  const groups = o.textile
    ? [
        {
          name: 'Tapițerie',
          content: (
            <>
              {tint}
              {field('textile')}
              {field('feet')}
            </>
          ),
        },
        {
          name: 'Accesorii',
          content: (
            <>
              {field('pillows')}
              {field('throw')}
            </>
          ),
        },
      ]
    : [
        {
          name: 'Aspect',
          content: (
            <>
              {(Object.keys(base) as Field[]).map(field)}
              {!o.species && !o.shape && tint}
            </>
          ),
        },
      ]
  return (
    <Configurator {...{ groups, page, setPage, close }} item={draft} label="Opțiuni living">
      <div className={s.footer}>
        <Btn disabled={draft === item} onClick={() => set(item)}>
          Resetează
        </Btn>
        <Btn onClick={close}>Anulează</Btn>
        <Btn
          tone="primary"
          disabled={draft === item}
          onClick={() => {
            patchItem(item.id, { living: draft.living, color: draft.color, ...(item.z === draft.z ? {} : { z: draft.z }) })
            close()
          }}
        >
          Aplică
        </Btn>
      </div>
    </Configurator>
  )
}
