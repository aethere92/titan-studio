import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  CloudUpload,
  Folder,
  HardDrive,
  Layers3,
  LayoutTemplate,
  Plus,
  RefreshCw,
  UsersRound,
} from 'lucide-react'
import { api, message, type Project } from '../cloud/api'
import { backup, draft } from '../cloud/backup'
import { deserialize } from '../cloud/document'
import { connect, createProject, isNetworkError, showEditor, useWorkspace } from '../cloud/sync'
import { emptyDesign } from '../state/design'
import { apartment, type Variant } from '../state/layouts'
import { exampleDesign, sketchDesign } from '../state/seed'
import { createVariant, openVariant, useStore } from '../state/store'
import { CloudDialog } from './Cloud'
import { Btn, cx, Dialog, IconBtn } from './kit'
import { ProjectPreview } from './ProjectPreview'
import s from './Projects.module.css'

const tabs = [
  { id: 'mine', label: 'Proiectele mele', icon: Folder },
  { id: 'shared', label: 'Partajate cu mine', icon: UsersRound },
  { id: 'templates', label: 'Șabloane', icon: LayoutTemplate },
  { id: 'local', label: 'Pe dispozitiv', icon: HardDrive },
] as const
type Tab = (typeof tabs)[number]['id']
const dateFormat = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const templates = () => [
  apartment('empty', 'Apartament gol', emptyDesign()),
  apartment('sketch', 'Ca pe schiță', sketchDesign()),
  apartment('japandi', 'Exemplu mobilat', exampleDesign()),
]
interface Listing {
  projects: Project[]
  cached: Map<string, Variant>
  pending: Set<string>
  offline: boolean
}
async function listing(user: string): Promise<Listing> {
  const saved = await backup.list(user).catch(() => [])
  let projects: Project[],
    offline = false
  try {
    projects = await api.list()
  } catch (e) {
    if (!isNetworkError(e)) throw e
    projects = saved.map(b => b.project)
    offline = true
  }
  const cached = new Map<string, Variant>()
  for (const b of saved) {
    const project = projects.find(p => p.id === b.project.id)
    if (!project) {
      void backup.remove(user, b.project.id).catch(() => {})
      continue
    }
    if (project.revision === b.snapshot.revision)
      try {
        cached.set(project.id, deserialize(project.id, b.snapshot.data))
      } catch {
        /* fetch fresh */
      }
  }
  const pending = new Set<string>()
  for (const project of projects) {
    try {
      const queued = draft(user, project.id)
      if (!queued) continue
      pending.add(project.id)
      cached.set(project.id, deserialize(project.id, queued.working))
    } catch {
      /* a bad draft should not break the project list */
    }
  }
  return { projects, cached, pending, offline }
}

