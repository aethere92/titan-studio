import { counters, strips } from './kitchen'
import type { Product } from './products'

export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-_]/g, ' ')
const aliases = [
  'sofa canapea canapele couch',
  'chair scaun scaune',
  'desk birou',
  'shelf bookcase biblioteca raft',
  'bed pat paturi',
  'table masa mese',
  'armchair fotoliu',
  'lamp lampa',
  'wardrobe dulap',
  'rug covor',
  'fridge frigider',
  'washer masina',
  'speaker boxa',
  'tv televizor',
  'cooker aragaz',
  'mirror oglinda',
].map(s => s.split(' '))
export function searchFor(query: string) {
  const dimensions: number[][] = []
  const words = plain(query)
    .replace(
      /(\d+(?:[.,]\d+)?(?:\s*(?:cm)?\s*[x×]\s*\d+(?:[.,]\d+)?){1,2})\s*(?:cm)?|\b(\d+(?:[.,]\d+)?)\s*cm\b/g,
      (_, tuple, single) => {
        dimensions.push(
          (tuple ?? single).split(/\s*(?:cm)?\s*[x×]\s*/).map((v: string) => Math.round(Number(v.replace(',', '.')) * 10)),
        )
        return ' '
      },
    )
    .split(/\s+/)
    .filter(Boolean)
    .map(w => aliases.find(a => a.includes(w)) ?? [w])
  return (p: Product, label = '', size: Pick<Product, 'w' | 'd' | 'h'> = p) => {
    const dims = [size.w, size.d, size.h]
    if (!dimensions.every(ds => (ds.length === 1 ? dims.includes(ds[0]) : ds.every((n, i) => dims[i] === n)))) return false
    const text = plain(
      [counters.includes(p.id) ? 'blat soclu led' : '', strips.includes(p.id) ? 'led' : '',
       ['k-island','k-peninsula','k-base','k-drawers'].includes(p.id) ? 'chiuvetă baterie plită gaz inducție' : '',
       p.id==='k-hob'||p.id==='k-oven'?'gaz inducție':'',p.id==='k-sink'?'baterie':'',p.id==='k-blind'?'rulou':'',
       label, p.name, p.type, p.cat, p.brand, p.id, p.id.startsWith('custom-') ? 'GLB' : '', ...dims.map(v => v / 10)].join(' '),
    )
    return words.every(group => group.some(w => text.includes(w.replace(',', '.'))))
  }
}
