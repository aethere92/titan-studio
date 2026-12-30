import { useState, useRef } from 'react'
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  FileDown,
  FileUp,
  GitMerge,
  Link2,
  Pencil,
  Save,
  Share2,
  Trash2,
} from 'lucide-react'
import { commands, useStudio } from './state'
import { LayoutPicker } from './LayoutPicker'
import styles from './Editor.module.css'
function Sharing() {
  const [link, setLink] = useState(''),
    [status, message] = useState(''),
    [busy, wait] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { received } = useStudio()
  async function generate() {
    wait(true)
    try {
      const { url, recorded } = await commands.share()
      setLink(url)
      message(
        recorded
          ? ''
          : 'Nu s-a salvat baza pentru combinare. Linkul deschide copia.',
      )
    } catch (e) {
      message(
        e instanceof Error && /^(Proiect prea|Partajarea este)/.test(e.message)
          ? e.message
          : 'Nu am putut genera linkul. Poți folosi exportul JSON.',
      )
    } finally {
      wait(false)
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      message('Link copiat.')
    } catch {
      input.current?.select()
      message('Copiază manual linkul selectat.')
    }
  }
  async function send() {
    try {
      await navigator.share({ title: 'Titan Studio', url: link })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        message('Copiază linkul și trimite-l prin mesaj.')
    }
  }
  return (
    <section className={styles.share}>
      <b>
        <Share2 /> {received ? 'Trimite varianta ta' : 'Partajează amenajarea'}
      </b>
      <small>
        Linkul include modificările curente. Destinatarul are nevoie de parola
        studioului și poate edita o copie.
      </small>
      {link ? (
        <>
          <input
            aria-label="Link de partajare"
            ref={input}
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <div className="pair">
            <button id="copyLink" onClick={copy}>
              <Copy />
              Copiază
            </button>
            {typeof navigator.share === 'function' && (
              <button id="sendLink" onClick={send}>
                <Share2 />
                Trimite
              </button>
            )}
          </div>
          <small>
            Linkul rămâne fix. Pentru schimbări ulterioare, creează un link nou.
          </small>
        </>
      ) : null}
      <button id="sharePlan" disabled={busy} onClick={generate}>
        <Link2 />
        {busy ? 'Se pregătește…' : link ? 'Generează alt link' : 'Creează link'}
      </button>
      {status && <small role="status">{status}</small>}
    </section>
  )
}
function Review() {
  const { review } = useStudio()
  const [selected, choose] = useState<number[]>(
    () => review?.changes?.flatMap((c, i) => (c.conflict ? [] : [i])) || [],
  )
  if (!review) return null
  const { changes } = review
  return (
    <section className={styles.share}>
      <b>
        <GitMerge />
        Propunere pentru {review.name}
      </b>
      {!changes ? (
        <small>
          Configurațiile de bază diferă. Salvează propunerea separat.
        </small>
      ) : !changes.length ? (
        <small>Nu sunt modificări noi de preluat.</small>
      ) : (
        <>
          <small>
            Bifează ce preiei în varianta ta. Rezultatul se deschide ca o copie.
          </small>
          {changes.map((c, i) => (
            <label className="snap" key={i}>
              <input
                type="checkbox"
                checked={selected.includes(i)}
                onChange={(e) =>
                  choose(
                    e.target.checked
                      ? [...selected, i]
                      : selected.filter((n) => n !== i),
                  )
                }
              />
              {c.label}
              {c.conflict ? ' · modificat de amândoi' : ''}
            </label>
          ))}
          <button
            id="mergePlan"
            disabled={!selected.length}
            onClick={() => commands.merge(selected)}
          >
            <GitMerge />
            Combină selecția ({selected.length})
          </button>
        </>
      )}
    </section>
  )
}
export function Projects() {
  const { active, dirty, tab, message, received, review, draftName } =
    useStudio()
  return (
    <aside data-pane="save" hidden={tab !== 'save'}>
      <label>
        Amenajare
        <LayoutPicker id="savedList" />
      </label>
      <div id="saveMsg" role="status">
        {message}
      </div>
      {review && <Review key={received} />}
      <section className={styles.stack}>
        {active && (
          <button
            className="primary"
            id="saveActive"
            onClick={() => commands.save()}
          >
            <Save />
            Salvează modificările
          </button>
        )}
        <label>
          {active ? 'Nume pentru o copie' : 'Nume amenajare'}
          <input
            id="editName"
            maxLength={60}
            placeholder="Ex. Cinema cu birou"
          />
        </label>
        <button id="saveAs" className={active ? '' : 'primary'}>
          <BookmarkPlus />
          {active ? 'Salvează o copie' : 'Salvează în Amenajări'}
        </button>
        <small>
          Salvările rămân în acest browser. Le găsești și în lista Amenajare din
          tur.
        </small>
      </section>
      {tab === 'save' && (
        <Sharing key={active + draftName + received + String(dirty)} />
      )}
      <details id="projectTools" className={styles.details}>
        <summary>
          Gestionare și fișiere <ChevronDown />
        </summary>
        <div className={styles.stack}>
          {active && (
            <div className="pair">
              <button id="renamePlan" onClick={commands.rename}>
                <Pencil />
                Redenumește
              </button>
              <button id="removePlan" onClick={commands.remove}>
                <Trash2 />
                Șterge
              </button>
            </div>
          )}
          <div className="pair">
            <button id="downloadPlan">
              <FileDown />
              Export JSON
            </button>
            <button id="loadPlan">
              <FileUp />
              Import JSON
            </button>
          </div>
          <small>Fișierele JSON nu sunt criptate.</small>
          <input
            type="file"
            id="readPlan"
            accept=".json,application/json"
            hidden
          />
          <button id="resetEdit">Resetează piesele și finisajele</button>
        </div>
      </details>
    </aside>
  )
}
