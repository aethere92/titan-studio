import { Armchair, Box, Eye, Footprints, PersonStanding, TriangleAlert } from 'lucide-react'
import { productById } from '../catalog/products'
import { roomAt } from '../model/house'
import { useChecks } from '../state/checks'
import { select, useDesign, useHouse, useStore } from '../state/store'
import { canSit, ensureStanding, standUp, viewpoint } from '../state/teleport'
import { EYE, useWalker } from '../state/walker'
import { Btn } from './kit'
import s from './Workspace.module.css'

export function ChecksPanel() {
  const { zones } = useChecks()
  const heat = useStore(v => v.heat),
    volumes = useStore(v => v.volumes),
    room = useStore(v => v.room)
  const eye = useWalker(w => w.eye ?? EYE),
    house = useHouse()
  const visible = useDesign().items.filter(i => !i.hidden && (!room || roomAt(house, i.x, i.y)?.id === room))
  const warnings = zones.filter(z => z.conflicts.length && visible.includes(z.item))
  const seats = visible.filter(canSit)
  return (
    <div className={s.body}>
      <h2>Verifică spațiul</h2>
      <div className={s.pair}>
        <Btn tone="soft" aria-pressed={volumes} onClick={() => useStore.setState({ volumes: !volumes })}>
          <Box />
          Utilizare
        </Btn>
        <Btn tone="soft" aria-pressed={heat} onClick={() => useStore.setState({ heat: !heat })}>
          <Footprints />
          Circulație
        </Btn>
      </div>
      {heat && (
        <>
          <div className={s.legend}>
            <span>Confortabil</span>
            <span>Îngust</span>
            <span>Inaccesibil</span>
          </div>
          <p>Trasee de la intrare cu ușile deschise, pe grilă de 5 cm. Trecere minimă de 50 cm, verde de la 80 cm liberi local.</p>
        </>
      )}
      {volumes && (
        <p>
          Albastru indică spațiul de utilizare. Roșu semnalează un posibil conflict. Curse și balamale orientative, de verificat pe produs.
        </p>
      )}
      <h3>La nivelul ochilor</h3>
      <label className={s.height}>
        Înălțimea ta <strong>{eye / 10 + 11} cm</strong>
        <input
          type="range"
          min={120}
          max={220}
          value={eye / 10 + 11}
          onChange={e => {
            const eye = (+e.target.value - 11) * 10
            useWalker.setState({ eye, ...(!useWalker.getState().seated && !useStore.getState().fly && { z: eye }) })
          }}
        />
      </label>
      <p>Ochii la {eye / 10} cm în picioare. Pozițiile așezate sunt aproximative.</p>
      <Btn
        tone="soft"
        onClick={() => {
          standUp()
          if (useStore.getState().fly) ensureStanding(room)
          useWalker.setState({ z: eye, path: [] })
          useStore.setState({ view: 'walk', fly: false, panel: null, pickObjects: false })
        }}
      >
        <PersonStanding />
        În picioare
      </Btn>
      {seats.length > 0 && (
        <details>
          <summary>
            <Armchair />
            Privește de pe mobilier · {seats.length}
          </summary>
          {seats.map(i => (
            <button key={i.id} className={s.row} onClick={() => viewpoint(i)}>
              <Eye />
              <span>
                {productById(i.product)!.name}
                <small>{roomAt(house, i.x, i.y)?.name}</small>
              </span>
            </button>
          ))}
        </details>
      )}
      {volumes && (
        <>
          <h3>Posibile conflicte · {warnings.length}</h3>
          {!warnings.length && <p>Nicio interferență detectată pentru volumele simulate.</p>}
          {warnings.map(({ item, label, conflicts }, k) => (
            <button
              key={k}
              className={s.row}
              onClick={() => {
                useStore.setState({ room: roomAt(house, item.x, item.y)?.id ?? null, view: 'plan' })
                select(item.id)
              }}
            >
              <TriangleAlert color="var(--danger)" />
              <span>
                {productById(item.product)!.name}
                <small>
                  {label} · {conflicts.join(' · ')}
                </small>
              </span>
            </button>
          ))}
        </>
      )}
    </div>
  )
}
