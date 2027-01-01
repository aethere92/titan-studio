import { privateModel } from './library'
import { restoreWorkspace } from '../state/session'
import { create } from 'zustand'
import { end, enterCloud, leaveCloud, receiveCloud, toast, useStore } from '../state/store'
import { type Variant } from '../state/layouts'
import { backup, draft, draftKey } from './backup'
import { api, ApiError, client, message, matchesRecovery, recovery, type Project } from './api'
import { deserialize, diff, merge, serialize, type Snapshot } from './document'

type Phase = 'local' | 'loading' | 'saving' | 'saved' | 'offline' | 'conflict'
interface Status {
  phase: Phase
  project?: string
  revision: number
  note?: string
  live: boolean
}
export const useSync = create<Status>(() => ({ phase: 'local', revision: 0, live: false }))
const update = useSync.setState
const { getState: get } = useStore
const resume = 'titan.cloud.current'
interface Workspace {
  screen: 'loading' | 'dashboard' | 'editor' | 'login' | 'recovery' | 'expired'
  user?: { id: string; email: string }
}
export const useWorkspace = create<Workspace>(() => ({ screen: client ? 'loading' : 'editor' }))
const localResume = 'titan.local.current'
export function showDashboard() {
  disconnect()
  try {
    sessionStorage.removeItem(localResume)
  } catch {
    /* optional */
  }
  useWorkspace.setState({ screen: 'dashboard' })
}
export function showEditor() {
  const user = useWorkspace.getState().user
  if (user && !get().cloud)
    try {
      sessionStorage.setItem(localResume, user.id)
    } catch {
      /* optional */
    }
  useWorkspace.setState({ screen: 'editor' })
}

const current = () => get().variants[0]
const paused = () => get().dragging || get().preview || get().incoming
const changed = (a: Snapshot['data'], b: Snapshot['data']) => Object.keys(diff(a, b)).length > 0

