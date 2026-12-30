import { DropdownMenu as M } from 'radix-ui'
import { BookmarkPlus, Copy, Ellipsis, History, Pencil, Plus, RotateCcw, Share2, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { addLayout, checkpoint, deleteLayout, editLayout, emptyRoom, restoreRevision, roomDesign } from '../state/layoutActions'
import type { Layout } from '../state/layouts'
import { makeLink } from '../state/share'
import { toast, useHouse, useStore } from '../state/store'
import { Btn, cx, Dialog } from './kit'
import { ShareBody } from './TopBar'
import { Preview } from './Preview'
import menu from './menu.module.css'
import s from './SetupsPanel.module.css'

export const stamp = (at: number) => new Date(at).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function NameDialog({ title, initial, save, close }: {
  title: string; initial: string; save: (name: string) => void; close: () => void
}) {
  const [name, setName] = useState(initial)
  return <Dialog open title={title} onClose={close}>
    <form className={s.form} onSubmit={e => { e.preventDefault(); if (name.trim()) { save(name.trim()); close() } }}>
      <input maxLength={60} required autoFocus aria-label="Nume" value={name} onFocus={e => e.target.select()} onChange={e => setName(e.target.value)} />
      <Btn tone="primary" type="submit" disabled={!name.trim()}>Salvează</Btn>
    </form>
  </Dialog>
}

export function NewLayout({ layout }: { layout: Layout }) {
  const activeId = useStore(v => v.activeId)
  const others = useStore(v => v.variants).filter(a => a.id !== activeId)
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('active')
  const [name, setName] = useState('')
  const copy = others.find(v => v.id === source)?.layouts.find(l => l.room === layout.room && l.active)
  return <>
    <Btn className={s.new} tone="primary" onClick={() => { setSource('active'); setName(''); setOpen(true) }}><Plus />Amenajare nouă</Btn>
    <Dialog open={open} onClose={() => setOpen(false)} title="Amenajare nouă">
      <form className={s.form} onSubmit={e => {
        e.preventDefault()
        if (!name.trim()) return
        addLayout(layout.room, name, source === 'empty' ? emptyRoom(layout.room) : copy?.data)
        setOpen(false)
      }}>
        <label>Nume<input required autoFocus maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Pornește de la
          <select value={source} onChange={e => setSource(e.target.value)}>
            <option value="active">Amenajarea activă · {layout.name}</option>
            <option value="empty">Cameră goală</option>
            {others.length > 0 && <optgroup label="Copiază camera din altă configurație">
              {others.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </optgroup>}
          </select>
        </label>
        <p className={s.info}>{source === 'empty' ? 'Păstrăm finisajele și piesele blocate.' : 'Vei putea edita copia independent de original.'}</p>
        <Btn type="submit" tone="primary" disabled={!name.trim()}>Creează amenajarea</Btn>
      </form>
    </Dialog>
  </>
}

export function LayoutMenu({ layout: l, only }: { layout: Layout; only: boolean }) {
  const [ask, setAsk] = useState<'rename' | 'copy' | 'save' | 'history' | 'delete' | null>(null)
  const [link, setLink] = useState('')
  const house = useHouse()
  const close = () => setAsk(null)
  const share = async () => {
    try { setLink(await makeLink(l.name, roomDesign(l), l.room)) }
    catch { toast('Nu am putut genera linkul.') }
  }
  return <>
    <M.Root modal={false}>
      <M.Trigger asChild><Btn icon aria-label={'Opțiuni pentru ' + l.name}><Ellipsis /></Btn></M.Trigger>
      <M.Portal>
        <M.Content className={menu.menu} align="end" collisionPadding={8}>
          <M.Item className={menu.item} onSelect={() => setAsk('rename')}><Pencil />Redenumește</M.Item>
          <M.Item className={menu.item} onSelect={() => setAsk('copy')}><Copy />Duplică</M.Item>
          <M.Item className={menu.item} onSelect={() => editLayout(l.id, a => ({ ...a, favorite: !a.favorite }))}><Star />{l.favorite ? 'Scoate din favorite' : 'Adaugă la favorite'}</M.Item>
          <M.Item className={menu.item} onSelect={share}><Share2 />Trimite camera</M.Item>
          <M.Separator className={menu.sep} />
          <M.Item className={menu.item} onSelect={() => setAsk('save')}><BookmarkPlus />Creează punct de revenire</M.Item>
          <M.Item className={menu.item} onSelect={() => setAsk('history')}><History />Istoric<small>{l.history.length}</small></M.Item>
          <M.Separator className={menu.sep} />
          <M.Item className={cx(menu.item, menu.danger)} disabled={only} onSelect={() => setAsk('delete')}><Trash2 />Șterge amenajarea</M.Item>
        </M.Content>
      </M.Portal>
    </M.Root>
    {ask === 'rename' && <NameDialog title="Redenumește amenajarea" initial={l.name} close={close} save={name => editLayout(l.id, a => ({ ...a, name }))} />}
    {ask === 'copy' && <NameDialog title="Duplică amenajarea" initial={l.name.slice(0, 52) + ' · copie'} close={close} save={name => addLayout(l.room, name, l.data)} />}
    {ask === 'save' && <NameDialog title="Punct de revenire" initial={l.name + ' · ' + stamp(Date.now())} close={close} save={name => checkpoint(l.id, name)} />}
    <Dialog open={!!link} title="Trimite amenajarea camerei" onClose={() => setLink('')}>
      {link && <ShareBody url={link} room />}
    </Dialog>
    <Dialog open={ask === 'delete'} title={'Ștergi „' + l.name + '”?'} onClose={close}>
      <p>Se șterge și istoricul acestei amenajări. Celelalte amenajări rămân intacte.</p>
      <Btn tone="danger" onClick={() => { deleteLayout(l.id); close() }}>Șterge definitiv</Btn>
    </Dialog>
    <Dialog open={ask === 'history'} title={'Istoric · ' + l.name} onClose={close}>
      <p className={s.info}>Păstrăm ultimele 12 salvări automate și toate punctele de revenire. La restaurare, versiunea actuală intră în istoric.</p>
      {ask === 'history' && [null, ...l.history].map((r, i) => <div key={i} className={s.revision}>
        <Preview house={house} room={l.room} data={r?.data ?? l.data} />
        <span><b>{r ? r.name ?? 'Salvare automată' : 'Versiunea actuală'}</b><small>{stamp(r?.at ?? l.updated)}</small></span>
        {r && <Btn tone="soft" onClick={() => { restoreRevision(l.id, r); close() }}><RotateCcw />Restaurează</Btn>}
      </div>)}
    </Dialog>
  </>
}
