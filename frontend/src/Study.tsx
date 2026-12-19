import { cottageImage } from './panoramas'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BookOpen, Pause, Play, RotateCcw, Expand, PictureInPicture2 } from 'lucide-react'
import { errorMessage, post, RequestError, type Character } from './api'
import type { GameControls } from './App'
import { useLanguage } from './i18n'
import { CharacterArt } from './art/CharacterArt'
import { Wisp } from './GhostCorner'
import { readingWisp, wispText } from './wispCompanion'
import { useSound } from './Sound'
import { displayClock, studyWords, timeLeft, type StudyTimer } from './studyClock'
import './study.css'

type Action = 'start' | 'pause' | 'resume' | 'stop' | 'finish'
type Clock = { timer: StudyTimer; received: number }

export function Study({ game, close, ghostLevel = 1 }: { game: GameControls; close: (completed?: boolean) => void; ghostLevel?: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { language } = useLanguage()
  const { play } = useSound()
  const text = studyWords[language]
  const compact = useLocation().hash === '#mini'
  const [clock, setClock] = useState<Clock>()
  const [now, setNow] = useState(Date.now)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<{ action: Action; cause: unknown }>()
  const pending = useRef(false)
  const timer = clock?.timer
  const remaining = clock ? timeLeft(clock.timer, clock.received, now) : 1500
  const paused = timer?.state === 'paused'
  const done = timer?.state === 'finished'
  const writing = Math.floor((1500 - remaining) / 300) % 2 === 1
  const act = readingWisp(ghostLevel, game.character?.atmosphere?.period, done || writing)

  async function send(action: Action) {
    if (pending.current || !game.isActive()) return
    pending.current = true
    setBusy(true)
    setFailed(undefined)
    try {
      const next = await post<StudyTimer & { character?: Character }>(
        action === 'start' ? '/focus/start' : '/focus/control',
        action === 'start' ? undefined : { action, token: timer?.token, revision: timer?.revision },
        language,
      )
      if (!game.isActive()) return
      if (next.state === 'stopped') return close()
      const received = Date.now()
      setNow(received)
      setClock({ timer: next, received })
      if (next.state === 'finished') {
        play('tea')
        if (next.character) game.accept(next.character, language)
      }
    } catch (cause) {
      setFailed({ action: cause instanceof RequestError && cause.status === 409 ? 'start' : action, cause })
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    void send('start')
    return () => element.close()
  }, [])

  useEffect(() => {
    if (timer?.state !== 'running') return
    const tick = () => setNow(Date.now())
    const interval = window.setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [timer])

  useEffect(() => {
    if (timer?.state === 'running' && remaining === 0 && !failed && !busy) void send('finish')
  }, [timer, remaining, failed, busy])

  function end() {
    if (done || failed || !timer) close(done)
    else if (!busy) void send('stop')
  }

  return <dialog ref={dialog} className="study" aria-labelledby="study-title" data-life-control
    onCancel={event => { event.preventDefault(); end() }}>
    <div className="study-page">
      <h2 id="study-title"><BookOpen size={20}/>{text.title}</h2>
      <div className="study-window">
        <img src={cottageImage(game.character?.background ?? 'hall')} alt="" />
        <CharacterArt accessory={game.character?.style?.accessory} aura={game.character?.style?.aura} className="study-actor" outfit={game.character?.outfit} action={done ? 'welcome' : writing ? 'write' : 'read'}/>
        <Wisp level={ghostLevel} act={act} />
      </div>
      <div className="study-clock" role="timer">{displayClock(remaining)}</div>
      <progress max={1500} value={1500 - remaining} aria-label={text.title}/>
      <p role="status">{done ? text.done : paused ? text.paused : !timer ? text.start : writing ? text.writing : text.reading}</p>
      {act && <p className="study-companion">{wispText[language][act === 'lantern' ? 'reading' : 'bookmark']}</p>}
      <small>{done ? timer.rewarded ? text.reward : text.limit : text.rule}</small>
      {failed && <p role="alert">{errorMessage(failed.cause, language)}</p>}
      <div className="study-buttons">
        {failed ? <button className="primary-button" onClick={() => void send(failed.action)}>
          <RotateCcw size={17}/>{failed.action === 'start' ? text.reconnect : text.retry}
        </button> : timer && !done && <button className="primary-button" disabled={busy || !remaining}
          onClick={() => void send(paused ? 'resume' : 'pause')}>
          {paused ? <Play size={17}/> : <Pause size={17}/>}{paused ? text.resume : text.pause}
        </button>}
        <button className="secondary-button" disabled={busy && !!timer} onClick={end}>
          {done || failed || !timer ? text.close : text.stop}
        </button>
      </div>
      <Link to={compact ? '/' : '/#mini'} className="study-view-link" replace>
        {compact ? <Expand size={16}/> : <PictureInPicture2 size={16}/>}
        {compact ? text.expand : text.compact}
      </Link>
    </div>
  </dialog>
}
