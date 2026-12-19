import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, Feather, GitBranch, Lamp, LockKeyhole, Mail, MoonStar, Sparkles } from 'lucide-react'
import type { GameControls } from './App'
import { errorMessage, post, type Character } from './api'
import { useLocalizedData, type RewardResult, type StoryCatalog } from './expansion'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { letterBook, type Choice, type LetterState, type Line, type Paths } from './letterBook'
import { interludes, storyText } from './storyText'
import StoryReader, { NoteDialog, type StoryPage } from './StoryReader'
import './album.css'
import { TrailBook } from './TrailBook'
import './story.css'
import './bookPainting.css'

interface Endings { unlocked: number[]; endings: string[]; true_ending: boolean }
const pictures = ['door', 'market', 'rain', 'blossom', 'promise', 'lions', 'brim', 'hill', 'letter']
const art = (id: number) => '/art/story/' + pictures[id - 1] + '.webp'
const choices = ['a', 'b'] as const
const endingIds = ['4a', '4b', '5a', '5b']

function beginReading(id: number, replay = false) {
  return { id, replay, index: 0, branch: undefined as Choice | undefined }
}

export default function Story({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const text = expansionCopy[language]
  const story = text.story
  const words = storyText(language)
  const preset = useV2()
  const ui = preset.albumUI
  const main = useLocalizedData<StoryCatalog>('/story', game.character?.intimacy)
  const endings = useLocalizedData<Endings>('/story/endings', game.character)
  const letters = useLocalizedData<LetterState>('/story/letters')
  const [params, setParams] = useSearchParams()
  const [reading, setReading] = useState(() => beginReading(params.get('letter') === '6' ? 6 : 0))
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<unknown>()
  const [finishFailed, setFinishFailed] = useState(false)
  const [noteId, setNoteId] = useState<number>()
  const { id, index, branch, replay } = reading
  const busy = saving || !!game.pending || game.hasAwards
  const lastChapter = useRef(0)

  useEffect(() => {
    if (id) window.scrollTo({ top: 0, behavior: 'instant' })
    else if (lastChapter.current) {
      const card = document.querySelector<HTMLButtonElement>('[data-chapter="' + lastChapter.current + '"]')
      card?.focus({ preventScroll: true })
      card?.scrollIntoView({ block: 'center' })
    }
    lastChapter.current = id
  }, [id])

  function open(chapter = 0) {
    if (params.has('letter')) setParams({}, { replace: true })
    setFailure(undefined)
    setFinishFailed(false)
    setReading(beginReading(chapter, endings.data?.endings.some(key => key.startsWith(String(chapter)))))
  }

  async function saveLetter(action: Choice | 'secret' | 'finish') {
    setSaving(true)
    setFailure(undefined)
    try {
      const next = await post<LetterState & { character?: Character }>('/story/letters', { chapter: id, action }, language)
      if (next.character) game.accept(next.character, language)
      letters.replace(next)
      // Supersede any GET still in flight, including a concurrent language switch.
      letters.refresh()
      return true
    } catch (cause) {
      setFailure(cause)
      return false
    } finally {
      setSaving(false)
    }
  }

  async function finish() {
    if (busy) return
    setFinishFailed(false)
    if (id === 9) {
      await saveLetter('finish')
      return
    }
    const result = await game.mutateWithResult<RewardResult>('/story/finish', { chapter: id })
    if (result) main.refresh()
    else setFinishFailed(true)
  }

  const loadingError = [main, endings, letters].find(resource => resource.error)
  if (loadingError) return <p className="inline-error" role="alert">{loadingError.error}
    <button onClick={loadingError.refresh}>{copy.common.retry}</button></p>
  if (!main.data || !endings.data || !letters.data) return <p role="status">{text.loading}</p>
  const routes = endings.data
  const state = letters.data
  const allNotes = state.secrets.length === 3
  const book = letterBook(language, state.latest, allNotes)
  const extras = interludes(language)
  const chapters: StoryPage[] = main.data.chapters.map(ch => ({
    id: ch.chapter, label: story.chapter(number(ch.chapter)), title: ch.title,
    locked: ch.unlocked ? '' : story.locked(number(ch.required_intimacy)),
    finished: !!ch.finished_at, intro: ch.lines.slice(0, 4), outro: ch.lines.slice(4), paths: extras[ch.chapter],
  }))

  for (const n of [4, 5]) {
    const lines = n === 4 ? preset.story4 : preset.story5
    const offset = (n - 4) * 2
    const start = replay ? 4 : 0
    const intro: Line[] = lines.slice(start, start + 4).map((line, i) => ({
      speaker: i % 2 === (n === 4 ? 1 : 0) ? 'you' : 'hutao', text: line,
    }))
    function route(b: Choice): Paths[Choice] {
      const base = b === 'a' ? 8 : 14
      const turn = base + (replay ? 2 : 0)
      const slot = offset + Number(b === 'b')
      return {
        label: ui.choices[slot], ending: ui.names[slot],
        lines: [turn, turn + 1, base + 4, base + 5].map(i => ({
          speaker: i === turn + 1 ? 'you' : 'hutao', text: lines[i],
        })),
      }
    }
    chapters.push({
      id: n, title: ui.chapters[n - 4], label: story.chapter(number(n)),
      locked: routes.unlocked.includes(n) ? '' : n === 4 ? story.locked(number(100)) : ui.locked,
      finished: routes.endings.some(k => k.startsWith(String(n))),
      seen: choices.filter(b => routes.endings.includes(String(n) + b)),
      intro, paths: { a: route('a'), b: route('b') },
    })
  }

  const side: StoryPage[] = [6, 7, 8, 9].map(n => ({
    ...(n === 9 ? { title: book.title, intro: book.finale } : book.episodes[n]),
    id: n, label: words.episodes[n - 6], locked: state.unlocked.includes(n) ? '' : words.locked,
    finished: n === 9 ? state.finished : !!state.choices[n].length, seen: state.choices[n],
  }))
  const page = [...chapters, ...side].find(ch => ch.id === id && !ch.locked)
  const next = (id >= 6 ? side : chapters).find(ch => ch.id === id + 1 && !ch.locked)
  const note = noteId && book.episodes[noteId]?.note
  const noteDialog = note ? <NoteDialog note={note} close={() => setNoteId(undefined)} /> : null

  async function choose(value: Choice, after: number) {
    if (busy) return
    if (id === 4 || id === 5) {
      const result = await game.mutateWithResult<{ character: Character }>('/story/read', { chapter: id, branch: value })
      if (!result) return
      endings.refresh()
    } else if (id >= 6 && !(await saveLetter(value))) return
    setReading(current => ({ ...current, branch: value, index: after }))
  }

  async function inspect() {
    if (busy) return
    if (state.secrets.includes(id) || await saveLetter('secret')) setNoteId(id)
  }

  if (page) return <>
    <StoryReader key={page.id}
      page={page} art={art(id)} nextArt={next && art(next.id)} next={next} index={index} branch={branch} busy={busy}
      found={state.secrets.includes(id)} allNotes={allNotes} noteOpen={!!noteDialog}
      error={failure || finishFailed ? errorMessage(failure, language) : ''}
      onOpen={open} onFinish={finish} onInspect={inspect}
      onChoose={value => choose(value, page.intro.length)}
      onStep={i => setReading(current => ({ ...current, index: i }))}
      onRechoose={() => setReading(current => ({ ...current, branch: undefined, index: page.intro.length - 1 }))}
    />
    {page.id === 9 && <div className="letter-memories">
      <span><Mail size={16}/>{words.memories}</span>
      {[6, 7, 8].map(n => {
        const episode = book.episodes[n]
        const pick = state.latest[n]
        if (!pick) return null
        const label = episode.paths[pick].ending!
        return <button key={n} disabled={busy} title={words.revisit(label)}
          onClick={() => setReading({ ...beginReading(n), index: episode.intro.length - 1 })}>
          <GitBranch size={14}/>{label}
        </button>
      })}
    </div>}
    {noteDialog}
  </>

  const current = side.find(ch => !ch.locked && !ch.finished) ?? side[0]
  const count = Object.values(state.choices).flat().length
  function card(ch: StoryPage) {
    const found = state.secrets.includes(ch.id)
    return <button key={ch.id} className="tale-card" data-chapter={ch.id} disabled={!!ch.locked} onClick={() => open(ch.id)}>
      <span className="tale-image">
        <img src={art(ch.id)} alt="" loading="lazy" width="1200" height="800" />
        <span className="tale-label">{ch.label}</span>
        {found && <span className="tale-star" title={words.note}><Sparkles size={16} /></span>}
      </span>
      <span className="tale-info">
        <strong>{ch.title}</strong>
        <span className="tale-status">{ch.locked ? <><LockKeyhole size={14} />{ch.locked}</> :
          <>{ch.finished ? <Check size={15}/> : <BookOpen size={14}/>}{ch.finished ? story.reread : story.read}
            {ch.seen && <small><GitBranch size={13}/>{number(ch.seen.length)} / 2</small>}
          </>}
        </span>
      </span>
    </button>
  }

  function jumpTo(heading: string) {
    const start = document.getElementById(heading)?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    start?.scrollIntoView({ block: 'center' })
    start?.focus({ preventScroll: true })
  }
  return <div className={id >= 10 ? 'book-reading' : 'story-shelf'}>
    {!id && <nav className="story-index" aria-label={story.title}>
      <button onClick={() => jumpTo('lanterns')}><Lamp/>{language === 'zh' ? '海灯节' : 'Lantern Rite'}</button>
      <button onClick={() => jumpTo('fireflies')}><MoonStar/>{language === 'zh' ? '萤火' : 'Fireflies'}</button>
      <button onClick={() => jumpTo('letter')}><Mail/>{language === 'zh' ? '第七十七封信' : 'The 77th Letter'}</button>
      <button onClick={() => jumpTo('main-story')}><BookOpen/>{words.main}</button>
    </nav>}
    {(['lanterns', 'fireflies'] as const).map(edition => <TrailBook key={edition} edition={edition}
      accept={game.accept} locked={busy} position={reading} turn={value => {
        if (params.has('letter')) setParams({}, { replace: true })
        setReading({ ...beginReading(value.id), ...value })
      }}/>)}
    {id < 10 && <>
    <section className="letter-cover" id="letter">
      <img src={art(9)} alt="" width="1200" height="800" />
      <div className="cover-copy">
        <span className="tale-kicker"><Mail size={16}/>{story.title} · {words.featured}</span>
        <h1>{book.title}</h1>
        <p>{words.teaser}</p>
        <button className="primary-button" onClick={() => open(current.id)}>
          {state.finished ? story.reread : current.id === 6 ? words.start : words.resume}
          <ArrowRight size={17}/>
        </button>
      </div>
    </section>
    <section>
      <div className="tale-heading">
        <h2><Feather/>{words.side}</h2>
        <div className="tale-counts">
          <span><GitBranch size={15}/>{words.routes} {number(count)} / 6</span>
          <span><Sparkles size={15}/>{words.notes} {number(state.secrets.length)} / 3</span>
        </div>
      </div>
      <div className="tale-grid">{side.map(card)}</div>
      <div className="tale-notes">
        <p>{allNotes ? words.all + ' · ' + words.choices : words.missing}</p>
        {state.secrets.map(n => <button key={n} onClick={() => setNoteId(n)}><Sparkles size={14}/>{book.episodes[n].note.name}</button>)}
      </div>
    </section>
    <section id="main-story">
      <div className="tale-heading"><h2><BookOpen/>{words.main}</h2></div>
      <div className="tale-grid tale-main">{chapters.map(card)}</div>
    </section>
    <section className="surface ending-wall">
      <h2>{ui.wall}</h2>
      <div>{ui.names.map((label, i) => {
        const unlocked = i === 4 ? routes.true_ending : routes.endings.includes(endingIds[i])
        return <span className={unlocked ? 'revealed' : ''} key={i}>
          {unlocked ? <Check size={15}/> : <LockKeyhole size={15}/>}{unlocked ? label : ui.unknown}
        </span>
      })}</div>
      <p>{routes.true_ending ? ui.medal + ' · ' + ui.trueLine : ui.collect}</p>
    </section>
    {noteDialog}
    </>}
  </div>
}