export function Projects() {
  const user = useWorkspace(s => s.user)!
  const local = useStore(s => s.variants)
  const presets = useMemo(templates, [])
  const [tab, setTab] = useState<Tab>('mine')
  const [account, setAccount] = useState(false)
  const [source, setSource] = useState<Variant>()
  const [data, setData] = useState<Listing>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const refresh = () => setReload(n => n + 1)
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    void listing(user.id)
      .then(result => {
        if (active) setData(result)
      })
      .catch(e => {
        if (active) setError(message(e))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [user.id, reload])
  const mine = data?.projects.filter(p => p.owner_id === user.id) ?? []
  const shared = data?.projects.filter(p => p.owner_id !== user.id) ?? []
  const counts = { mine: mine.length, shared: shared.length, templates: presets.length, local: local.length }
  const projects = tab === 'mine' ? mine : shared
  async function open(project: Project) {
    setBusy(true)
    setError('')
    try {
      await connect(project, user.id)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const templateCards = (rows: Variant[]) =>
    rows.map(v => (
      <button key={v.id} className={s.card} onClick={() => setSource(v)}>
        <ProjectPreview design={v.design} />
        <span className={s.caption}>
          <span>
            <strong>{v.name}</strong>
            <small>
              {v.id === 'empty'
                ? 'Doar pereții și ferestrele'
                : v.id === 'sketch'
                  ? 'Dotările din planul original'
                  : 'Amenajare Japandi completă'}
            </small>
          </span>
          <Plus />
        </span>
      </button>
    ))
  return (
    <main className={s.dashboard}>
      <header className={s.header}>
        <div className={s.wrap}>
          <div className={s.brand}>
            <span>
              <Layers3 />
            </span>
            Titan Studio
          </div>
          <button className={s.account} onClick={() => setAccount(true)} aria-label="Contul meu">
            <b>{user.email.charAt(0).toUpperCase()}</b>
            <span>{user.email}</span>
            <ChevronDown />
          </button>
        </div>
      </header>
      <section className={cx(s.wrap, s.content)}>
        <div className={s.heading}>
          <h1>Proiecte</h1>
          <div>
            <IconBtn label="Actualizează proiectele" disabled={busy || loading} onClick={refresh}>
              <RefreshCw />
            </IconBtn>
            <Btn tone="primary" disabled={busy} onClick={() => setSource(presets[0])}>
              <Plus />
              Proiect nou
            </Btn>
          </div>
        </div>
        <nav aria-label="Colecții" className={s.tabs}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} disabled={busy} aria-pressed={tab === id} onClick={() => setTab(id)}>
              <Icon />
              {label}
              <small>{counts[id]}</small>
            </button>
          ))}
        </nav>
        {error && (
          <p role="alert" className={s.alert}>
            {error}
          </p>
        )}
        {data?.offline && (
          <p className={s.notice}>
            <CloudOff />
            Ești offline. Poți continua în proiectele deschise anterior pe acest dispozitiv.
          </p>
        )}
        {tab === 'local' ? (
          <>
            <p className={s.note}>
              Aceste configurații sunt salvate doar în acest browser. Copiază un proiect în cloud ca să îl poți deschide și pe alt
              dispozitiv.
            </p>
            <div className={s.grid}>
              {local.map(v => (
                <article key={v.id} className={s.card}>
                  <button
                    className={s.open}
                    onClick={() => {
                      openVariant(v.id)
                      showEditor()
                    }}
                  >
                    <ProjectPreview design={v.design} />
                    <span className={s.caption}>
                      <span>
                        <strong>{v.name}</strong>
                        <small>{v.design.items.length} obiecte · Local</small>
                      </span>
                      <ArrowUpRight />
                    </span>
                  </button>
                  <Btn tone="soft" disabled={data?.offline} onClick={() => setSource(v)}>
                    <CloudUpload />
                    Copiază în cloud
                  </Btn>
                </article>
              ))}
            </div>
          </>
        ) : tab === 'templates' ? (
          <>
            <p className={s.note}>Alege un punct de pornire. Fiecare șablon creează un proiect separat.</p>
            <div className={s.grid}>{templateCards(presets)}</div>
          </>
        ) : (
          <>
            {loading && !data ? (
              <p role="status">Se încarcă proiectele…</p>
            ) : projects.length ? (
              <div className={s.grid}>
                {projects.map(p => (
                  <button key={p.id} className={s.card} disabled={busy} onClick={() => void open(p)}>
                    <ProjectPreview design={data?.cached.get(p.id)?.design} project={p} />
                    <span className={s.caption}>
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {data?.pending.has(p.id)
                            ? 'Editări nesincronizate'
                            : dateFormat.format(new Date(p.updated_at)) + ' · v' + p.revision}
                        </small>
                      </span>
                      {tab === 'mine' ? <Cloud /> : <UsersRound />}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              !error && (
                <div className={s.empty}>
                  {tab === 'mine' ? (
                    <>
                      <h2>{data?.offline ? 'Niciun proiect disponibil offline' : 'De unde vrei să începi?'}</h2>
                      <p>
                        Poți folosi un șablon sau o <button onClick={() => setTab('local')}>configurație de pe dispozitiv</button>.
                      </p>
                      <div className={s.grid}>{templateCards(presets)}</div>
                    </>
                  ) : (
                    <>
                      <UsersRound />
                      <h2>Niciun proiect partajat</h2>
                      <p>Proiectele apar aici când proprietarul îți acordă acces folosind adresa ta de e-mail.</p>
                    </>
                  )}
                </div>
              )
            )}
            {busy && <p role="status">Se deschide proiectul…</p>}
          </>
        )}
      </section>
      {account && <CloudDialog close={() => setAccount(false)} />}
      {source && (
        <NewProject
          source={source}
          options={presets.includes(source) ? presets : []}
          offline={!!data?.offline}
          close={() => setSource(undefined)}
        />
      )}
    </main>
  )
}

function NewProject({ source, options, offline, close }: { source: Variant; options: Variant[]; offline: boolean; close: () => void }) {
  const [chosen, select] = useState(source)
  const [name, setName] = useState(options.length ? '' : source.name)
  const [local, setLocal] = useState(offline && options.length > 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const importing = !options.length
  const localOnly = !importing && (local || offline)
  async function save() {
    if (busy || !name.trim()) return
    if (localOnly) {
      createVariant(name.trim(), chosen.design)
      showEditor()
      return
    }
    setBusy(true)
    setError('')
    try {
      await createProject(chosen, name)
    } catch (e) {
      setError(message(e))
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      onClose={() => {
        if (!busy) close()
      }}
      title={importing ? 'Copiază în cloud' : 'Proiect nou'}
    >
      <form
        className={s.create}
        onSubmit={e => {
          e.preventDefault()
          void save()
        }}
      >
        <label>
          Nume proiect
          <input
            autoFocus
            required
            maxLength={60}
            value={name}
            name="name"
            disabled={busy}
            placeholder="Apartamentul nostru"
            onChange={e => setName(e.target.value)}
          />
        </label>
        {importing ? (
          <p>Se copiază toate amenajările și punctele de revenire din „{source.name}”. Originalul rămâne pe dispozitiv.</p>
        ) : (
          <>
            <div className={s.choices}>
              {options.map(v => (
                <button type="button" key={v.id} aria-pressed={chosen === v} onClick={() => select(v)} disabled={busy}>
                  <ProjectPreview design={v.design} />
                  <span>{v.name}</span>
                  {chosen === v && <Check />}
                </button>
              ))}
            </div>
            <label className={s.check}>
              <input type="checkbox" checked={localOnly} disabled={busy || offline} onChange={e => setLocal(e.target.checked)} />
              Salvează doar pe acest dispozitiv
            </label>
          </>
        )}
        <p>
          {localOnly
            ? 'Proiectul va rămâne în acest browser. Îl poți copia în cloud ulterior.'
            : 'Proiect privat în cloud. Doar tu ai acces până când îl partajezi.'}
        </p>
        {error && (
          <p role="alert" className={s.alert}>
            {error}
          </p>
        )}
        <Btn tone="primary" type="submit" disabled={!name.trim() || busy || (importing && offline)}>
          {localOnly ? <HardDrive /> : <Cloud />}
          {busy ? 'Se salvează…' : localOnly ? 'Creează local' : importing ? 'Copiază în cloud' : 'Creează proiectul'}
        </Btn>
      </form>
    </Dialog>
  )
}
