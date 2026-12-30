import './Survey.css'
import { useStudio, commands } from './state'
import styles from './Navigation.module.css'
import { createRoot } from 'react-dom/client'
import { useSyncExternalStore } from 'react'
import { createPortal, flushSync } from 'react-dom'
import {
  Box,
  Cuboid,
  Scan,
  Footprints,
  Map,
  Maximize,
  Menu,
  X,
  LockKeyhole,
  FolderOpen,
  PaintRoller,
  Sofa,
  PencilRuler,
  Ruler,
  MousePointer2,
  ArrowLeftRight,
  BrickWall,
  RotateCcw,
} from 'lucide-react'
import { LayoutPicker } from './LayoutPicker'
import { Editor, EditorOverlay } from './Editor'
const touchLayout = matchMedia('(max-width:820px),(pointer:coarse)')
function subscribeLayout(change: () => void) {
  touchLayout.addEventListener('change', change)
  return () => touchLayout.removeEventListener('change', change)
}
function WallControl() {
  const { wallHeight } = useStudio()
  const mobile = useSyncExternalStore(
    subscribeLayout,
    () => touchLayout.matches,
  )
  const control = (
    <div id="wallControl" title="Înălțimea vizibilă a pereților">
      <BrickWall />
      <span>Pereți · {wallHeight ? wallHeight + ' cm' : 'Auto'}</span>
      <input
        aria-label="Înălțime vizibilă pereți (cm)"
        id="wallHeight"
        type="range"
        min="10"
        max="260"
        step="5"
        value={wallHeight || 90}
        onChange={(e) => commands.height(Number(e.target.value))}
      />
      <button
        type="button"
        aria-label="Pereți automați"
        onClick={() => commands.height(0)}
      >
        <RotateCcw />
      </button>
    </div>
  )
  return mobile
    ? createPortal(control, document.getElementById('app')!)
    : control
}
function Header() {
  const { mode, room, field, clickWalk, measuring } = useStudio()
  return (
    <>
      <header>
        <div className="brand row">
          <span>
            <Box />
          </span>
          <div>
            Titan Studio<small>2 camere · Nemobilat</small>
          </div>
        </div>
        <div className="sceneTools">
          <button
            id="ruler"
            aria-pressed={measuring}
            title="Măsoară între două puncte"
            onClick={() => commands.ruler()}
          >
            <Ruler /> Măsoară
          </button>
          {mode === 'walk' && (
            <button
              id="clickWalk"
              title="Mergi la punctul ales pe podea"
              aria-pressed={clickWalk}
              onClick={() => commands.walkToggle()}
            >
              <MousePointer2 />
              Mers la clic
            </button>
          )}
          {mode === 'model' && <WallControl />}
        </div>
        <nav>
          <button id="model" className={mode === 'model' ? 'active' : ''}>
            <Cuboid />
            Model 3D
          </button>
          <button id="plan" className={mode === 'plan' ? 'active' : ''}>
            <Scan />
            Plan 2D
          </button>
          <button id="walk" className={mode === 'walk' ? 'active' : ''}>
            <Footprints />
            Tur virtual
          </button>
        </nav>
        <div className="bar">
          <button
            id="finishes"
            aria-label="Finisaje"
            title="Finisaje"
            onClick={() => {
              const app = document.getElementById('app')!
              if (!app.classList.contains('editing'))
                document.getElementById('editHome')!.click()
              if (app.classList.contains('folded'))
                document.getElementById('foldEdit')!.click()
              commands.tool('surfaces', room)
            }}
          >
            <PaintRoller /> Finisaje
          </button>
          <button id="addFurniture" aria-label="Mobilier" title="Mobilier">
            <Sofa aria-hidden="true" />
            Mobilier
          </button>
          <button id="editHome" aria-label="Editează" title="Editează">
            <PencilRuler />
            <span id="editAction">Editează</span>
          </button>
          <button
            id="projects"
            aria-label="Proiecte"
            title="Salvează și distribuie"
            onClick={() => {
              const app = document.getElementById('app')!
              if (!app.classList.contains('editing'))
                document.getElementById('editHome')!.click()
              if (app.classList.contains('folded'))
                document.getElementById('foldEdit')!.click()
              commands.tool('save', room)
            }}
          >
            <FolderOpen />
            Proiecte
          </button>
          <button id="measure" aria-label="Cote" title="Cote din plan">
            <ArrowLeftRight /> Cote
          </button>
          <button
            id="lockStudio"
            title="Blochează aplicația"
            aria-label="Blochează"
          >
            <LockKeyhole aria-hidden="true" />
            <span className="mobileText">Blochează</span>
          </button>
          <button id="photo" aria-label="Schiță" title="Schița originală">
            <Map /> Schiță
          </button>
          <button id="full" title="Ecran complet">
            <Maximize />
            <span className="mobileText">Ecran complet</span>
          </button>
        </div>
      </header>
      <div id="fieldControl" hidden={mode !== 'walk'}>
        <label>
          Unghi vizual · {field}°
          <input
            id="fov"
            type="range"
            min="38"
            max="108"
            value={field}
            onChange={(e) => commands.fov(Number(e.target.value))}
          />
        </label>
        <button
          onClick={() => commands.fov(76)}
          aria-label="Resetează unghiul vizual la 76°"
        >
          <RotateCcw aria-hidden="true" />
          76°
        </button>
      </div>
    </>
  )
}
function openProducts(room: string) {
  const all = Array.from(
    document.querySelectorAll<HTMLAnchorElement>(
      '#products a,#wetPlan a,#bedshop a,#kplan a',
    ),
  )
  const groups: Record<string, number[]> = {
    Sufragerie: [0, 1, 2, 3, 4, 5],
    Baie: [6, 7, 8, 9],
    Degajament: [10, 11],
    Dormitor: Array.from({ length: 23 }, (_, i) => i + 12),
    Bucătărie: [35, 36, 37, 38, 39, 40],
  }
  groups['Hol'] = [10, 11]
  groups['Balcon'] = []
  const host = document.getElementById('roomLinks')!
  host.replaceChildren()
  document.getElementById('roomTitle')!.textContent =
    'Repere de cumpărare · ' + room
  const rooms =
    room === 'Apartament'
      ? Object.keys(groups).filter((r) => r !== 'Hol')
      : [room]
  for (const r of rooms) {
    if (room === 'Apartament') {
      const h = document.createElement('h3')
      h.textContent = r
      host.append(h)
    }
    if (r === 'Hol') host.append('ALBERT · etajeră existentă. În degajament:')
    if (r === 'Balcon')
      host.append(
        'Sky-Watcher Classic 200P · telescop existent. Mobilierul de balcon este orientativ.',
      )
    for (const id of groups[r] || []) {
      const a = all[id]
      if (!a) continue
      const link = a.cloneNode(true) as HTMLAnchorElement
      link.rel = 'noopener noreferrer'
      host.append(link)
    }
  }
  document.querySelector<HTMLDialogElement>('#roomList')!.showModal()
}
function Views() {
  const { room, overview, japandi } = useStudio()
  return (
    <>
      <div id="viewDock">
        <strong>{room}</strong>
        <span id="userPlan" hidden></span>
        <select
          id="quickView"
          value=""
          onChange={(e) => {
            commands.perspective(e.target.value)
            e.target.blur()
          }}
          aria-label="Schimbă perspectiva"
        >
          <option value="">Schimbă vederea</option>
          <optgroup label="Camere">
            <option value="3">Sufragerie</option>
            <option value="bed">Dormitor</option>
            <option value="kit">Bucătărie</option>
            <option value="bath">Baie</option>
            <option value="hall">Hol</option>
            <option value="wash">Degajament</option>
            <option value="balcony">Balcon</option>
          </optgroup>
          <optgroup label="Sufragerie · puncte de vedere">
            <option value="top">Plan de sus</option>
            <option value="1">De pe canapea spre TV</option>
            <option value="0">Spre colțar</option>
            <option value="2">Birou</option>
            <option value="wow">Detaliu · colecția WoW</option>
          </optgroup>
          <optgroup label="Alte detalii">
            <option value="4">Hol · ALBERT</option>
            <option value="5">Balcon · telescop</option>
            <option value="6">Biblioteca îngustă</option>
          </optgroup>
        </select>
        <button id="roomProducts" onClick={() => openProducts(room)}>
          Produse
        </button>
      </div>
      <div
        className={'bar ' + styles.layouts}
        id="livingStyle"
        data-kitchen={japandi ? 'japandi' : 'classic'}
      >
        <label>
          Amenajare <LayoutPicker id="livingLayout" />
        </label>
        <button id="overview" hidden={room !== 'Sufragerie'}>
          {overview ? 'Intră în tur' : 'Vezi de sus'}
        </button>
        <span id="audioWarning" className={styles.warning} hidden />
      </div>
    </>
  )
}
function Survey() {
  const { measuring, clickWalk, mode } = useStudio()
  return (
    <>
      <svg id="surveyLine" aria-hidden="true">
        <line stroke="white" strokeWidth="5" />
        <line stroke="#105944" strokeWidth="2.5" />
        <circle r="6" />
        <circle r="6" />
      </svg>
      <div id="survey" hidden={!measuring}>
        <Ruler />
        <output id="distance" aria-live="polite" />
        <button
          onClick={() => commands.clearRuler()}
          title="Măsurare nouă"
          aria-label="Măsurare nouă"
        >
          <RotateCcw />
        </button>
        <button onClick={() => commands.ruler()} aria-label="Închide măsurarea">
          <X />
        </button>
      </div>
      {mode === 'walk' && clickWalk && !measuring && (
        <button
          id="leaveWalk"
          title="Oprește mersul la clic"
          onClick={() => commands.walkToggle()}
        >
          <MousePointer2 />
          Mers la clic
          <X />
        </button>
      )}
      <div id="walkStatus" role="status" hidden />
      <div id="walkTarget" hidden />
      <dialog id="roomDimensions">
        <div className="row">
          <b>Cote din plan</b>
          <button
            aria-label="Închide"
            onClick={() =>
              document
                .querySelector<HTMLDialogElement>('#roomDimensions')!
                .close()
            }
          >
            <X />
          </button>
        </div>
        <p>Sufragerie · 340 × 535 cm</p>
        <p>Dormitor · 340 × 344,5 cm</p>
        <p>Bucătărie · 220 × 294 cm</p>
        <p>Baie · 226 × 183,5 cm</p>
        <p>Hol · 220 × 364 cm, inclusiv debara</p>
        <p>Balcon · adâncime 130 cm</p>
        <p>Folosește „Măsoară” pentru distanțe între puncte din model.</p>
      </dialog>
    </>
  )
}
function App() {
  return (
    <>
      <button
        id="openMenu"
        aria-label="Meniu camere și setări"
        aria-controls="controls"
        aria-expanded="false"
        onClick={(e) => {
          const open = document
            .getElementById('app')!
            .classList.toggle('controlsOpen')
          e.currentTarget.setAttribute('aria-expanded', String(open))
          if (open) document.getElementById('controls')!.scrollTop = 0
        }}
      >
        <Menu aria-hidden="true" className="menuIcon" />
        <X aria-hidden="true" className="closeIcon" />
        {useStudio().room}
      </button>
      <div id="controls">
        <Header />
        <Views />
        <div id="extras" />
      </div>
      <dialog id="roomList">
        <div className="row">
          <b id="roomTitle" />
          <button
            onClick={() =>
              document.querySelector<HTMLDialogElement>('#roomList')?.close()
            }
          >
            Închide
          </button>
        </div>
        <div id="roomLinks" />
      </dialog>
      <Survey />
      <EditorOverlay />
      <Editor />
    </>
  )
}
const root = createRoot(document.getElementById('studio-ui')!)
flushSync(() => root.render(<App />))
