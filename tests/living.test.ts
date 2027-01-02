import { expect, it } from 'vitest'
import { productById } from '../src/catalog/products'
import { readLiving, livingTitle } from '../src/catalog/living'
import { emptyDesign, sanitize } from '../src/state/design'
import { withSetup, setupById, isCurrent } from '../src/state/setups'
import { encode, decode } from '../src/state/share'
import { carry, support, onTop } from '../src/model/editor'

it.each(['l-warm', 'l-moody', 'l-natural'])('%s păstrează finisajele și obiectele de pe blat', async id => {
  const setup = setupById(id)
  const original = withSetup(emptyDesign(), setup)
  const { design } = await decode(await encode(setup.name, original))
  expect(design.items.map(i => i.living)).toEqual(original.items.map(i => i.living))
  expect(isCurrent(design, setup)).toBe(true)
  const media = design.items.find(i => i.product === 'l-media')!
  const moved = carry(design.items, new Map([[media.id, { ...media, z: 0 }]]))
  expect(moved.filter(i => i.product === 'speaker-solo').map(i => i.z)).toEqual([media.h, media.h])
  const books = design.items.find(i => i.product === 'still-books')!
  const table = support(books, design.items)!
  expect(onTop(books, table)).toBe(true)
  media.living = { front: 'slats' }
  expect(isCurrent(design, setup)).toBe(false)
})
it('acceptă numai setările piesei și păstrează proiectele fără configurare', () => {
  const p = productById('l-oval')!
  expect(readLiving(p, { shape: 'nest', surface: 'bogus', led: 'on' })).toEqual({ shape: 'nest' })
  expect(readLiving(p, { shape: 'constructor' })).toBeUndefined()
  expect(livingTitle(p, { shape: 'organic', surface: 'walnut' })).toBe('Măsuță organică · nuc')
  expect(sanitize({ items: [{ product: 'media', x: 10, y: 20 }] }).items[0].living).toBeUndefined()
})
