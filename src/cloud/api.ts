import { createClient } from '@supabase/supabase-js'
import type { Records, Snapshot } from './document'

const fragment = new URLSearchParams(location.hash.slice(1))
// An expired link must never reset an unrelated session already open on this device.
export function matchesRecovery(accessToken?: string) {
  const valid = !!accessToken && fragment.get('type') === 'recovery' && fragment.get('access_token') === accessToken
  fragment.delete('access_token')
  fragment.delete('refresh_token')
  return valid
}
export const recovery = fragment.get('type') === 'recovery' || fragment.has('error_code')
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const configured = !!url && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && !!key?.startsWith('sb_publishable_')
export const client = configured
  ? createClient(url, key, { auth: { detectSessionInUrl: recovery, storageKey: 'titan.auth.' + new URL(url).hostname } })
  : null
export interface Project {
  id: string
  name: string
  revision: number
  owner_id: string
  deleted_at?: string | null
  updated_at: string
}
export interface Member {
  id: string
  email: string
}
export interface Event {
  revision: number
  saved_at: string
  author: string
  edits: number
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

export async function rpc<T>(name: string, params: Records): Promise<T> {
  const { data, error } = await client!.rpc('titan_' + name, params)
  if (error) throw new ApiError(error.code, error.message)
  return data as T
}

export const api = {
  async list() {
    const { data, error } = await client!.from('titan_projects').select('*').order('updated_at', { ascending: false })
    if (error) throw error
    return data as Project[]
  },
  read: (pid: string, revision?: number) => rpc<Snapshot>('read', { pid, at_revision: revision }),
  save: async (pid: string | null, expected: number, patch: Records) => {
    const result = await rpc<Project | Project[]>('save', { pid, expected, patch })
    return Array.isArray(result) ? result[0] : result
  },
  trash: (p: Project, action: 'trash' | 'restore' | 'purge') =>
    rpc<void>('trash', { pid: p.id, expected: p.revision, action, trashed_at: p.deleted_at ?? null }),
  history: (pid: string) => rpc<Event[]>('history', { pid }),
  members: (pid: string, add_email?: string, remove_user?: string) => rpc<Member[]>('members', { pid, add_email, remove_user }),
}

export function message(e: unknown) {
  const msg = e && typeof e === 'object' && 'message' in e ? String(e.message) : ''
  if (msg.includes('stale_revision')) return 'Proiectul s-a schimbat. Actualizează lista și încearcă din nou.'
  if (msg.includes('unknown_revision')) return 'Versiunea nu mai este disponibilă. Redeschide istoricul.'
  if (msg.includes('unknown_account')) return 'Contul trebuie să existe și să aibă e-mailul confirmat.'
  if (msg.includes('Invalid login') || msg.includes('Email not confirmed')) return 'Verifică adresa, parola și confirmarea contului.'
  if (msg.includes('too_large') || msg.includes('invalid_patch')) return 'Configurația este prea mare pentru sincronizare.'
  if (e instanceof ApiError && e.code === '42501') return 'Nu mai ai acces la acest proiect.'
  if (msg.startsWith('Publică mai întâi')) return msg
  if (msg.includes('Configurația din cloud')) return msg
  return 'Conexiunea cu proiectul a eșuat. Verifică internetul și încearcă din nou.'
}
