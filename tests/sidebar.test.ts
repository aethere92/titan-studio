import { expect, it } from 'vitest'
import { productById, customProduct } from '../src/catalog/products'
import { searchFor } from '../src/catalog/search'
import { pack, unpack } from '../src/state/share'
import { emptyDesign } from '../src/state/design'
import { newItem } from '../src/model/placement'
import * as S from '../src/state/store'

it('matches units, decimal dimensions, synonyms, accents, and custom labels', () => {
  const p = customProduct('custom-0123456789', 'Bibliotecă verde', 800, 280, 2375)
  for (const q of ['80 cm', '80x28', '80 cm × 28 cm × 237,5 cm', '237.5 cm', 'shelf verde', 'biblioteca', 'glb 80x28'])
    expect(searchFor(q)(p), q).toBe(true)
  for (const q of ['8 cm', '28x80', '80x28x237', '80x29']) expect(searchFor(q)(p), q).toBe(false)
  expect(searchFor('stânga 100 cm')(p, 'stanga', { ...p, w: 1000 })).toBe(true)
})

it('shares names, restores group edits together and protects locked members', () => {
  const items = ['arm', 'chair'].map((product, j) => ({ ...newItem(productById(product)!), id: String(j), group: 'pair' }))
  S.createVariant('Grup', { ...emptyDesign(), items })
  S.editRows(['0'], { label: 'Stânga' })
  S.editRows(['0', '1'], { groupLabel: 'Lectură' })
  const copy = unpack(pack('Test', S.design())).design
  expect(copy.items[0]).toMatchObject({ label: 'Stânga', groupLabel: 'Lectură' })
  expect(copy.items[1].groupLabel).toBe('Lectură')
  S.editRows(['0', '1'], { hidden: true })
  expect(S.design().items.every(i => i.hidden)).toBe(true)
  S.undo()
  expect(S.design().items.some(i => i.hidden)).toBe(false)
  S.editRows(['0'], { locked: true })
  S.editRows(['0', '1'], 'delete')
  expect(S.design().items).toHaveLength(2)
})
