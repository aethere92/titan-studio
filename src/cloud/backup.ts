import type { Project } from './api'
import type { Snapshot, Records } from './document'

// Committed snapshots live separately from synchronous, unsent drafts.
// Never use a cached project to override a server refusal.
export interface Backup {
  user: string
  project: Project
  snapshot: Snapshot
}
export const draftKey = (user: string, id: string) => 'titan.pending.' + user + '.' + id
export function draft(user: string, id: string): { base: Snapshot; working: Records } | null {
  return JSON.parse(localStorage.getItem(draftKey(user, id)) ?? 'null')
}
let database: Promise<IDBDatabase> | undefined
function db() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('titan.backups', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('projects', { keyPath: ['user', 'project.id'] })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}
async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>) {
  const conn = await db()
  return new Promise<T>((resolve, reject) => {
    const tx = conn.transaction('projects', mode)
    const request = fn(tx.objectStore('projects'))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}
export const backup = {
  async list(user: string): Promise<Backup[]> {
    const range = IDBKeyRange.bound([user, ''], [user, '\uffff'])
    return run('readonly', s => s.getAll(range))
  },
  async read(user: string, id: string): Promise<Backup | undefined> {
    return run('readonly', s => s.get([user, id]))
  },
  async save(data: Backup) {
    // Concurrent tabs may finish saving different revisions out of order.
    return run('readwrite', s => {
      const req = s.get([data.user, data.project.id])
      req.onsuccess = () => {
        if (!req.result || req.result.snapshot.revision < data.snapshot.revision) s.put(data)
      }
      return req
    })
  },
  remove: (user: string, id: string) => run('readwrite', s => s.delete([user, id])),
}
