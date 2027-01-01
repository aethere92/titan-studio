import {
  Cloud,
  CloudCheck,
  CloudOff,
  LoaderCircle,
  UserPlus,
  History,
  FolderOpen,
  LogOut,
  UsersRound,
  UserMinus,
  ArrowLeft,
  Copy,
  Eye,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, client, message, type Member, type Event } from '../cloud/api'
import { disconnect, keepMine, retrySync, useSync, useWorkspace, showDashboard } from '../cloud/sync'
import { deserialize } from '../cloud/document'
import { toast, useApartment, useStore } from '../state/store'
import { Btn, Dialog, IconBtn } from './kit'
import { ProjectPreview } from './ProjectPreview'
import s from './Cloud.module.css'
import top from './TopBar.module.css'

export function CloudTrigger({ onClick }: { onClick: () => void }) {
  const { phase, note } = useSync(),
    project = useApartment()
  const Icon =
    phase === 'offline' || phase === 'conflict' ? CloudOff : phase === 'saving' || phase === 'loading' ? LoaderCircle : CloudCheck
  return (
    <Btn onClick={onClick} className={top.variant} title={note ?? 'Proiect în cloud'}>
      <Icon color={note ? 'var(--danger)' : 'var(--accent)'} />
      <span>{phase === 'conflict' ? 'Conflict de editare' : phase === 'offline' ? 'Nesincronizat' : project.name}</span>
    </Btn>
  )
}

