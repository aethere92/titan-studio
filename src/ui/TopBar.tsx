import { DropdownMenu as M, ToggleGroup } from 'radix-ui'
import { Box, Check, ChevronDown, Columns2, Copy, Download, FilePlus2, Footprints, Pencil, Redo2, Share2, SquareDashed, Trash2, Undo2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { makeLink, pack, unpack, protectedLinks } from '../state/share'
import { blankDesign, createVariant, deleteVariant, design, openVariant, receive, redo, renameVariant, toast, undo, useStore, type View } from '../state/store'
import { Btn, cx, Dialog, IconBtn } from './kit'
import s from './TopBar.module.css'
import menu from './menu.module.css'

const views: { id: View; label: string; icon: typeof Box }[] = [
  { id: 'plan', label: 'Plan', icon: SquareDashed }, { id: 'split', label: 'Split', icon: Columns2 }, { id: '3d', label: '3D', icon: Box }, { id: 'walk', label: 'Tur', icon: Footprints },
]
export function TopBar() {
  const view = useStore((v) => v.view), canUndo = useStore((v) => v.past.length > 0), canRedo = useStore((v) => v.future.length > 0), incoming = useStore((v) => v.incoming)
  const [link, setLink] = useState<string | null>(null)
  const share = async () => {
    const st = useStore.getState(), name = st.variants.find((v) => v.id === st.activeId)!.name
    try {
      const url = await makeLink(name, design()); setLink(url)
    } catch { toast('Nu am putut crea linkul. Descarcă varianta ca fișier din meniul de variante.') }
  }
  return (
    <header className={s.bar}>
      <VariantMenu />
      <ToggleGroup.Root type="single" className={s.views} value={view} onValueChange={(v) => v && useStore.setState({ view: v as View, measuring: false })} aria-label="Vedere">
        {/* Pointer clicks return arrows to the workspace. Keyboard users can still navigate the group. */}
        {views.map(({ id, label, icon: Icon }) => (
          <ToggleGroup.Item key={id} value={id} onClick={(e) => { if (e.detail) e.currentTarget.blur() }}><Icon />{label}</ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className={s.actions}>
        <IconBtn label="Anulează (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 /></IconBtn>
        <IconBtn label="Refă (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 /></IconBtn>
        <Btn tone="primary" onClick={share} disabled={!!incoming} aria-label="Trimite varianta"><Share2 /><span className={s.wideOnly}>Trimite</span></Btn>
      </div>
      <Dialog open={!!link} onClose={() => setLink(null)} title="Trimite varianta">{link && <ShareBody url={link} />}</Dialog>
    </header>
  )
}

function ShareBody({ url }: { url: string }) {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname)
  const input = useRef<HTMLInputElement>(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast('Link copiat') } catch { input.current?.select(); toast('Apasă Ctrl+C ca să copiezi linkul') }
  }
  return (
    <>
      <p>Linkul conține o copie a variantei de acum: obiecte, finisaje și cote. Cine îl deschide o poate vedea, salva și modifica la el. Modificările tale de după nu ajung în link.</p>
      {protectedLinks && <p>Trimite parola studioului separat. Este necesară pentru deschiderea variantei.</p>}
      {local && <p className={s.warn}>Aplicația rulează doar pe calculatorul tău, deci linkul se deschide numai aici. După ce o publici, linkurile merg pe orice dispozitiv.</p>}
      <input ref={input} className={s.link} readOnly value={url} aria-label="Linkul variantei" onFocus={(e) => e.target.select()} />
      <div className={s.row}>
        {'share' in navigator && <Btn tone="soft" onClick={() => navigator.share({ title: 'Titan Studio', url }).catch(() => {})}><Share2 />Trimite prin…</Btn>}
        <Btn tone="primary" onClick={copy}><Copy />Copiază linkul</Btn>
      </div>
    </>
  )
}

function VariantMenu() {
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
    try { if (f.size > 1e6) throw 0; receive(unpack(JSON.parse(await f.text()))) } catch { toast('Fișierul nu este o variantă Titan Studio.') }
  }
  return (
    <>
      <M.Root modal={false}>
        <M.Trigger asChild><Btn className={s.variant}><span>{incoming ? incoming.name : active.name}</span><ChevronDown /></Btn></M.Trigger>
        <M.Portal>
          <M.Content className={menu.menu} align="start" sideOffset={6} collisionPadding={8}>
            <M.Label className={menu.label}>Variante</M.Label>
            <M.RadioGroup value={incoming ? '' : activeId} onValueChange={openVariant}>
              {variants.map((v) => <M.RadioItem key={v.id} value={v.id} className={menu.item}><span className={menu.check}><M.ItemIndicator><Check /></M.ItemIndicator></span><span className={menu.text}>{v.name}</span><small>{v.design.items.length} obiecte</small></M.RadioItem>)}
            </M.RadioGroup>
            <M.Separator className={menu.sep} />
            <M.Item className={menu.item} onSelect={() => setAsk('new')}><FilePlus2 />Variantă goală</M.Item>
            <M.Item className={menu.item} onSelect={() => setAsk('copy')}><Copy />Fă o copie</M.Item>
            <M.Item className={menu.item} onSelect={() => setAsk('rename')} disabled={!!incoming}><Pencil />Redenumește</M.Item>
            <M.Item className={menu.item} onSelect={save} disabled={!!incoming}><Download />Descarcă fișier</M.Item>
            <M.Item className={menu.item} onSelect={() => file.current?.click()}><Upload />Deschide fișier</M.Item>
            <M.Separator className={menu.sep} />
            <M.Item className={cx(menu.item, menu.danger)} disabled={variants.length < 2 || !!incoming} onSelect={() => setAsk('delete')}><Trash2 />Șterge varianta</M.Item>
          </M.Content>
        </M.Portal>
      </M.Root>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
      <Dialog open={ask === 'delete'} onClose={() => setAsk(null)} title={`Ștergi „${active.name}”?`}>
        <p>Varianta dispare definitiv de pe acest dispozitiv.</p>
        <div className={s.row}><Btn tone="soft" onClick={() => setAsk(null)}>Păstrează</Btn><Btn tone="danger" onClick={() => { deleteVariant(activeId); setAsk(null) }}><Trash2 />Șterge</Btn></div>
      </Dialog>
      <Dialog open={!!ask && ask !== 'delete'} onClose={() => setAsk(null)} title={ask === 'rename' ? 'Redenumește varianta' : ask === 'copy' ? 'Copie nouă' : 'Variantă goală'}>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name'))
          if (ask === 'rename') renameVariant(activeId, name); else createVariant(name, ask === 'copy' ? design() : blankDesign())
          setAsk(null)
        }}>
          <input name="name" className={s.link} maxLength={60} required autoFocus aria-label="Nume" autoComplete="off" onFocus={(e) => e.target.select()} defaultValue={ask === 'rename' ? active.name : ask === 'copy' ? `${incoming?.name ?? active.name} · copie` : `Varianta ${variants.length + 1}`} />
          <div className={s.row}><Btn tone="primary" type="submit">{ask === 'rename' ? 'Salvează' : 'Creează'}</Btn></div>
        </form>
      </Dialog>
    </>
  )
}

export function IncomingBar() {
  const incoming = useStore((v) => v.incoming)!
  return (
    <div className={s.incoming} role="region" aria-label="Variantă primită">
      <p>Vezi varianta primită <b>„{incoming.name}”</b>. Salveaz-o ca să o poți modifica.</p>
      <div className={s.row}><Btn onClick={() => receive(null)}>Închide</Btn><Btn tone="primary" onClick={() => { createVariant(incoming.name, incoming.design); toast('Salvată la variantele tale') }}>Salvează la mine</Btn></div>
    </div>
  )
}
