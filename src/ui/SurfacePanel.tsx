import { useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { commands, useStudio } from './state'
import {
  finishes,
  description,
  swatch,
  categories,
} from '../scene/materials.js'
import css from './Editor.module.css'
function Samples({ wall }: { wall: boolean }) {
  const { finish } = useStudio()
  const [all, setAll] = useState(false)
  const current = finishes.find((f) => f.id === finish)
  const options = categories.filter((c) =>
    wall ? c !== 'Parchet' : ['Parchet', 'Gresie'].includes(c),
  )
  const [group, select] = useState(
    current?.category || (wall ? 'Vopsea' : 'Parchet'),
  )
  const visible = finishes.filter((f) => f.category === group)
  return (
    <>
      {wall && (
        <label className="snap">
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => setAll(e.target.checked)}
          />
          Toți pereții acestei camere
        </label>
      )}
      <div className={css.applied}>
        <span>{current?.name || 'Finisaj inițial'}</span>
        <button
          data-finish="original"
          title="Revino la finisajul inițial"
          aria-pressed={!current}
          onClick={() => commands.finish('original', wall && all)}
        >
          <RotateCcw />
          Inițial
        </button>
      </div>
      <div className={css.types} aria-label="Tip finisaj">
        {options.map((c) => (
          <button
            key={c}
            aria-pressed={group === c}
            data-category={c}
            onClick={() => select(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className={css.samples}>
        {visible.map((f) => (
          <button
            key={f.id}
            data-finish={f.id}
            aria-pressed={finish === f.id}
            onClick={() => commands.finish(f.id, wall && all)}
          >
            <i style={{ background: swatch(f) }}>
              {finish === f.id && <Check />}
            </i>
            <b>{f.name}</b>
            <small>{description(f)}</small>
          </button>
        ))}
      </div>
    </>
  )
}
export function SurfacePanel() {
  const { tab, surfaceKey, surfaceKeys } = useStudio()
  return (
    <aside data-pane="surfaces" hidden={tab !== 'surfaces'}>
      <label>
        Suprafață
        <select
          id="surfaceKey"
          value={surfaceKey}
          onChange={(e) => commands.surface(e.target.value)}
        >
          {surfaceKeys.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      {tab === 'surfaces' && (
        <Samples key={surfaceKey} wall={surfaceKey.includes('Perete')} />
      )}
    </aside>
  )
}
