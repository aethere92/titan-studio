import { useStudio, commands } from './state'
import styles from './Navigation.module.css'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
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
  RotateCcw,
} from 'lucide-react'
import { LayoutPicker } from './LayoutPicker'
import { Editor, EditorOverlay } from './Editor'
function Header() {
  const { mode, room, field } = useStudio()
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
          <button id="addFurniture">
            <Sofa aria-hidden="true" />
            Mobilier
          </button>
          <button id="editHome">
            <PencilRuler />
            <span id="editAction">Editează</span>
          </button>
          <button
            id="projects"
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
          <button id="measure" title="Cote sufragerie">
            <Ruler /> Cote
          </button>
          <button
            id="lockStudio"
            title="Blochează aplicația"
            aria-label="Blochează"
          >
            <LockKeyhole aria-hidden="true" />
            <span className="mobileText">Blochează</span>
          </button>
          <button id="photo" title="Schița originală">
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
  const { room, saved, layout, overview, showcase, three } = useStudio()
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
          {!!saved.length && (
            <optgroup label="Configurațiile mele">
              {saved.map((o) => (
                <option key={o.id} value={'saved:' + o.id}>
                  {o.name}
                </option>
              ))}
            </optgroup>
          )}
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
      <div className={'bar ' + styles.layouts} id="livingStyle" hidden>
        <label>
          Amenajare <LayoutPicker id="livingLayout" />
        </label>
        <button id="overview">
          {overview ? 'Intră în tur' : 'Vezi de sus'}
        </button>
        <span id="audioWarning" className={styles.warning} hidden />
      </div>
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
      <EditorOverlay />
      <Editor />
    </>
  )
}
const root = createRoot(document.getElementById('studio-ui')!)
flushSync(() => root.render(<App />))
