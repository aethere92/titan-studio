import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  RotateCw,
  RotateCcw,
  Undo2,
  Redo2,
  Check,
  Eye,
  EyeOff,
  ChevronDown,
  SlidersHorizontal,
  MapPin,
  Move3d,
  Palette,
  Armchair,
  FolderOpen,
  MousePointer2,
  Trash2,
  ArrowLeft,
} from 'lucide-react'
import { Projects } from './Projects'
import { SurfacePanel } from './SurfacePanel'
import { commands, tab, useStudio } from './state'
import { Catalog } from './Catalog'
import styles from './Editor.module.css'
export function EditorOverlay() {
  return (
    <>
      <div id="editStage" tabIndex={-1} hidden>
        <output id="snapHint" />
        <div id="gizmo" hidden>
          <button
            data-axis="x"
            title="Mută pe axa X"
            aria-label="Mută pe axa X"
          >
            <ArrowRight strokeWidth={2.6} />
          </button>
          <button
            data-axis="z"
            title="Mută pe axa Y"
            aria-label="Mută pe axa Y"
          >
            <ArrowRight strokeWidth={2.6} />
          </button>
          <button
            id="turnHandle"
            title="Rotește 45° (R)"
            aria-label="Rotește 45°"
          >
            <RotateCw strokeWidth={2.4} />
          </button>
        </div>
      </div>
      <button
        id="foldEdit"
        hidden
        aria-controls="studioEdit"
        aria-expanded="true"
        aria-label="Restrânge panoul"
      >
        <ChevronRight strokeWidth={2.3} aria-hidden="true" />
      </button>
    </>
  )
}
function Inspector() {
  const state = useStudio()
  const item = state.pieces.find((p) => p.id === state.current)
  const hidden = state.hidden.some((p) => p.id === state.current)
  const product = item?.product
  return (
    <aside data-pane="object" hidden={state.tab !== 'object'}>
      <div className={styles.itemTitle}>
        {state.chosen && (
          <button
            id="allPieces"
            title="Înapoi la piese"
            aria-label="Înapoi la piese"
            onClick={() => commands.deselect()}
          >
            <ArrowLeft />
          </button>
        )}
        <select
          id="piece"
          aria-label="Piesa selectată"
          value={state.chosen ? state.current : ''}
          onChange={(e) => commands.select(e.target.value)}
        >
          <option value="" disabled>
            Alege o piesă…
          </option>
          {state.pieces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {state.hidden.some((h) => h.id === p.id) ? ' · ascuns' : ''}
            </option>
          ))}
        </select>
      </div>
      {!state.chosen && (
        <>
          <small>Atinge o piesă din scenă sau alege din această cameră.</small>
          <div className={styles.items}>
            {state.nearby
              .filter((p) => !state.hidden.some((h) => h.id === p.id))
              .map((p) => (
                <button key={p.id} onClick={() => commands.select(p.id)}>
                  {p.name}
                  <ChevronRight />
                </button>
              ))}
          </div>
        </>
      )}
      <div className={styles.stack} hidden={!state.chosen}>
        {hidden ? (
          <small>Această piesă este ascunsă.</small>
        ) : (
          <small id="pieceSize">{state.dimensions}</small>
        )}
        {state.collisions.length > 0 && (
          <div className="collisions">
            <small>Se suprapune cu</small>
            {state.collisions.map((p) => (
              <button key={p.id} onClick={() => commands.hide(p.id)}>
                {p.name} · Ascunde
              </button>
            ))}
          </div>
        )}
        <div hidden={hidden} className="pair">
          <button id="turnLeft">
            <RotateCcw />
            −45°
          </button>
          <button id="turnRight">
            <RotateCw />
            +45°
          </button>
          <button id="rotatePiece">
            <RotateCw />
            +90°
          </button>
        </div>
        <button id="hidePiece" className={hidden ? 'primary' : ''}>
          {hidden ? (
            <>
              <Eye />
              Arată piesa
            </>
          ) : (
            <>
              <EyeOff />
              Ascunde piesa
            </>
          )}
        </button>
        <div hidden={hidden} className={styles.stack}>
          {product?.url && (
            <a
              className="productLink"
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {product.brand} · {product.name}
              <ArrowUpRight />
            </a>
          )}
          <details id="precise" className={styles.details}>
            <summary>
              <SlidersHorizontal /> Poziție precisă <ChevronDown />
            </summary>
            <div className={styles.stack}>
              <div className="pair">
                <label>
                  X · cm
                  <input type="number" step="0.5" id="posX" />
                </label>
                <label>
                  Y · cm
                  <input type="number" step="0.5" id="posY" />
                </label>
              </div>
              <label>
                Unghi față de poziția inițială (°)
                <input id="angleInput" type="number" step="1" />
              </label>
              <label className="snap">
                <input type="checkbox" id="snapEdges" defaultChecked />
                Aliniază muchiile la 5 cm
              </label>
              <button id="restorePiece" hidden={state.custom}>
                Restabilește poziția
              </button>
            </div>
          </details>
          <button id="deletePiece" hidden={!state.custom}>
            <Trash2 />
            Elimină din cameră
          </button>
          <small id="conflict" role="status" hidden={!state.conflict}>
            {state.conflict}
          </small>
        </div>
      </div>
      <details
        hidden={!state.hidden.length || state.chosen}
        id="hiddenPieces"
        className={styles.details}
      >
        <summary>
          Piese ascunse ({state.hidden.length}) <ChevronDown />
        </summary>
        {state.hidden.map((p) => (
          <button key={p.id} onClick={() => commands.reveal(p.id)}>
            <Eye />
            {p.name}
          </button>
        ))}
        <button id="showAllPieces">Arată tot</button>
      </details>
      <details hidden={hidden && state.chosen} className={styles.details}>
        <summary>
          <MousePointer2 />
          Cum mut piesele?
          <ChevronDown />
        </summary>
        <small>
          Alege o piesă și trage-o în scenă. Glisează în altă parte pentru
          privire. R rotește cu 45°, H ascunde și Alt dezactivează temporar
          alinierea. Săgețile mută cu 1 cm sau cu 10 cm dacă ții Shift.
          Coordonatele pornesc din stânga sus a planului.
        </small>
      </details>
    </aside>
  )
}
const tools = [
  ['object', 'Piese', Move3d],
  ['catalog', 'Mobilier', Armchair],
  ['surfaces', 'Finisaje', Palette],
  ['save', 'Proiecte', FolderOpen],
] as const
export function Editor() {
  const state = useStudio()
  return (
    <section id="studioEdit" hidden aria-label="Editor 3D">
      <div className={styles.header}>
        <b>Mobilier</b>
        <label className={styles.room}>
          <MapPin />
          <select id="editRegion" aria-label="Zonă">
            <option value="all">Apartament</option>
            <option value="living">Sufragerie</option>
            <option value="bed">Dormitor</option>
            <option value="hall">Hol</option>
            <option value="kitchen">Bucătărie</option>
            <option value="bath">Baie și degajament</option>
            <option value="balcony">Balcon</option>
          </select>
        </label>
        <button
          id="backEdit"
          title="Anulează"
          aria-label="Anulează"
          disabled={!state.undo}
        >
          <Undo2 aria-hidden="true" />
        </button>
        <button
          id="nextEdit"
          title="Refă"
          aria-label="Refă"
          disabled={!state.redo}
        >
          <Redo2 aria-hidden="true" />
        </button>
        <button id="endEdit" className="primary">
          <Check aria-hidden="true" /> Gata
        </button>
        <div className={styles.tabs}>
          {tools.map(([id, label, Icon]) => (
            <button
              key={id}
              data-tab={id}
              aria-pressed={state.tab === id}
              onClick={() => commands.tool(id, state.room)}
            >
              <Icon />
              {label}
              {id === 'save' && state.dirty && (
                <i title="Modificări nesalvate" />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="editGrid">
        <SurfacePanel />
        <Catalog />
        <Inspector />
        <Projects />
      </div>
    </section>
  )
}
