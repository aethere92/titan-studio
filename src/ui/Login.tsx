import { useState } from 'react'
import { Layers3, ArrowRight, HardDrive, ArrowLeft } from 'lucide-react'
import { client, message } from '../cloud/api'
import { useWorkspace, showDashboard, showEditor } from '../cloud/sync'
import { Btn } from './kit'
import { ProjectPreview } from './ProjectPreview'
import { exampleDesign } from '../state/seed'
import s from './Login.module.css'

export function Login({ reset }: { reset: boolean }) {
  const user = useWorkspace(s => s.user)
  const [forgot, setForgot] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [design] = useState(exampleDesign)
  const expired = reset && (useWorkspace.getState().screen === 'expired' || !user)
  async function submit(form: HTMLFormElement) {
    if (busy) return
    const f = new FormData(form)
    const email = String(f.get('email')).trim(),
      password = String(f.get('pass'))
    setBusy(true)
    setError('')
    try {
      if (reset) {
        if (password !== f.get('confirm')) return setError('Parolele nu coincid.')
        const { error } = await client!.auth.updateUser({ password })
        if (error) return setError('Alege o parolă nouă de minimum 12 caractere sau solicită un link nou.')
        showDashboard()
      } else if (forgot) {
        const { error } = await client!.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })
        if (error) return setError('Nu s-a putut trimite mesajul. Cere administratorului să îți reseteze parola.')
        setSent(true)
      } else {
        const { error } = await client!.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className={s.page}>
      <section className={s.panel}>
        <aside>
          <ProjectPreview design={design} />
        </aside>
        <div className={s.body}>
          <div className={s.brand}>
            <Layers3 />
            Titan Studio
          </div>
          <h1>{expired ? 'Link expirat sau invalid' : reset ? 'Parolă nouă' : forgot ? 'Recuperează parola' : 'Bine ai revenit'}</h1>
          <p>
            {expired
              ? 'Solicită un nou link de recuperare.'
              : reset
                ? user?.email
                : forgot
                  ? sent
                    ? 'Dacă adresa este eligibilă, vei primi un link de recuperare. Dacă nu ajunge, contactează administratorul.'
                    : 'Introdu adresa contului tău pentru a primi un link prin e-mail.'
                  : 'Conectează-te pentru a deschide proiectele tale și cele partajate.'}
          </p>
          {!expired && !sent && (
            <form
              onSubmit={e => {
                e.preventDefault()
                void submit(e.currentTarget)
              }}
            >
              {!reset && (
                <label>
                  E-mail
                  <input name="email" type="email" autoComplete="username" required />
                </label>
              )}
              {!forgot && (
                <label>
                  {reset ? 'Parolă nouă · minimum 12 caractere' : 'Parolă'}
                  <input
                    type="password"
                    name="pass"
                    minLength={reset ? 12 : undefined}
                    autoComplete={reset ? 'new-password' : 'current-password'}
                    required
                  />
                </label>
              )}
              {reset && (
                <label>
                  Repetă parola
                  <input name="confirm" type="password" autoComplete="new-password" required />
                </label>
              )}
              {error && <p role="alert">{error}</p>}
              <Btn type="submit" tone="primary" disabled={busy}>
                {busy ? 'Se verifică…' : reset ? 'Salvează parola' : forgot ? 'Trimite linkul' : 'Conectează-te'}
                <ArrowRight />
              </Btn>
            </form>
          )}
          {reset ? (
            <Btn onClick={() => (user ? showDashboard() : useWorkspace.setState({ screen: 'login' }))}>
              <ArrowLeft />
              Înapoi
            </Btn>
          ) : (
            <>
              <Btn
                disabled={busy}
                onClick={() => {
                  setForgot(!forgot)
                  setError('')
                  setSent(false)
                }}
              >
                {forgot ? 'Înapoi la conectare' : 'Ai uitat parola?'}
              </Btn>
              {!forgot && (
                <Btn tone="soft" disabled={busy} onClick={showEditor}>
                  <HardDrive />
                  Continuă local
                </Btn>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  )
}
