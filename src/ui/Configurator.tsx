import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Rotate3D, RotateCcw } from 'lucide-react'
import { livingTitle } from '../catalog/living'
import { productById } from '../catalog/products'
import type { Item } from '../model/types'
import { Btn, Dialog } from './kit'
import s from './KitchenOptions.module.css'

const Preview = lazy(() => import('./ProductPreview'))
export type Group = { name: string; content: ReactNode }
export function Configurator({
  item,
  selected = [],
  multi = false,
  groups,
  page,
  setPage,
  setFocus,
  close,
  label,
  children,
}: {
  item: Item
  selected?: Item[]
  multi?: boolean
  groups: Group[]
  page: string
  setPage: (page: string) => void
  setFocus?: (id: string) => void
  close: () => void
  label: string
  children: ReactNode
}) {
  const [reset, resetCamera] = useState(0)
  const active = groups.find(g => g.name === page) ?? groups[0]
  const p = productById(item.product)!
  return (
    <Dialog
      open
      title={multi ? 'Configurează selecția' : item.label || livingTitle(p, item.living)}
      onClose={close}
      className={s.dialog}
    >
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
              <select aria-label="Piesa previzualizată" value={item.id} onChange={e => setFocus?.(e.target.value)}>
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
            <nav aria-label={label} className={s.nav}>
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
      {children}
    </Dialog>
  )
}
