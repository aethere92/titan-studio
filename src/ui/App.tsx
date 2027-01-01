import { refreshLibrary } from '../cloud/library'
import { Login } from './Login'
import { Projects } from './Projects'
import { disconnect, useWorkspace,showEditor } from '../cloud/sync'
import { ChecksPanel } from './ChecksPanel'
import { useWalker } from '../state/walker'
import { Tooltip } from 'radix-ui'
import { ArmchairIcon, ScanSearch, LayoutTemplate, Minimize, PaintRoller, Ruler } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { PlanView } from '../plan/PlanView'
import { arrowDelta, editingControl } from '../state/keyboard'
import { decode, linkCode } from '../state/share'
import { copySelection, pasteSelection, groupSelection, duplicateItem, translate, receive, redo, removeSelection, rotateItem, nudge, select, toast, undo, useSelected, useStore, type Panel } from '../state/store'
import { cameras } from '../state/session'
import { ensureStanding, setFly } from '../state/teleport'
import { ObjectsPanel } from './ItemList'
import { CatalogPanel } from './CatalogPanel'
import { DimsPanel } from './DimsPanel'
import { FinishesPanel } from './FinishesPanel'
import { Inspector } from './Inspector'
import { Joystick } from './Joystick'
import { leavePreview } from '../state/layoutActions'
import { PreviewBar, SetupsPanel } from './SetupsPanel'
import { StageTools } from './StageTools'
import { TourHelp } from './TourHelp'
import { IncomingBar, TopBar } from './TopBar'
import { Btn, cx, Dialog } from './kit'
import { leaveTourFullscreen, useTourFullscreen } from './tourFullscreen'
import { isPhone, useStage } from './responsive'
import s from './App.module.css'

const load3D = () => import('../scene/SceneView')
const SceneView = lazy(load3D)

const tabs: { id: Exclude<Panel, null>; label: string; icon: typeof Ruler }[] = [
  { id: 'setups', label: 'Amenajări', icon: LayoutTemplate }, { id: 'catalog', label: 'Obiecte', icon: ArmchairIcon }, { id: 'finishes', label: 'Finisaje', icon: PaintRoller }, { id: 'dims', label: 'Dimensiuni', icon: Ruler }, { id: 'checks', label: 'Verifică', icon: ScanSearch },
]

export function App() {
  const screen=useWorkspace(s=>s.screen)
  const user=useWorkspace(s=>s.user)
  useEffect(()=>{
    const refresh=()=>void refreshLibrary(user?.id)
    refresh()
    window.addEventListener('focus',refresh)
    window.addEventListener('online',refresh)
    const timer=user && setInterval(()=>{if(!document.hidden)refresh()},60000)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh)}
  },[user?.id])
  useEffect(()=>{
    const open=()=>{if(linkCode(location.hash) && useWorkspace.getState().screen==='dashboard')showEditor()}
    addEventListener('hashchange',open)
    return ()=>removeEventListener('hashchange',open)
  },[])
  if (screen === 'login' || screen === 'recovery' || screen === 'expired') return <Login reset={screen !== 'login'} />
  if(screen==='loading')return <p role="status" className={s.loading}>Se deschide Titan Studio…</p>
  if(screen==='dashboard'&&user)return <Tooltip.Provider delayDuration={350}><Projects key={user.id}/></Tooltip.Provider>
  return <Editor/>
}

