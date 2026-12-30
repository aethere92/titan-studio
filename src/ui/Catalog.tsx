import { Plus, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { commands, useStudio, type Product } from './state'
import { products } from '../catalog/models.js'
import previews from '../catalog/previews.json'
import css from './Catalog.module.css'
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ø', 'o')
    .trim()
const categories = [
  'Canapea',
  'Colțar',
  'Dulap',
  'Bibliotecă',
  'Comodă',
  'Comodă TV',
  'Birou',
  'Fotoliu',
  'Noptieră',
  'Alte piese',
]
const labels = [
  'Canapele',
  'Colțare',
  'Dulapuri',
  'Biblioteci și etajere',
  'Comode',
  'Comode TV',
  'Birouri',
  'Fotolii',
  'Noptiere',
  'Alte piese',
]
function category(p: Product) {
  if (p.brand) return p.type
  if (p.id === 'arm') return 'Fotoliu'
  return (
    categories.find((c) => clean(p.name).startsWith(clean(c))) ??
    (p.type === 'raft'
      ? 'Bibliotecă'
      : p.type === 'canapea'
        ? 'Canapea'
        : 'Alte piese')
  )
}
const list = (products as Product[])
  .map((p) => {
    const group = category(p)
    const info = [
      p.bed && 'Extensibilă',
      p.short && (p.left ? 'L stânga' : 'L dreapta'),
      p.doors &&
        (p.doors === 1 ? '1 ușă' : p.doors + ' uși') +
          (p.slide ? ' glisante' : ''),
      p.mirror && 'oglindă',
      p.drawers && (p.drawers === 1 ? '1 sertar' : p.drawers + ' sertare'),
    ]
      .filter(Boolean)
      .join(' · ')
    const size = [p.w, p.d, p.h]
      .map((v) => Math.round(v * 1000) / 10)
      .join(' × ')
    const text = clean(
      [
        p.brand,
        p.name,
        p.type,
        group,
        labels[categories.indexOf(group)],
        info,
        size,
        p.url?.split('/').filter(Boolean).pop()?.replaceAll('-', ' '),
      ].join(' '),
    )
    return { p, group, text, size, info }
  })
  .sort(
    (a, b) =>
      categories.indexOf(a.group) - categories.indexOf(b.group) ||
      a.p.w - b.p.w,
  )
const images: Record<string, string> = previews
export function Catalog() {
  const { tab, catalogNote } = useStudio()
  const [search, query] = useState(''),
    [group, filter] = useState(''),
    [brand, store] = useState(''),
    [width, limit] = useState('')
  if (tab !== 'catalog') return <aside data-pane="catalog" hidden />
  const terms = clean(search).split(/\s+/)
  const results = list.filter(
    (r) =>
      (!group || r.group === group) &&
      (!brand || r.p.brand === brand) &&
      (!width || r.p.w * 100 <= Number(width) + 0.0001) &&
      terms.every((t) => r.text.includes(t)),
  )
  return (
    <aside data-pane="catalog">
      <input
        type="search"
        placeholder="Caută piesă sau model"
        aria-label="Caută mobilier"
        id="search"
        value={search}
        onChange={(e) => query(e.target.value)}
      />
      <div className={css.filters}>
        <select
          aria-label="Categorie"
          value={group}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Toate piesele</option>
          {categories.map((g, i) => (
            <option key={g} value={g}>
              {labels[i]}
            </option>
          ))}
        </select>
        <select
          aria-label="Magazin"
          value={brand}
          onChange={(e) => store(e.target.value)}
        >
          <option value="">Brand</option>
          <option>IKEA</option>
          <option>JYSK</option>
        </select>
        <input
          type="number"
          min="1"
          inputMode="numeric"
          placeholder="Max. cm"
          aria-label="Lățime maximă în cm"
          value={width}
          onChange={(e) => limit(e.target.value)}
        />
      </div>
      <div className={css.count}>
        <b>
          {results.length} din {list.length} piese
        </b>
        {(group || brand || search || width) && (
          <button
            onClick={() => {
              query('')
              filter('')
              store('')
              limit('')
            }}
          >
            Resetează
          </button>
        )}
      </div>
      <small>
        Lățime × adâncime × înălțime în cm. Aspect orientativ. Apasă pe model ca
        să-l adaugi.
      </small>
      {catalogNote && <output role="status">{catalogNote}</output>}
      <div className={css.grid} id="productGrid">
        {results.map(({ p, info, size, group }) => (
          <article key={p.id}>
            <button
              onClick={() => commands.add(p)}
              aria-label={'Adaugă ' + group + ' ' + p.name + ' ' + size}
            >
              <Plus className={css.add} aria-hidden="true" />
              <img loading="lazy" decoding="async" alt="" src={images[p.id]} />
              <strong>{p.name}</strong>
              <span>{size} cm</span>
              <span>{info || group}</span>
            </button>
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={'Vezi ' + p.name + ' la ' + p.brand}
              >
                {p.brand} <ArrowUpRight aria-hidden="true" />
              </a>
            )}
          </article>
        ))}
      </div>
    </aside>
  )
}
