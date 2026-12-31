import { restoreWorkspace } from '../state/session'
import { create } from 'zustand'
import { end, enterCloud, leaveCloud, receiveCloud, toast, useStore } from '../state/store'
import { type Variant } from '../state/layouts'
import { api, ApiError, client, message } from './api'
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
  constructor(
    readonly project: string,
    readonly user: string,
  ) {
    this.key = 'titan.pending.' + user + '.' + project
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
  async open(resuming: boolean) {
    end()
    this.status('loading')
    try {
      const cached = localStorage.getItem(this.key)
      const pending = cached ? JSON.parse(cached) : null
      // Verify access again before opening a pending draft. Keep its original
      // revision for reconciliation even if the server has advanced.
      const remote = await api.read(this.project)
      const base: Snapshot = pending?.base ?? remote
      this.pull = remote.revision !== base.revision
      if (this.closed) return
      const v = deserialize(this.project, pending?.working ?? base.data)
      this.base = base
      enterCloud(v)
      if (resuming) restoreWorkspace()
      try {
        sessionStorage.setItem(resume, JSON.stringify({ id: this.project, user: this.user }))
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
          if (Number(e.new.revision) > this.base.revision) this.refresh()
        })
        .subscribe(state => {
          if (this.closed) return
          update({ live: state === 'SUBSCRIBED' })
          if (state === 'SUBSCRIBED') this.refresh()
        })
      this.poll = setInterval(() => {
        if (document.visibilityState === 'visible' && !paused() && !this.busy && !this.blocked) this.refresh()
      }, 60000)
      await this.flush()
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
        this.base = { revision: info.revision, data: next }
      }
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
          toast('Acces retras. Am închis proiectul.')
          disconnect()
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

let editor: Editor | undefined
export async function connect(project: string, user: string, resuming = false) {
  if (editor) return
  editor = new Editor(project, user)
  await editor.open(resuming)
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

export function startCloud() {
  if (!client) return
  let initialized = false
  client.auth.onAuthStateChange((_event, session) => {
    const user = session?.user.id
    if (editor && editor.user !== user) disconnect()
    if (initialized) return
    initialized = true
    if (!user || location.hash.startsWith('#plan=') || get().incoming) return
    try {
      const last = JSON.parse(sessionStorage.getItem(resume) ?? 'null')
      if (last?.user === user && typeof last.id === 'string')
        setTimeout(() => void connect(last.id, user, true).catch(e => toast(message(e))), 0)
    } catch {
      /* no saved session */
    }
  })
}