const time = (stamp: string) =>
  new Date(stamp).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export function CloudDialog({ close }: { close: () => void }) {
  const v = useApartment(),
    shared = useStore(s => s.cloud)
  const { phase, live, note, revision } = useSync()
  const user = useWorkspace(s => s.user)
  const [owner, setOwner] = useState(false)
  const [busy, setBusy] = useState(shared),
    [error, setError] = useState('')
  const [page, go] = useState<'home' | 'password' | 'history' | 'members'>('home')
  const [members, setMembers] = useState<Member[]>([])
  const [history, setHistory] = useState<Event[]>([])
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<{ revision: number; variant: ReturnType<typeof deserialize> }>()
  function move(delta: number) {
    setSelected(undefined)
    setOffset(index => index + delta)
  }
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (user && shared) void run(async () => setOwner((await api.list()).find(p => p.id === v.id)?.owner_id === user.id))
    else setBusy(false)
  }, [user, shared, v.id])
  const stable = phase === 'saved'
  const ready = !!user && !busy
  const back = () => {
    go('home')
    setError('')
  }
  const title = {
    home: shared ? 'Proiect în cloud' : user ? 'Contul meu' : 'Proiecte în cloud',
    history: 'Istoric comun',
    password: 'Schimbă parola',
    members: 'Cine poate edita',
  }[page]
  return (
    <Dialog open title={title} onClose={close}>
      <div className={s.body}>
        {user && (
          <>
            {page !== 'home' && (
              <Btn disabled={busy} onClick={() => (page === 'history' && selected ? setSelected(undefined) : back())}>
                <ArrowLeft />
                {page === 'history' && selected ? 'Toate versiunile' : 'Înapoi'}
              </Btn>
            )}
            {page === 'password' ? (
              <form
                onSubmit={e => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  if (f.get('a') !== f.get('b')) return setError('Parolele nu coincid.')
                  void run(async () => {
                    const { error } = await client!.auth.updateUser({ password: String(f.get('a')) })
                    if (error) throw error
                    back()
                    toast('Parola contului a fost schimbată.')
                  })
                }}
              >
                <p>Parola contului {user.email} trebuie să aibă cel puțin 12 caractere.</p>
                <label>
                  Parolă nouă
                  <input type="password" name="a" minLength={12} required autoComplete="new-password" />
                </label>
                <label>
                  Repetă parola
                  <input type="password" name="b" minLength={12} required autoComplete="new-password" />
                </label>
                <Btn tone="primary" type="submit" disabled={busy}>
                  Salvează parola
                </Btn>
              </form>
            ) : page === 'members' ? (
              <>
                {members.map(m => (
                  <div className={s.row} key={m.id}>
                    <span>
                      {m.email}
                      <small>{m.id === user.id ? 'Proprietar' : 'Editor'}</small>
                    </span>
                    {m.id !== user.id && (
                      <IconBtn
                        label={'Retrage accesul pentru ' + m.email}
                        disabled={busy}
                        onClick={() => void run(async () => setMembers(await api.members(v.id, undefined, m.id)))}
                      >
                        <UserMinus />
                      </IconBtn>
                    )}
                  </div>
                ))}
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    const form = e.currentTarget,
                      email = String(new FormData(form).get('email')).trim()
                    void run(async () => {
                      setMembers(await api.members(v.id, email))
                      form.reset()
                    })
                  }}
                >
                  <label>
                    Adaugă un editor
                    <input name="email" type="email" required placeholder="Adresa contului Titan Studio" />
                  </label>
                  <p>Acces imediat la întregul proiect și istoricul lui. Contul trebuie să existe deja. Nu se trimite e-mail.</p>
                  <Btn tone="primary" type="submit" disabled={busy}>
                    <UserPlus />
                    Acordă acces
                  </Btn>
                </form>
              </>
            ) : page === 'history' ? (
              <>
                {!selected && (
                  <>
                    <p>
                      Păstrăm până la 100 de salvări ale întregului proiect. Apasă „Vezi” pentru a verifica planul fără să ieși din proiect.
                    </p>
                    <div className={s.versions}>
                      {history.slice(offset, offset + 4).map(h => (
                        <button
                          key={h.revision}
                          className={s.row}
                          disabled={busy || !stable}
                          title={'Previzualizează versiunea ' + h.revision}
                          onClick={() =>
                            void run(async () => {
                              const snapshot = await api.read(v.id, h.revision)
                              setSelected({ revision: h.revision, variant: deserialize(v.id, snapshot.data) })
                            })
                          }
                        >
                          <span>
                            v{h.revision} {revision === h.revision && '· Curentă'}
                            <small>
                              {time(h.saved_at)} · {h.author === user.id ? 'Tu' : 'Colaborator'}
                            </small>
                          </span>
                          <Eye /> Vezi
                        </button>
                      ))}
                    </div>
                    {!history.length && <p>Nu există versiuni disponibile.</p>}
                    {history.length > 4 && (
                      <div className={s.pages}>
                        <Btn disabled={busy || !offset} onClick={() => move(-4)}>
                          Mai noi
                        </Btn>
                        <small>
                          {offset + 1}–{Math.min(offset + 4, history.length)} din {history.length}
                        </small>
                        <Btn disabled={busy || offset + 4 >= history.length} onClick={() => move(4)}>
                          Mai vechi
                        </Btn>
                      </div>
                    )}
                  </>
                )}
                {selected && (
                  <section className={s.version} aria-live="polite">
                    <b>
                      {selected.variant.name} · v{selected.revision}
                    </b>
                    <ProjectPreview design={selected.variant.design} />
                    <p>
                      {selected.variant.design.items.length} obiecte în plan · {selected.variant.layouts.length} amenajări
                    </p>
                    <p>
                      Vei ieși din proiectul cloud și vei edita o copie în „Pe dispozitiv”. Versiunea curentă și istoricul rămân
                      intacte.
                    </p>
                    <Btn
                      tone="primary"
                      disabled={busy || !stable}
                      onClick={() => {
                        disconnect({ ...selected.variant, name: selected.variant.name.slice(0, 40) + ' · v' + selected.revision })
                        close()
                      }}
                    >
                      <Copy />
                      Deschide v{selected.revision} ca proiect local
                    </Btn>
                  </section>
                )}
              </>
            ) : (
              <>
                {shared ? (
                  <>
                    <div className={s.status}>
                      <Cloud />
                      <span>
                        {v.name}
                        <small>
                          {phase === 'saving'
                            ? 'Se sincronizează…'
                            : stable
                              ? 'Salvat · v' + revision + (live ? ' · Live' : ' · Sincronizare periodică')
                              : 'Modificări nesincronizate'}
                        </small>
                      </span>
                    </div>
                    {note && <p role="alert">{note}</p>}
                    {phase === 'conflict' && (
                      <Btn
                        tone="primary"
                        onClick={() => {
                          keepMine()
                          close()
                        }}
                      >
                        Păstrează editările într-o copie locală
                      </Btn>
                    )}
                    {phase === 'offline' && (
                      <Btn tone="primary" onClick={retrySync}>
                        Reîncearcă sincronizarea
                      </Btn>
                    )}
                    {owner && (
                      <Btn
                        disabled={!ready}
                        tone="soft"
                        onClick={() =>
                          void run(async () => {
                            setMembers(await api.members(v.id))
                            go('members')
                          })
                        }
                      >
                        <UsersRound />
                        Gestionează accesul
                      </Btn>
                    )}
                    <Btn
                      tone="soft"
                      disabled={!ready || !stable}
                      onClick={() =>
                        void run(async () => {
                          setHistory(await api.history(v.id))
                          setOffset(0)
                          setSelected(undefined)
                          go('history')
                        })
                      }
                    >
                      <History />
                      Istoric comun
                    </Btn>
                    <Btn
                      disabled={busy || phase === 'saving'}
                      onClick={() => {
                        disconnect(v)
                        close()
                      }}
                    >
                      <Copy />
                      Deschide o copie locală
                    </Btn>
                    <Btn disabled={phase === 'saving'} onClick={showDashboard}>
                      <FolderOpen />
                      Toate proiectele
                    </Btn>
                  </>
                ) : null}
                <div className={s.row}>
                  <span>
                    {user.email}
                    <small>
                      <button onClick={() => go('password')}>Schimbă parola</button>
                    </small>
                  </span>
                  <IconBtn
                    label="Deconectare"
                    disabled={busy || phase === 'saving'}
                    onClick={() =>
                      void run(async () => {
                        const { error } = await client!.auth.signOut({ scope: 'local' })
                        if (error) throw error
                        disconnect()
                        close()
                      })
                    }
                  >
                    <LogOut />
                  </IconBtn>
                </div>
              </>
            )}
          </>
        )}
        {busy && <p role="status">Se conectează…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
    </Dialog>
  )
}
