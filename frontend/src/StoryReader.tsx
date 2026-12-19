import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BookOpenText, Check, ChevronLeft, ChevronRight, ChevronsRight,
  Flower2, MapPin, MessageCircle, Pause, Play, RotateCcw, Sparkles, X,
} from 'lucide-react'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import type { Choice, Line, Note, Paths } from './letterBook'
import { storyText } from './storyText'
import { BookPainting } from './art/BookPainting'
import { bookUI } from './sideBooks'
import { readerKey, swipeStep, storyLineDelay, storyPlaybackAction } from './storyPlayback'

const autoKey = 'hutao.story.autoplay'
const speedKey = 'hutao.story.speed'
const modalSelector = 'dialog[open], [aria-modal="true"]'

export interface StoryPage {
  id: number
  label: string
  title: string
  locked: string
  finished: boolean
  intro: Line[]
  paths?: Paths
  outro?: Line[]
  seen?: Choice[]
  note?: Note
  place?: string
  volume?: string
  finale?: boolean
}

function StoryDialog({ name, close, children, kind }: {
  name: string; close: () => void; children: ReactNode; kind: 'log' | 'note'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { language } = useLanguage()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} className={'story-dialog story-' + kind} aria-label={name}
    onCancel={close} onClick={event => { if (event.currentTarget === event.target) close() }}>
    <div>
      <div className="story-dialog-heading">
        <h2><Flower2 size={19}/>{name}</h2>
        <button className={'story-' + kind + '-close'} aria-label={storyText(language).close} onClick={close}><X size={19}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function NoteDialog({ note, close }: { note: Note; close: () => void }) {
  const { language } = useLanguage()
  const text = storyText(language)
  return <StoryDialog kind="note" name={text.note} close={close}>
    <h3>{note.name}</h3>
    <p>{note.lore}</p>
    <Link to="/chat" state={{ topic: note.keyword }}><MessageCircle size={16}/>{text.chat(note.keyword)}<ArrowRight size={15}/></Link>
  </StoryDialog>
}

interface ReaderProps {
  page: StoryPage
  next?: StoryPage
  art: string
  nextArt?: string
  index: number
  branch?: Choice
  found: boolean
  allNotes: boolean
  busy: boolean
  error: string
  noteOpen: boolean
  onOpen: (id?: number) => void
  onStep: (index: number) => void
  onChoose: (choice: Choice) => void
  onInspect: () => void
  onRechoose: () => void
  onFinish: () => void
}

export default function StoryReader({
  page, next, art, nextArt, index, branch, found, allNotes, busy, error, noteOpen,
  onOpen, onStep, onChoose, onInspect, onRechoose, onFinish,
}: ReaderProps) {
  const { copy, language, number } = useLanguage()
  const { play } = useSound()
  const story = expansionCopy[language].story
  const words = storyText(language)
  const volume = bookUI(language)
  const touch = useRef<{ x: number; y: number; time: number; index: number }>()
  const [log, setLog] = useState(false)
  const [auto, setAuto] = useState(() => localStorage.getItem(autoKey) !== 'off')
  const [speed, setSpeed] = useState(() => {
    const stored = Number(localStorage.getItem(speedKey))
    return [1, 1.5, 2].includes(stored) ? stored : 1
  })
  const [hidden, setHidden] = useState(() => document.hidden)
  const [awardOpen, setAwardOpen] = useState(() => !!document.querySelector('.award-backdrop'))
  const finishRequested = useRef(false)
  const { id, paths, note } = page
  const chosen = paths && branch ? paths[branch] : undefined
  const lines: Line[] = chosen
    ? [...page.intro, { speaker: 'you', text: chosen.label }, ...chosen.lines, ...(page.outro ?? [])]
    : page.intro
  const pos = Math.min(index, lines.length - 1)
  useEffect(() => { play('page') }, [id, pos, play])
  const line = lines[pos]
  const last = pos === lines.length - 1
  const deciding = !!paths && !chosen
  const claimable = !page.finished && (id <= 3 || id === 9 || !!page.finale)
  const speaker = { hutao: copy.characterName, you: story.narrator, scene: words.scene }
  const action = page.finale ? volume.finish : id === 9 ? words.finish : story.claim

  function toggleAuto() {
    localStorage.setItem(autoKey, auto ? 'off' : 'on')
    setAuto(!auto)
  }

  function finish() {
    finishRequested.current = true
    onFinish()
  }

  const callbacks = useRef({ onStep, onOpen, onFinish })
  useEffect(() => {
    callbacks.current = { onStep, onOpen, onFinish }
  }, [onStep, onOpen, onFinish])

  useEffect(() => {
    function updateVisibility() { setHidden(document.hidden) }
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

  useEffect(() => {
    // The app renders achievements outside the reader, including on chapter five.
    const observer = new MutationObserver(() => {
      setAwardOpen(!!document.querySelector('.award-backdrop'))
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  const automatic = storyPlaybackAction({
    enabled: auto, blocked: busy || !!error || noteOpen || log || hidden || awardOpen,
    last, deciding, claimable, finishRequested: finishRequested.current, hasNext: !!next,
  })
  const nextId = next?.id
  const lineText = line.text
  useEffect(() => {
    if (!automatic) return
    const timer = window.setTimeout(() => {
      if (document.hidden || document.querySelector(modalSelector)) return
      if (automatic === 'step') callbacks.current.onStep(pos + 1)
      else if (automatic === 'finish' && !finishRequested.current) {
        finishRequested.current = true
        callbacks.current.onFinish()
      } else if (automatic === 'next') callbacks.current.onOpen(nextId)
    }, automatic === 'next' ? 2300 : storyLineDelay(lineText, language, speed))
    return () => window.clearTimeout(timer)
  }, [automatic, pos, branch, nextId, lineText, language, speed])

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || busy || event.altKey || event.metaKey ||
          event.ctrlKey || document.querySelector(modalSelector)) return
      if (event.target instanceof Element && (event.target.closest('input, select, textarea, [contenteditable]') ||
          (event.key === ' ' && event.target.closest('button, a')))) return
      const index = readerKey(event.key, pos, lines.length)
      if (index === undefined) return
      event.preventDefault()
      if (index !== pos) onStep(index)
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [busy, lines.length, onStep, pos])

  // Only warm the next unlocked bitmap. Vector scenes are already in the chapter bundle.
  useEffect(() => {
    if (!nextArt || hidden) return
    const upcoming = new Image()
    upcoming.decoding = 'async'
    upcoming.fetchPriority = 'low'
    upcoming.src = nextArt
    void upcoming.decode?.().catch(() => {})
    return () => { if (!upcoming.complete) upcoming.removeAttribute('src') }
  }, [nextArt, hidden])

  return <div className="reader-wrap">
    <div className="reader-tools">
      <button className="story-back" title={story.back} aria-label={story.back} disabled={busy} onClick={() => onOpen()}><ArrowLeft size={17}/><span>{story.back}</span></button>
      <button className="story-auto" type="button" aria-label={words.autoPlay} title={auto ? words.pause : words.autoPlay} aria-pressed={auto} onClick={toggleAuto}>
        {auto ? <Pause size={16}/> : <Play size={16}/>}<span>{auto ? words.pause : words.autoPlay}</span>
      </button>
      <select className="story-speed" aria-label={words.speed} value={speed} onChange={event => {
        localStorage.setItem(speedKey, event.target.value)
        setSpeed(Number(event.target.value))
      }}>
        {[1, 1.5, 2].map(rate => <option key={rate} value={rate}>{number(rate)}×</option>)}
      </select>
      <button className="story-transcript" aria-label={words.transcript} title={words.transcript} onClick={() => setLog(true)}><BookOpenText size={16}/><span>{words.transcript}</span></button>
      <button className="story-skip" title={deciding ? words.skip : words.toEnd} aria-label={deciding ? words.skip : words.toEnd} disabled={last || busy} onClick={() => onStep(lines.length - 1)}>
        <ChevronsRight size={17}/><span>{deciding ? words.skip : words.toEnd}</span>
      </button>
    </div>
    <article className="story-reader" aria-labelledby="chapter-title" data-act={id}
      onTouchStart={event => {
        const point = event.touches[0]
        touch.current = event.touches.length === 1 && !(event.target as Element).closest('button, a, select')
          ? { x: point.clientX, y: point.clientY, time: event.timeStamp, index: pos } : undefined
      }}
      onTouchCancel={() => { touch.current = undefined }}
      onTouchEnd={event => {
        const from = touch.current
        touch.current = undefined
        if (!from || busy || from.index !== pos || event.touches.length || document.querySelector(modalSelector)) return
        const point = event.changedTouches[0]
        const delta = swipeStep(point.clientX - from.x, point.clientY - from.y, event.timeStamp - from.time)
        if (delta && pos + delta >= 0 && pos + delta < lines.length) onStep(pos + delta)
      }}>
      <div className="reader-picture">
        <div className="reader-painting">
          {page.volume ? <BookPainting id={id} title={page.title} active bright={allNotes}
            shot={pos < 3 ? 0 : pos >= page.intro.length || (page.finale && pos > 6) ? 2 : 1}/> :
            <img src={art} alt={page.title + ' · ' + words.art} width="1200" height="800" decoding="async" />}
          <span className="tale-label"><MapPin size={14}/>{page.place ?? words.places[id - 1]}</span>
          {note && <button type="button" title={found ? note.name : words.inspect}
            className={'story-hotspot' + (found ? ' found' : '')} style={{ left: note.x + '%', top: note.y + '%' }}
            disabled={busy} onClick={onInspect} aria-label={found ? note.name : words.inspect}>
            <Sparkles size={20} fill="currentColor" />
          </button>}
        </div>
      </div>
      <div className="reader-paper">
        <div className="reader-caption">{page.volume ?? (id >= 6 ? words.featured : words.main)}<i/>{page.label}</div>
        <h1 id="chapter-title">{page.title}</h1>
        <div className="reader-rule"><Flower2 size={16}/></div>
        <div className="reader-speech" aria-live="polite" aria-atomic="true">
          <div key={id + '-' + pos} className={'voice-' + line.speaker}>
            <strong>{speaker[line.speaker]}</strong><p>{line.text}</p>
          </div>
        </div>
        {last && paths && !chosen && <div className="reader-options" aria-label={words.choose}>
          {(['a', 'b'] as const).map(key =>
            <button className="story-branch" data-choice={key} key={key} onClick={() => onChoose(key)} disabled={busy}>
              {page.seen?.includes(key) ? <Check size={16}/> : <Flower2 size={16}/>}
              {paths[key].label}<ChevronRight size={17}/>
            </button>
          )}
        </div>}
        {last && !deciding && <div className="reader-result">
          {claimable ? <>
            {id <= 3 && <span>{story.reward(number(50), number(5))}</span>}
            <button className="primary-button story-finish" disabled={busy || (finishRequested.current && !error)} onClick={finish}>
              <Check size={16}/>{action}
            </button>
          </> : <>
            <span className="completed-tag"><Check size={16}/>{chosen?.ending ?? (page.finale ? volume.saved : id === 9 ? words.saved : story.finished)}</span>
            <button className="primary-button" disabled={busy} onClick={() => onOpen(next?.id)}>
              {next ? id >= 6 ? words.nextEpisode : words.nextChapter : story.back}<ArrowRight size={16}/>
            </button>
          </>}
          {chosen && <button className="reader-again" disabled={busy} onClick={onRechoose}><RotateCcw size={14}/>{words.rechoose}</button>}
        </div>}
        {error && <div className="inline-error" role="alert">{error}</div>}
        <div className="reader-nav">
          <button className="story-prev" disabled={busy || !pos} onClick={() => onStep(pos - 1)}><ChevronLeft size={17}/>{words.previous}</button>
          <span>{number(pos + 1)} / {number(lines.length)}</span>
          <button className="story-next" disabled={busy || last} onClick={() => onStep(pos + 1)}>{words.next}<ChevronRight size={17}/></button>
        </div>
        <div className="reader-progress"><i style={{ width: ((pos + 1) / lines.length) * 100 + '%' }}/></div>
      </div>
    </article>
    {(note || id === 9) && <p className="reader-tip">
      <Sparkles size={15}/>{!note ? allNotes ? words.all : words.missing : !found ? words.tip : words.note + ' · ' + note.name}
    </p>}
    <p className="reader-glide">{volume.swipe}</p>
    {log && <StoryDialog name={words.transcript} kind="log" close={() => setLog(false)}>
      <ol>{lines.slice(0, pos + 1).map((item, i) =>
        <li key={i} className={'voice-' + item.speaker}><strong>{speaker[item.speaker]}</strong>{item.text}</li>)}</ol>
    </StoryDialog>}
  </div>
}
