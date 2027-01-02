import type { Product } from './products'

export const choices = {
  textile: { fabric: 'In', knit: 'Buclé' },
  pillows: { mixed: 'Originale', olive: 'Olive și teracotă', cognac: 'Coniac și crem', none: 'Fără' },
  throw: { sand: 'Nisip', ivory: 'Ivoriu', olive: 'Verde', none: 'Fără' },
  feet: { oak: 'Stejar', dark: 'Nuc', black: 'Negru' },
  front: { plain: 'Neted', cane: 'Ratan', slats: 'Riflat' },
  mount: { floating: 'Suspendată', legs: 'Pe picioare' },
  led: { off: 'Stins', on: 'Aprins' },
  shape: { oval: 'Ovală', organic: 'Organică', nest: 'Duo' },
  surface: { stone: 'Travertin', marble: 'Marmură', oak: 'Stejar', walnut: 'Nuc' },
  pattern: { wool: 'Lână', vintage: 'Persan', geo: 'Geometric' },
  species: { olive: 'Măslin', monstera: 'Monstera' },
  pot: { ceramic: 'Ceramică', clay: 'Teracotă', basket: 'Coș împletit' },
  print: { sand: 'Dune', dusk: 'Amurg', sage: 'Frunze' },
  veil: { linen: 'In', sheer: 'Voal' },
}
export type Living = { [K in keyof typeof choices]?: keyof (typeof choices)[K] }
const defaults: Record<string, Living> = {
  'l-oval': { shape: 'oval', surface: 'stone' },
  'l-organic': { shape: 'organic', surface: 'walnut' },
  'l-nest': { shape: 'nest', surface: 'oak' },
  'l-wool': { pattern: 'wool' },
  'l-vintage': { pattern: 'vintage' },
  'l-geo': { pattern: 'geo' },
  'l-olive': { species: 'olive', pot: 'ceramic' },
  'l-monstera': { species: 'monstera', pot: 'basket' },
  'l-art': { print: 'sand' },
  'l-sheer': { veil: 'sheer' },
  curtain: { veil: 'linen' },
}
export function livingDefaults(p: Product): Living | undefined {
  if (p.model) return
  if (p.kind === 'sofa' || p.kind === 'corner') return { textile: 'fabric', pillows: 'mixed', throw: 'sand', feet: 'oak' }
  if (['media', 'media-low', 'media-hung', 'l-media'].includes(p.id))
    return { mount: p.z ? 'floating' : 'legs', front: p.id === 'l-media' ? 'cane' : 'plain', led: 'off' }
  return Object.hasOwn(defaults, p.id) ? defaults[p.id] : undefined
}
export function mediaBase(h: number, mount: Living['mount']) {
  return mount === 'legs' ? Math.min(115, h * 0.29) : 0
}

export function readLiving(p: Product, value: unknown) {
  const base = livingDefaults(p)
  if (!base || !value || typeof value !== 'object') return
  const result: Living = {}
  for (const key of Object.keys(base) as (keyof Living)[]) {
    const v = (value as Record<string, unknown>)[key]
    if (typeof v === 'string' && Object.hasOwn(choices[key], v)) Object.assign(result, { [key]: v })
  }
  if (Object.keys(result).length) return result
}

export function livingTitle(p: Product, edit?: Living) {
  if (!edit) return p.name
  const o = { ...livingDefaults(p), ...edit }
  if (o.shape && o.surface)
    return (
      (o.shape === 'nest' ? 'Măsuțe duo' : 'Măsuță ' + choices.shape[o.shape].toLowerCase()) +
      ' · ' +
      choices.surface[o.surface].toLowerCase()
    )
  if (o.front) return 'Comodă TV ' + (o.mount === 'legs' ? 'pe picioare' : 'suspendată') + ' · ' + choices.front[o.front].toLowerCase()
  if (o.species) return choices.species[o.species]
  if (o.pattern) return 'Covor · ' + choices.pattern[o.pattern]
  if (o.print) return 'Tablou · ' + choices.print[o.print]
  if (o.veil) return o.veil === 'sheer' ? 'Perdea de voal' : 'Draperie de in'
  return p.name
}
