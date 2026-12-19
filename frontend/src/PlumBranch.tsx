import { useRef, useState, type FormEvent } from 'react'
import { Check, ChevronRight, RefreshCw, X } from 'lucide-react'
import type { GameControls } from './App'
import { errorMessage, post, RequestError } from './api'
import { SeasonArt } from './art/SeasonArt'
import { branchText, composeNote, noteForSubmission, type BranchBoard, type Draft, type Phrase } from './branchNotes'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { useSeconds, useServerState } from './useServerState'
import './plumBranch.css'

function BilingualNote({ note }: { note: Phrase }) {
  const { language } = useLanguage()
  const other = language === 'zh' ? 'en' : 'zh'
  return <>
    <strong lang={language}>{note[language]}</strong>
    <span lang={other}>{note[other]}</span>
  </>
}

function BranchBoardView({ game, visit }: { game: GameControls; visit: number }) {
  const { language, copy, number } = useLanguage()
  const { play } = useSound()
  const t = branchText[language]
  const { data, error, refresh, received, sync } =
    useServerState<BranchBoard>('/blessings', game.character?.game_date + '/' + visit)
  const seconds = useSeconds(received, data?.seconds)
  const [motif, setMotif] = useState('plum')
  const [wish, setWish] = useState('peace')
  const [failed, setFailed] = useState<unknown>()
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const pending = useRef<Draft>()
  const uncertain = failed instanceof RequestError && failed.key === 'connection'
  const blocked = !data || sending || (!uncertain && (!data.remaining || seconds > 0))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked || inFlight.current || !game.isActive()) return
    inFlight.current = true
    setSending(true)
    setFailed(undefined)
    setSent(false)
    try {
      const draft = noteForSubmission(motif, wish, pending.current)
      pending.current = draft
      const updated = await post<BranchBoard>('/blessings', draft, language)
      if (!game.isActive()) return
      pending.current = undefined
      sync(updated)
      setSent(true)
      play('page')
    } catch (cause) {
      setFailed(cause)
      if (cause instanceof RequestError && cause.status === 429) refresh()
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return <>
    {error && <p role="alert" className="inline-error">{error} <button onClick={refresh}>{copy.common.retry}</button></p>}
    {!data ? !error && <p role="status">{t.loading}</p> : <>
      <form onSubmit={submit}>
        <p>{t.privacy}</p>
        <div className="branch-compose">
          {(['motif', 'wish'] as const).map(field => {
            const opening = field === 'motif'
            return <label key={field}>{t[field]}
              <select name={field} value={opening ? motif : wish} disabled={sending} onChange={event => {
                if (opening) setMotif(event.target.value)
                else setWish(event.target.value)
                setFailed(undefined)
                setSent(false)
              }}>
                {Object.entries(opening ? data.motifs : data.wishes).map(([key, phrase]) =>
                  <option key={key} value={key}>{phrase[language]}</option>)}
              </select>
            </label>
          })}
        </div>
        <div className="branch-preview" aria-live="polite">
          <BilingualNote note={composeNote(data.motifs[motif], data.wishes[wish])} />
        </div>
        <p className="branch-rule">{t.rules}</p>
        <div className="branch-footer">
          <small>{!data.remaining ? t.full : seconds > 0
            ? t.wait + ' ' + copy.common.secondsShort(number(seconds))
            : t.left + ' · ' + number(data.remaining)}</small>
          <button className="primary-button branch-send" disabled={blocked}>
            {sending ? t.sending : failed ? t.retry : t.send}
          </button>
        </div>
        {sent && <p className="branch-saved" role="status"><Check size={16} />{t.saved}</p>}
        {!!failed && <p className="inline-error" role="alert">{errorMessage(failed, language)}</p>}
      </form>
      <div className="branch-bar">
        <div><h3>{t.recent}</h3><small>{t.recentHint}</small></div>
        <button type="button" onClick={refresh} aria-label={t.refresh} title={t.refresh} disabled={sending}>
          <RefreshCw size={17} />
        </button>
      </div>
      {!data.notes.length ? <p>{t.empty}</p> :
        <ul className="branch-notes">{data.notes.map((note, i) =>
          <li key={i}><BilingualNote note={note} /></li>)}</ul>}
    </>}
  </>
}

export function PlumBranch({ game }: { game: GameControls }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [visit, setVisit] = useState(0)
  const { language } = useLanguage()
  const { play } = useSound()
  const t = branchText[language]
  if (!game.saveScope) return null
  return <>
    <button type="button" className="branch-entry" aria-haspopup="dialog" data-life-control
      onClick={() => { play('page'); setVisit(n => n + 1); dialog.current?.showModal() }}>
      <SeasonArt season="spring" />
      <span><strong>{t.title}</strong> · {t.open}</span>
      <ChevronRight size={16} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="branch-dialog" aria-labelledby="branch-heading" data-life-control>
      <header className="branch-bar">
        <h2 id="branch-heading"><SeasonArt season="spring" />{t.title}</h2>
        <button type="button" aria-label={t.close} onClick={() => dialog.current?.close()}><X size={19} /></button>
      </header>
      {visit > 0 && <BranchBoardView game={game} visit={visit} />}
    </dialog>
  </>
}
