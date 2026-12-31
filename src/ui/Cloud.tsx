import {
  Cloud,
  CloudCheck,
  CloudOff,
  LoaderCircle,
  Lock,
  UserPlus,
  History,
  ChevronRight,
  LogOut,
  UsersRound,
  UserMinus,
  ArrowLeft,
  Download,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, client, configured, message, type Project, type Member, type Event } from '../cloud/api'
import { connect, disconnect, keepMine, retrySync, useSync } from '../cloud/sync'
import { deserialize, serialize } from '../cloud/document'
import { end, toast, useApartment, useStore } from '../state/store'
import { Btn, Dialog, IconBtn } from './kit'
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
  const [user, setUser] = useState<{ email: string; id: string }>()
  const [list, setList] = useState<Project[]>([])
  const [busy, setBusy] = useState(configured),
    [error, setError] = useState('')
  const [page, go] = useState<'home' | 'password' | 'history' | 'members'>('home')
  const [members, setMembers] = useState<Member[]>([])
  const [history, setHistory] = useState<Event[]>([])
  const [name, setName] = useState(v.name)
  const owner = list.find(p => p.id === v.id)?.owner_id === user?.id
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
  async function load() {
    const { data } = await client!.auth.getSession()
    const u = data.session?.user
    setUser(u ? { email: u.email ?? '', id: u.id } : undefined)
    setList(u ? await api.list() : [])
  }
  useEffect(() => {
    if (configured) void run(load)
  }, [])
  const stable = phase === 'saved'
  const ready = !!user && !busy
  const back = () => {
    go('home')
    setError('')
  }
  const title = { home: 'Proiecte în cloud', history: 'Istoric comun', password: 'Schimbă parola', members: 'Cine poate edita' }[page]
  return (
    <Dialog open title={title} onClose={close}>
      <div className={s.body}>
        {!configured ? (
          <p>Conexiunea la Supabase nu este configurată în această versiune. Amenajările locale rămân disponibile.</p>
        ) : !user ? (
          <form
            onSubmit={e => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void run(async () => {
                const { error } = await client!.auth.signInWithPassword({
                  email: String(f.get('email')).trim(),
                  password: String(f.get('pass')),
                })
                if (error) throw error
                await load()
              })
            }}
          >
            <p>Intră cu propriul cont Titan Studio. Alegi tu ce configurații copiezi în cloud.</p>
            <label>
              E-mail
              <input type="email" autoComplete="username" required name="email" />
            </label>
            <label>
              Parola contului
              <input type="password" autoComplete="current-password" required name="pass" />
            </label>
            <Btn type="submit" tone="primary" disabled={busy}>
              <Lock />
              Conectează-te
            </Btn>
          </form>
        ) : (
          <>
            {page !== 'home' && (
              <Btn onClick={back}>
                <ArrowLeft />
                Înapoi la proiecte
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
                <p>Parola contului {user.email} este separată de parola paginii.</p>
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
                <p>Deschide o versiune ca proiect local separat. Proiectul comun rămâne intact.</p>
                {history.map(h => (
                  <button
                    className={s.row}
                    key={h.revision}
                    disabled={busy || !stable}
                    onClick={() =>
                      void run(async () => {
                        const version = await api.read(v.id, h.revision)
                        const snapshot = deserialize(v.id, version.data)
                        disconnect({ ...snapshot, name: snapshot.name + ' · v' + h.revision })
                        close()
                      })
                    }
                  >
                    <History />
                    <span>
                      Versiunea {h.revision}
                      <small>
                        {time(h.saved_at)} · {h.author === user.id ? 'Tu' : 'Colaborator'}
                      </small>
                    </span>
                    <Download />
                  </button>
                ))}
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
                      <Download />
                      Deschide o copie locală
                    </Btn>
                    <Btn
                      disabled={busy || phase === 'saving'}
                      onClick={() => {
                        disconnect()
                        close()
                      }}
                    >
                      <ArrowLeft />
                      Înapoi la proiectele locale
                    </Btn>
                  </>
                ) : (
                  <>
                    <h3>Proiectele tale</h3>
                    {!list.length && !busy && <p>Niciun proiect încă. Creează o copie în cloud sau cere acces proprietarului.</p>}
                    {list.map(p => (
                      <button
                        className={s.row}
                        disabled={!ready}
                        key={p.id}
                        onClick={() =>
                          void run(async () => {
                            await connect(p.id, user.id)
                            close()
                          })
                        }
                      >
                        <Cloud />
                        <span>
                          {p.name}
                          <small>
                            {p.owner_id === user.id ? 'Proprietar' : 'Editor'} · {time(p.updated_at)}
                          </small>
                        </span>
                        <ChevronRight />
                      </button>
                    ))}
                    <form
                      className={s.create}
                      onSubmit={e => {
                        e.preventDefault()
                        void run(async () => {
                          end()
                          const data = serialize({ ...v, name: name.trim() })
                          deserialize('copy', data)
                          const created = await api.save(null, 0, data)
                          setList(old => [created, ...old])
                          await connect(created.id, user.id)
                          close()
                        })
                      }}
                    >
                      <label>
                        Copie privată în cloud
                        <input name="name" required maxLength={60} value={name} onChange={e => setName(e.target.value)} />
                      </label>
                      <p>Include amenajările și punctele de revenire din „{v.name}”. Originalul rămâne pe dispozitiv.</p>
                      <Btn tone="primary" type="submit" disabled={!ready || !name.trim()}>
                        <Cloud />
                        Copiază în cloud
                      </Btn>
                    </form>
                  </>
                )}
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
                        setList([])
                        setUser(undefined)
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