// One serial queue for local gestures, remote notifications and reconnects.
// Keep a copy of the exact common ancestor for safe three-way merges.
class Editor {
  base!: Snapshot
  busy = false
  closed = false
  pull = true
  blocked = false
  timer?: ReturnType<typeof setTimeout>
  poll?: ReturnType<typeof setInterval>
  stop?: () => void
  channel?: ReturnType<NonNullable<typeof client>['channel']>
  key: string
  savedBackup = 0
  get project() {
    return this.header.id
  }
  storeBackup() {
    if (!this.base || this.base.revision <= this.savedBackup) return
    this.savedBackup = this.base.revision
    this.header = { ...this.header, name: String(this.base.data.name), revision: this.base.revision }
    void backup.save({ user: this.user, project: this.header, snapshot: this.base }).catch(() => {
      this.savedBackup = 0
      if (!this.closed) toast('Nu s-a putut păstra copia de siguranță pe dispozitiv.')
    })
  }
  constructor(
    public header: Project,
    readonly user: string,
  ) {
    this.key = draftKey(user, this.project)
  }
  status(phase: Phase, note?: string) {
    if (this.closed) return
    update({ phase, project: this.project, revision: this.base?.revision ?? 0, note })
    if (get().cloud) useStore.setState({ saving: phase === 'saved' ? 'saved' : phase === 'saving' ? 'pending' : 'error' })
  }
  cache() {
    if (!this.base || !get().cloud || this.closed) return
    const working = serialize(current())
    try {
      if (changed(this.base.data, working) || this.busy) localStorage.setItem(this.key, JSON.stringify({ base: this.base, working }))
      else localStorage.removeItem(this.key)
    } catch {
      toast('Spațiu local insuficient. Păstrează fila deschisă până se sincronizează.')
    }
  }
  async open(resuming: boolean, initial?: Snapshot) {
    end()
    this.status('loading')
    try {
      const pending = draft(this.user, this.project)
      let remote: Snapshot
      let offline = false
      try {
        remote = initial ?? (await api.read(this.project))
      } catch (error) {
        if (error instanceof ApiError && error.code === '42501') {
          void backup.remove(this.user, this.project).catch(() => {})
          throw error
        }
        if (!isNetworkError(error)) throw error
        const local = await backup.read(this.user, this.project).catch(() => undefined)
        const fallback = local?.snapshot ?? pending?.base
        if (!fallback) throw error
        remote = fallback
        offline = true
      }
      const base: Snapshot = pending?.base ?? remote
      this.pull = offline || remote.revision !== base.revision
      if (this.closed) return
      const v = deserialize(this.project, pending?.working ?? base.data)
      this.base = base
      enterCloud(v)
      this.storeBackup()
      if (resuming) restoreWorkspace()
      try {
        sessionStorage.setItem(resume, JSON.stringify({ id: this.project, user: this.user, header: this.header }))
      } catch {
        /* optional */
      }
      this.stop = useStore.subscribe((s, p) => {
        if (this.closed || !s.cloud || paused() || (s.variants === p.variants && !p.preview && !p.incoming && !p.dragging)) return
        this.cache()
        if (!this.blocked) {
          this.status('saving')
          this.schedule(500)
        }
      })
      window.addEventListener('online', this.refresh)
      window.addEventListener('pagehide', this.onHide)
      window.addEventListener('focus', this.refresh)
      this.channel = client!
        .channel('titan:' + this.project)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'titan_projects', filter: 'id=eq.' + this.project }, e => {
          if (e.new.deleted_at || Number(e.new.revision) > this.base.revision) this.refresh()
        })
        .subscribe(state => {
          if (this.closed) return
          update({ live: state === 'SUBSCRIBED' })
          if (state === 'SUBSCRIBED') this.refresh()
        })
      this.poll = setInterval(() => {
        if (document.visibilityState === 'visible' && !paused() && !this.busy && !this.blocked) this.refresh()
      }, 60000)
      if (offline) this.status('offline', 'Copie de siguranță locală. La reconectare, editările se vor sincroniza automat.')
      else await this.flush()
    } catch (error) {
      if (this.closed) return
      disconnect()
      throw error
    }
  }
  onHide = () => {
    end()
    this.cache()
  }
  refresh = () => {
    this.pull = true
    this.schedule(0)
  }
  schedule(ms: number) {
    if (this.closed || this.blocked) return
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.flush(), ms)
  }
  async flush() {
    if (this.closed || this.blocked || this.busy || paused()) return
    this.busy = true
    let retry = false
    try {
      if (this.pull) {
        this.pull = false
        const remote = await api.read(this.project)
        if (this.closed) return
        if (paused()) {
          this.pull = true
          return
        }
        if (remote.revision > this.base.revision) {
          const local = serialize(current())
          const combined = merge(this.base.data, local, remote.data)
          if (combined.conflicts.length) {
            this.blocked = true
            this.status('conflict', 'Ați schimbat aceeași piesă sau amenajare. Modificările tale sunt păstrate pe acest dispozitiv.')
            toast('Conflict de editare. Deschide meniul proiectului.')
            return
          }
          if (changed(local, combined.data)) {
            const v = deserialize(this.project, combined.data, current())
            this.base = remote
            receiveCloud(v)
          } else this.base = remote
        }
      }
      const next = serialize(current()),
        patch = diff(this.base.data, next)
      if (Object.keys(patch).length) {
        deserialize(this.project, next)
        this.status('saving')
        const info = await api.save(this.project, this.base.revision, patch)
        if (this.closed) return
        this.header = info
        this.base = { revision: info.revision, data: next }
      }
      this.storeBackup()
      if (!paused() && !changed(this.base.data, serialize(current()))) this.status('saved')
      else retry = true
    } catch (e) {
      if (this.closed) return
      this.pull = true
      if (e instanceof ApiError && e.message === 'stale_revision') retry = true
      else {
        this.status('offline', message(e))
        if (e instanceof ApiError && e.code === '42501') {
          this.blocked = true
          void backup.remove(this.user, this.project).catch(() => {})
          toast('Proiectul a fost mutat în coș sau accesul a fost retras.')
          showDashboard()
        }
      }
    } finally {
      this.busy = false
      if (!this.closed && !paused()) this.cache()
      if (retry || (this.pull && useSync.getState().phase !== 'offline')) this.schedule(100)
    }
  }
  close() {
    end()
    this.cache()
    this.closed = true
    this.stop?.()
    clearInterval(this.poll)
    clearTimeout(this.timer)
    window.removeEventListener('online', this.refresh)
    window.removeEventListener('pagehide', this.onHide)
    window.removeEventListener('focus', this.refresh)
    if (this.channel) void client!.removeChannel(this.channel)
  }
}