function Editor() {
  const view = useStore((v) => v.view), panel = useStore((v) => v.panel), splitWalk = useStore((v) => v.splitWalk), room = useStore((v) => v.room)
  const pickingList = useStore(v=>v.pickingList && v.panel==='catalog' && v.list)
  const selected = useSelected(), incoming = useStore((v) => v.incoming)
  const preview = useStore(v => !!v.preview), replacing = useStore(v => v.replacing)
  const [legacy,setLegacy] = useState('')
  const [seen3d, setSeen] = useState(false)
  const stage = useStage(), with3d = stage.scene, walking = view === 'walk' || (view === 'split' && splitWalk)
  const canExpand = walking && with3d
  const { full, enterButton, exitButton } = useTourFullscreen(canExpand)
  useEffect(() => { if (with3d) setSeen(true) }, [with3d])
  // Opened straight on the plan, the 3D engine arrives while the browser is idle.
  useEffect(() => { const t = setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => void load3D()) : void load3D()), 600); return () => clearTimeout(t) }, [])
  useEffect(() => {
    if (walking && !cameras.resumeWalk && !useWalker.getState().seated) ensureStanding(room)
    if (!walking) { setFly(false); useWalker.setState({ seated: false }) }
    cameras.resumeWalk = false
  }, [walking]) // eslint-disable-line
  useEffect(() => {
    const open = () => {
      const code = linkCode(location.hash); if (!code) return
      if(code.startsWith('v2.')){
        setLegacy(code)
        history.replaceState(null,'',location.pathname+location.search)
        return
      }
      decode(code).then(incoming => { disconnect(); receive(incoming) }, () => toast('Linkul este incomplet sau deteriorat. Cere-l din nou.')).finally(() => history.replaceState(null, '', location.pathname + location.search))
    }
    open(); addEventListener('hashchange', open); return () => removeEventListener('hashchange', open)
  }, [])
  useShortcuts()

  return (
    <Tooltip.Provider delayDuration={350}>
      <div className={s.app} data-tour-full={full || undefined} data-panel={panel ?? undefined} data-selected={selected ? '' : undefined}>
        <TopBar tourButton={canExpand ? enterButton : undefined} />
        {legacy && <LegacyLink code={legacy} close={()=>setLegacy('')}/>}
        {incoming && <IncomingBar />}
        {preview && <PreviewBar />}
        <nav className={s.rail} aria-label="Instrumente">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" disabled={preview && id !== 'setups'} aria-pressed={panel === id} onClick={() => openPanel(panel === id ? null : id)}><Icon /><span>{label}</span></button>
          ))}
        </nav>
        {replacing && selected && <aside data-drawer data-replace className={s.panel} aria-label="Înlocuiește obiectul">
          <CatalogPanel target={selected} />
        </aside>}
        {!replacing && panel && !(selected && isPhone() && !pickingList) && (
          <aside data-drawer className={s.panel} aria-label={tabs.find((t) => t.id === panel)!.label}>
            {panel === 'setups' ? <SetupsPanel /> : panel === 'catalog' ? <ObjectsPanel /> : panel === 'finishes' ? <FinishesPanel /> : panel === 'checks' ? <ChecksPanel /> : <DimsPanel />}
          </aside>
        )}
        <main data-stage={stage.split ? 'split' : undefined} className={cx(s.stage, stage.split && s.split)} onContextMenu={(e) => e.preventDefault()}>
          {stage.plan && <section className={s.pane} aria-label="Plan 2D"><PlanView /></section>}
          {(with3d || seen3d) && (
            <section className={s.pane} hidden={!with3d} aria-label={walking ? 'Tur virtual' : 'Vedere 3D'}>
              <Suspense fallback={<p className={s.loading}>Se pregătește vederea 3D…</p>}><SceneView active={with3d} /></Suspense>
              {walking && <><Joystick />{!full && <TourHelp />}</>}
            </section>
          )}
          {full ? (
            <Btn ref={exitButton} className={s.leave} icon aria-label="Ieși din ecran complet" title="Ieși din ecran complet (Esc)" onClick={leaveTourFullscreen}>
              <Minimize />
            </Btn>
          ) : <StageTools />}
          <Toast />
        </main>
        {selected && !replacing && !(pickingList && isPhone()) && <Inspector item={selected} />}
      </div>
    </Tooltip.Provider>
  )
}

/** Dimensions are explained on the plan, so that panel brings the plan along. */
function openPanel(panel: Panel) {
  const { view } = useStore.getState()
  useStore.setState({ panel, pickingList:false, marquee: false, ...(panel === 'dims' ? { room: null, view: view === '3d' || view === 'walk' ? 'plan' as const : view } : {}) })
  if (panel) { select(null); useStore.setState({ help: false }) }
}

function Toast() {
  const t = useStore((v) => v.toast)
  useEffect(() => { if (!t) return; const id = setTimeout(() => useStore.setState({ toast: null }), 3800); return () => clearTimeout(id) }, [t])
  return <div className={s.toastHost} role="status">{t && <p key={t.key} className={s.toast}>{t.text}</p>}</div>
}

function useShortcuts() {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (editingControl(e)) return
      const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase()
      if (useStore.getState().tourFull) {
        if (key === 'escape') { e.preventDefault(); leaveTourFullscreen() }
        return
      }
      if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
      if (mod && key === 'y') { e.preventDefault(); redo(); return }
      const { selection, view, replacing } = useStore.getState(), id = selection[0]
      if (key === 'escape') {
        if (useStore.getState().preview) return leavePreview()
        if (replacing) return useStore.setState({ replacing: false })
        useStore.setState({ measuring: false, marquee: false }); select(null); return
      }
      if (!replacing && mod && key === 'v' && useStore.getState().copied) { e.preventDefault(); pasteSelection(); return }
      if (!id || replacing) return
      if (mod && key === 'c' && !window.getSelection()?.toString()) { e.preventDefault(); copySelection(); return }
      if (mod && key === 'g') { e.preventDefault(); groupSelection(!e.shiftKey); return }
      if (!mod && (key === 'delete' || key === 'backspace')) { e.preventDefault(); removeSelection(); return }
      if (selection.length > 1 && !key.startsWith('arrow')) return
      if (mod && key === 'd') { e.preventDefault(); duplicateItem(id); return }
      if (mod) return
      if (key === 'r') rotateItem(id, e.shiftKey ? -15 : 15)
      else if (key.startsWith('arrow')) {
        e.preventDefault()
        const delta = arrowDelta(e, view)
        nudge(() => translate(selection, delta.x, delta.y))
      }
    }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  }, [])
}

function LegacyLink({code,close}:{code:string;close:()=>void}) {
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  return <Dialog open title="Link protejat anterior" onClose={()=>{if(!busy)close()}}>
    <p>Acest link folosește vechea parolă comună a paginii. Parola rămâne în browser.</p>
    <form className={s.legacy} onSubmit={async e=>{
      e.preventDefault()
      const password=String(new FormData(e.currentTarget).get('legacy'))
      setBusy(true)
      try {
        const incoming=await decode(code,password)
        disconnect()
        receive(incoming)
        close()
      } catch {setError(true);setBusy(false)}
    }}>
      <input type="password" name="legacy" aria-label="Vechea parolă comună" autoComplete="off" required/>
      {error&&<p role="alert">Verifică parola sau cere un link nou.</p>}
      <Btn type="submit" tone="primary" disabled={busy}>Deschide copia</Btn>
    </form>
  </Dialog>
}
