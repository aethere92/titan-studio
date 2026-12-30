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
  const { active, saved, layout, draftName, dirty, room, japandi } = useStudio()
  const kitchen = room === 'Bucătărie'
  const living = room === 'Sufragerie' || room === 'Apartament'
  const current = kitchen
    ? japandi
      ? 'japandi'
      : 'classic'
    : living
      ? String(layout)
      : 'current'
  const pick = active || (draftName ? 'draft' : current)
  return (
    <select
      id={id}
      aria-label="Amenajare"
      value={pick}
      title={
        saved.find((o) => o.id === active)?.name ||
        draftName ||
        (kitchen
          ? japandi
            ? 'Japandi · Stejar'
            : 'Clasică'
          : living
            ? presets[layout]
            : room)
      }
      onChange={(e) => {
        const value = e.target.value
        e.target.blur()
        if (value === 'draft' || value === 'current') return
        if (value === 'save')
          return document.getElementById('projects')!.click()
        if (value === 'japandi' || value === 'classic')
          return commands.kitchenStyle(value === 'japandi')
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
              {o.id === active && id === 'livingLayout'
                ? kitchen
                  ? japandi
                    ? ' · Japandi'
                    : ' · Clasică'
                  : living
                    ? ' · ' + presets[layout]
                    : ''
                : ''}
              {dirty && o.id === active ? ' *' : ''}
            </option>
          ))}
        </optgroup>
      )}
      {kitchen ? (
        <optgroup label="Bucătărie">
          <option value="classic">Clasică</option>
          <option value="japandi">Japandi · Stejar</option>
        </optgroup>
      ) : living ? (
        <optgroup label="Sufragerie">
          {[3, 4, 0, 1, 2].map((n) => (
            <option key={n} value={n}>
              {presets[n]} · {hints[n]}
            </option>
          ))}
        </optgroup>
      ) : (
        <option value="current" disabled>
          Varianta curentă
        </option>
      )}
      {id === 'livingLayout' && (
        <option value="save">Salvează amenajarea…</option>
      )}
    </select>
  )
}