export function isNetworkError(e: unknown) {
  if (e instanceof ApiError) return !e.code && /fetch|network|load failed|aborted/i.test(e.message)
  if (e && typeof e === 'object' && 'code' in e)
    return e.code === '' && 'message' in e && /fetch|network|load failed|aborted/i.test(String(e.message))
  return e instanceof TypeError
}

let editor: Editor | undefined
export async function connect(project: Project, user: string, resuming = false, initial?: Snapshot) {
  if (editor || useWorkspace.getState().user?.id !== user) return
  const next = (editor = new Editor(project, user))
  await next.open(resuming, initial)
  if (editor === next) showEditor()
}
export function disconnect(copy?: Variant, discard = false) {
  if (!editor) return
  editor.close()
  const key = editor.key
  editor = undefined
  try {
    sessionStorage.removeItem(resume)
  } catch {
    /* optional */
  }
  leaveCloud(copy)
  if (discard && get().saving === 'saved') localStorage.removeItem(key)
  update({ phase: 'local', project: undefined, revision: 0, note: undefined, live: false })
}
export function keepMine() {
  if (editor?.blocked) disconnect(current(), true)
}
export function retrySync() {
  editor?.refresh()
}

// Creating is one explicit operation. A successful write is opened from its
// acknowledged data, without another fetch that could fail after creation.
export async function createProject(source: Variant, name: string) {
  const user = useWorkspace.getState().user
  if (!user || editor) throw new Error('No active account')
  if(source.layouts.some(l=>[l.data,...l.history.filter(r=>r.name).map(r=>r.data)].some(d=>d.items.some(i=>privateModel(i.product)))))
    throw new Error('Publică mai întâi obiectele GLB locale din proiect.')
  const data = serialize({ ...source, name: name.trim().slice(0, 60) })
  deserialize('copy', data)
  const project = await api.save(null, 0, data)
  await connect(project, user.id, false, { data, revision: project.revision })
}

async function resumeWorkspace(user: string) {
  try {
    const last = JSON.parse(sessionStorage.getItem(resume) ?? 'null')
    if (last?.user === user && typeof last.id === 'string') {
      const project = last.header ?? (await api.list()).find(p => p.id === last.id)
      if (project) await connect(project, user, true)
    } else if (sessionStorage.getItem(localResume) === user) {
      showEditor()
    }
  } catch (e) {
    toast(message(e))
  }
  if (useWorkspace.getState().screen === 'loading') showDashboard()
}

export function startCloud() {
  if (!client) return
  let initialized = false
  let resetting = recovery
  client.auth.onAuthStateChange((_event, session) => {
    const u = session?.user
    if (resetting) {
      if (_event === 'SIGNED_OUT') resetting = false
      else if (_event === 'PASSWORD_RECOVERY' || _event === 'INITIAL_SESSION') {
        history.replaceState(null, '', location.pathname)
        useWorkspace.setState({ screen: matchesRecovery(session?.access_token) ? 'recovery' : 'expired', user: u ? { id: u.id, email: u.email ?? '' } : undefined })
        initialized = true
        resetting = false
        return
      } else return
    }
    const previous = useWorkspace.getState().user?.id
    if (initialized && previous === u?.id) return
    const first = !initialized
    initialized = true
    if (editor && editor.user !== u?.id) disconnect()
    useWorkspace.setState({ user: u ? { id: u.id, email: u.email ?? '' } : undefined })
    if (!u || location.hash.startsWith('#plan=') || get().incoming) {
      if (!u)
        try {
          sessionStorage.removeItem(localResume)
        } catch {
          /* optional */
        }
      useWorkspace.setState({ screen: u ? 'editor' : 'login' })
    } else if (first) {
      setTimeout(() => {
        if (useWorkspace.getState().user?.id === u.id) void resumeWorkspace(u.id)
      }, 0)
    } else showDashboard()
  })
}
