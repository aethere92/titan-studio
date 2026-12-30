import { commands, useStudio } from './state'
const presets = ['Simetric', 'Grupat', 'În L', 'Cinema', 'Insulă']
const hints = [
  'birou centrat',
  'biblioteci alăturate',
  'birou lateral',
  'birou în spate',
  'canapea centrală',
]
export function LayoutPicker({ id }: { id: 'livingLayout' | 'savedList' }) {
  const { active, saved, layout, draftName, dirty } = useStudio()
  const pick = active || (draftName ? 'draft' : String(layout))
  return (
    <select
      id={id}
      aria-label="Amenajare"
      value={pick}
      title={
        saved.find((o) => o.id === active)?.name || draftName || presets[layout]
      }
      onChange={(e) => {
        const value = e.target.value
        e.target.blur()
        if (value === 'draft') return
        if (saved.some((o) => o.id === value))
          commands.perspective('saved:' + value)
        else commands.layout(Number(value))
      }}
    >
      {draftName && !active && (
        <option value="draft">{draftName} · copie</option>
      )}
      {saved.length > 0 && (
        <optgroup label="Amenajările mele">
          {saved.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
              {dirty && o.id === active ? ' *' : ''}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Preseturi">
        {[3, 4, 0, 1, 2].map((n) => (
          <option key={n} value={n}>
            {presets[n]} · {hints[n]}
          </option>
        ))}
      </optgroup>
    </select>
  )
}
