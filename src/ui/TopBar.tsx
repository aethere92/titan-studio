import { CloudTrigger, CloudDialog } from './Cloud'
import { showDashboard, useWorkspace, createProject, useSync } from '../cloud/sync'
import { apartment } from '../state/layouts'
import { configured, message } from '../cloud/api'
import { DropdownMenu as M, ToggleGroup } from 'radix-ui'
import { FolderOpen, Cloud, Box, Check, ChevronDown, Columns2, Copy, Download, FilePlus2, Footprints, Maximize, Pencil, Redo2, Share2, SquareDashed, Trash2, Undo2, Upload } from 'lucide-react'
import { useRef, useState, type RefObject } from 'react'
import { goRoom } from '../state/teleport'
import { addLayout } from '../state/layoutActions'
import { makeLink, pack, unpack } from '../state/share'
import { blankDesign, createVariant, deleteVariant, design, openVariant, receive, redo, renameVariant, toast, undo, useStore, type View } from '../state/store'
import { Btn, cx, Dialog, IconBtn } from './kit'
import { enterTourFullscreen } from './tourFullscreen'
import s from './TopBar.module.css'
import menu from './menu.module.css'

const views: { id: View; label: string; icon: typeof Box }[] = [
  { id: 'plan', label: 'Plan', icon: SquareDashed }, { id: 'split', label: 'Split', icon: Columns2 }, { id: '3d', label: '3D', icon: Box }, { id: 'walk', label: 'Tur', icon: Footprints },
]
export function TopBar({ tourButton }: { tourButton?: RefObject<HTMLButtonElement | null> }) {
  const view = useStore((v) => v.view), canUndo = useStore((v) => v.past.length > 0), canRedo = useStore((v) => v.future.length > 0), incoming = useStore((v) => v.incoming)
  const preview = useStore(v => !!v.preview)
  const [cloudOpen, setCloudOpen] = useState(false), shared = useStore(s => s.cloud)
  const user = useWorkspace(s => s.user), saving = useSync(s => s.phase === 'saving')
  const [link, setLink] = useState<string | null>(null)
  const share = async () => {
    const st = useStore.getState(), name = st.variants.find((v) => v.id === st.activeId)!.name
    try {
      const url = await makeLink(name, design()); setLink(url)
    } catch { toast('Nu am putut crea linkul. Descarcă configurația ca fișier din meniul de configurații.') }
  }
  return (
    <header className={s.bar}>
      <div className={s.project}>
        {user && <IconBtn label="Toate proiectele" disabled={saving || preview || !!incoming} onClick={showDashboard}><FolderOpen /></IconBtn>}
        {shared ? <CloudTrigger onClick={() => setCloudOpen(true)} /> : <VariantMenu disabled={preview} openCloud={() => useWorkspace.setState({ screen: 'login' })} />}
      </div>
      {cloudOpen && <CloudDialog close={()=>setCloudOpen(false)}/>}
      <ToggleGroup.Root type="single" className={s.views} value={view} onValueChange={(v) => v && useStore.setState({ view: v as View, measuring: false, marquee: false })} aria-label="Vedere">
        {/* Pointer clicks return arrows to the workspace. Keyboard users can still navigate the group. */}
        {views.map(({ id, label, icon: Icon }) => (
          <ToggleGroup.Item key={id} value={id} title={id === 'plan' ? 'Două degete pentru deplasare, ciupire pentru zoom' : id === '3d' ? 'Două degete pentru rotire, Alt + două degete pentru deplasare, ciupire pentru zoom' : undefined} onClick={(e) => { if (e.detail) e.currentTarget.blur() }}><Icon />{label}</ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className={s.actions}>
        <IconBtn label="Anulează (Ctrl+Z)" disabled={!canUndo || preview} onClick={undo}><Undo2 /></IconBtn>
        <IconBtn label="Refă (Ctrl+Y)" disabled={!canRedo || preview} onClick={redo}><Redo2 /></IconBtn>
        {tourButton && <IconBtn ref={tourButton} label="Tur pe ecran complet" tone="soft" onClick={enterTourFullscreen}><Maximize /></IconBtn>}
        <Btn tone="primary" onClick={share} disabled={!!incoming || preview} aria-label="Trimite configurația"><Share2 /><span className={s.wideOnly}>Trimite</span></Btn>
      </div>
      <Dialog open={!!link} onClose={() => setLink(null)} title="Trimite configurația">{link && <ShareBody url={link} />}</Dialog>
    </header>
  )
}

export function ShareBody({ url, room = false }: { url: string; room?: boolean }) {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname)
  const input = useRef<HTMLInputElement>(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast('Link copiat') } catch { input.current?.select(); toast('Apasă Ctrl+C ca să copiezi linkul') }
  }
  return (
    <>
      <p>Linkul conține {room ? 'doar obiectele și finisajele camerei, cu planul apartamentului' : 'o copie a configurației actuale, cu obiecte, finisaje și cote'}. Destinatarul poate salva și edita o copie. Modificările tale de după nu ajung în link.</p>
      <p className={s.warn}>Oricine are linkul poate citi copia. Pentru colaborare privată folosește „Gestionează accesul” în proiectul din cloud.</p>
      {local && <p className={s.warn}>Aplicația rulează doar pe calculatorul tău, deci linkul se deschide numai aici. După ce o publici, linkurile merg pe orice dispozitiv.</p>}
      <input ref={input} className={s.link} readOnly value={url} aria-label={room ? 'Linkul amenajării' : 'Linkul configurației'} onFocus={(e) => e.target.select()} />
      <div className={s.row}>
        {'share' in navigator && <Btn tone="soft" onClick={() => navigator.share({ title: 'Titan Studio', url }).catch(() => {})}><Share2 />Trimite prin…</Btn>}
        <Btn tone="primary" onClick={copy}><Copy />Copiază linkul</Btn>
      </div>
    </>
  )
}

function VariantMenu({ disabled, openCloud }: { disabled: boolean; openCloud:()=>void }) {
  const user = useWorkspace(s => s.user)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const variants = useStore((v) => v.variants), activeId = useStore((v) => v.activeId), incoming = useStore((v) => v.incoming)
  const active = variants.find((v) => v.id === activeId)!
  const [ask, setAsk] = useState<'new' | 'copy' | 'rename' | 'delete' | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pack(active.name, active.design), null, 1)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: active.name.replace(/[^\p{L}\p{N} _-]/gu, '') + '.titan.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  const load = async (f?: File) => {
    if (!f) return
    try { if (f.size > 1e6) throw 0; receive(unpack(JSON.parse(await f.text()))) } catch { toast('Fișierul nu este o configurație Titan Studio.') }
  }
  return (
    <>
      <M.Root modal={false}>
        <M.Trigger asChild><Btn className={s.variant} disabled={disabled}><span>{incoming ? incoming.name : active.name}</span><ChevronDown /></Btn></M.Trigger>
        <M.Portal>
          <M.Content className={menu.menu} align="start" sideOffset={6} collisionPadding={8}>
            {configured && !user && <M.Item className={menu.item} onSelect={openCloud} disabled={!!incoming}><Cloud />Proiecte în cloud</M.Item>}
            {user && <M.Item className={menu.item} onSelect={showDashboard} disabled={!!incoming}><FolderOpen />Toate proiectele</M.Item>}
            <M.Label className={menu.label}>{user?'Pe dispozitiv':'Configurații de apartament'}</M.Label>
            <M.RadioGroup value={incoming ? '' : activeId} onValueChange={openVariant}>
              {variants.map((v) => <M.RadioItem key={v.id} value={v.id} className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span><span className={menu.text}>{v.name}</span><small>{v.design.items.length} obiecte</small></M.RadioItem>)}
            </M.RadioGroup>
            <M.Separator className={menu.sep} />
            <M.Item className={menu.item} onSelect={() => setAsk('new')}><FilePlus2 />Configurație goală</M.Item>
            <M.Item className={menu.item} onSelect={() => setAsk('copy')}><Copy />Copiază apartamentul actual</M.Item>
            <M.Item className={menu.item} onSelect={() => setAsk('rename')} disabled={!!incoming}><Pencil />Redenumește</M.Item>
            <M.Item className={menu.item} onSelect={save} disabled={!!incoming}><Download />Descarcă fișier</M.Item>
            <M.Item className={menu.item} onSelect={() => file.current?.click()}><Upload />Deschide fișier</M.Item>
            <M.Separator className={menu.sep} />
            <M.Item className={cx(menu.item, menu.danger)} disabled={variants.length < 2 || !!incoming} onSelect={() => setAsk('delete')}><Trash2 />Șterge configurația</M.Item>
          </M.Content>
        </M.Portal>
      </M.Root>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
      <Dialog open={ask === 'delete'} onClose={() => setAsk(null)} title={`Ștergi „${active.name}”?`}>
        <p>Se șterg și amenajările și istoricul camerelor din această configurație.</p>
        <div className={s.row}><Btn tone="soft" onClick={() => setAsk(null)}>Păstrează</Btn><Btn tone="danger" onClick={() => { deleteVariant(activeId); setAsk(null) }}><Trash2 />Șterge</Btn></div>
      </Dialog>
      <Dialog open={!!ask && ask !== 'delete'} onClose={() => {if (!busy) { setAsk(null); setError('') }}} title={ask === 'rename' ? 'Redenumește configurația' : ask === 'copy' ? 'Copie nouă' : 'Configurație goală'}>
        <form className={s.form} onSubmit={async (e) => {
          e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name'))
          if (busy || !name.trim()) return
          if (ask === 'rename') renameVariant(activeId, name)
          else if (user) {
            setBusy(true); setError('')
            try {
              const source = ask === 'copy' && !incoming ? active : apartment('new', name, ask === 'copy' ? design() : blankDesign())
              await createProject(source, name)
            } catch (error) { setError(message(error)); return }
            finally { setBusy(false) }
          } else createVariant(name, ask === 'copy' ? design() : blankDesign())
          setAsk(null)
        }}>
          <input name="name" className={s.link} maxLength={60} required autoFocus aria-label="Nume" autoComplete="off" onFocus={(e) => e.target.select()} defaultValue={ask === 'rename' ? active.name : ask === 'copy' ? `${incoming?.name ?? active.name} · copie` : `Configurația ${variants.length + 1}`} />
          {error && <p role="alert" className={s.warn}>{error}</p>}
          {user && ask !== 'rename' && <p>Proiect privat în cloud</p>}
          <div className={s.row}><Btn tone="primary" type="submit" disabled={busy}>{ask === 'rename' ? 'Salvează' : 'Creează'}</Btn></div>
        </form>
      </Dialog>
    </>
  )
}

export function IncomingBar() {
  const incoming = useStore((v) => v.incoming)!
  const user = useWorkspace(s => s.user)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (incoming.room) {
      addLayout(incoming.room, incoming.name)
      const { view, splitWalk } = useStore.getState()
      goRoom(incoming.room, view === 'walk' || (view === 'split' && splitWalk))
    } else if (user) {
      setBusy(true)
      try { await createProject(apartment('new', incoming.name, incoming.design), incoming.name) }
      catch (error) { toast(message(error)) }
      finally { setBusy(false) }
      return
    } else createVariant(incoming.name, incoming.design)
    if (useStore.getState().saving === 'saved') toast('Copie salvată pe acest dispozitiv')
  }
  return (
    <div className={s.incoming} role="region" aria-label="Copie primită">
      <p>Vezi {incoming.room ? 'amenajarea' : 'configurația'} primită <b>„{incoming.name}”</b>. Salveaz-o ca să o poți modifica.</p>
      <div className={s.row}><Btn disabled={busy} onClick={() => receive(null)}>Închide</Btn><Btn tone="primary" disabled={busy} onClick={save}>{user&&!incoming.room?'Salvează în cloud':'Salvează la mine'}</Btn></div>
    </div>
  )
}
