import { useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, GitBranch, Lamp, LockKeyhole, MoonStar, Sparkles } from 'lucide-react'
import { errorMessage, post, RequestError } from './api'
import { BookPainting } from './art/BookPainting'
import { useLocalizedData } from './expansion'
import { expansionCopy } from './expansionCopy'
import { fireflies } from './fireflies'
import type { GameControls } from './App'
import type { Character } from './api'
import { lanterns } from './lanternBook'
import { useLanguage } from './i18n'
import type { Choice } from './letterBook'
import { bookUI, clueText, type Trail } from './sideBooks'
import StoryReader, { NoteDialog, type StoryPage } from './StoryReader'
import { storyText } from './storyText'

export type BookPosition = { id: number; index: number; branch?: Choice }

const editions = {
  fireflies: { first: 10, volume: 'II', read: fireflies, icon: MoonStar },
  lanterns: { first: 14, volume: 'III', read: lanterns, icon: Lamp },
}

export function TrailBook({ edition, position, turn, locked, accept }: {
  edition: keyof typeof editions; position: BookPosition; turn: (value: BookPosition) => void
  locked: boolean; accept: GameControls['accept']
}) {
  const { language, copy, number } = useLanguage()
  const text = expansionCopy[language]
  const words = storyText(language)
  const ui = bookUI(language)
  const { first, volume, read, icon: Icon } = editions[edition]
  const endpoint = '/story/books/' + edition
  const trail = useLocalizedData<Trail>(endpoint)
  const writing = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const [noteId, setNoteId] = useState<number>()
  const { id, index, branch } = position
  const last = first + 3
  if (id && (id < first || id > last)) return null
  const state = trail.data
  if (trail.error && !state) return <p className="inline-error" role="alert">{trail.error}
    <button type="button" onClick={trail.refresh}>{copy.common.retry}</button></p>
  if (!state) return <p role="status">{text.loading}</p>
  const book = read(language, state)
  const pages: StoryPage[] = ui.acts.map((label, i) => {
    const n = first + i
    const final = n === last
    return {
      ...(final ? book.finale : book.episodes[n]),
      id: n, label, volume: book.title, finale: final,
      locked: state.unlocked.includes(n) ? '' : words.locked,
      finished: final ? (state.ready ? state.true_ending : state.finished) : !!state.choices[n].length,
      seen: state.choices[n],
    }
  })
  const page = pages.find(p => p.id === id && !p.locked)
  const next = pages.find(p => p.id === id + 1 && !p.locked)
  const note = noteId && book.episodes[noteId]?.note
  const dialog = note ? <NoteDialog note={note} close={() => setNoteId(undefined)} /> : null
  const hint = clueText(book, state, language)
  const disabled = locked || busy

  function open(chapter = 0, index = 0) {
    if (writing.current) return
    setError(undefined)
    setNoteId(undefined)
    turn({ id: chapter, index })
  }

  async function save(action: Choice | 'secret' | 'finish') {
    if (!state || !page || writing.current || disabled) return
    if (action === 'secret' && state.secrets.includes(id)) return setNoteId(id)
    writing.current = true
    setBusy(true)
    setError(undefined)
    try {
      const next = await post<Trail & { character?: Character }>(endpoint, { chapter: id, action, revision: state.revision }, language)
      if (next.character) accept(next.character, language)
      trail.replace(next)
      trail.refresh()
      if (action === 'secret') setNoteId(id)
      if (action === 'a' || action === 'b') turn({ id, index: page.intro.length, branch: action })
    } catch (cause) {
      if (cause instanceof RequestError && cause.status === 409) trail.refresh()
      setError(cause)
    } finally {
      writing.current = false
      setBusy(false)
    }
  }

  if (page) return <>
    <StoryReader key={page.id}
      page={page} art="" next={next} index={index} branch={branch} busy={disabled}
      found={state.secrets.includes(id)} allNotes={state.ready} noteOpen={!!dialog}
      error={error ? errorMessage(error, language) : ''}
      onOpen={open} onFinish={() => void save('finish')} onInspect={() => void save('secret')}
      onChoose={value => void save(value)}
      onStep={index => turn({ id, branch, index })} onRechoose={() => open(id, page.intro.length - 1)}
    />
    {page.finale && <>
      <p className="reader-tip"><Sparkles size={15}/>{hint}</p>
      <div className="letter-memories">
        <span><GitBranch size={16}/>{ui.route}</span>
        {Object.values(book.episodes).map((episode, i) => {
          const pick = state.latest[first + i]
          const name = pick && episode.paths[pick].ending
          return name && <button key={i} disabled={disabled} title={words.revisit(name)}
            onClick={() => open(first + i, episode.intro.length - 1)}>{name}</button>
        })}
      </div>
    </>}
    {dialog}
  </>

  const current = pages.find(p => !p.locked && !p.finished) ?? pages[0]
  const count = Object.values(state.choices).flat().length
  return <section className="book-shelf" id={edition}>
    <div className="letter-cover book-hero">
      <BookPainting id={last} title={book.title} active bright/>
      <div className="cover-copy">
        <span className="tale-kicker"><Icon size={16}/>{ui.part} · {volume}</span>
        <h1>{book.title}</h1>
        <p>{book.teaser}</p>
        <button className="primary-button" onClick={() => open(current.id)}>
          {current.id !== first ? words.resume : state.finished ? text.story.reread : book.start}<ArrowRight size={17}/>
        </button>
      </div>
    </div>
    <div className="tale-heading">
      <h2><Icon/>{edition === 'lanterns' ? ui.harbor : ui.trail}</h2>
      <div className="tale-counts">
        <span><GitBranch size={15}/>{words.routes} {number(count)} / 6</span>
        <span><Sparkles size={15}/>{ui.collect} {number(state.secrets.length)} / 3</span>
      </div>
    </div>
    <div className="tale-grid">
      {pages.map(ch => <button key={ch.id} className="tale-card" data-chapter={ch.id} disabled={!!ch.locked} onClick={() => open(ch.id)}>
        <span className="tale-image">
          <BookPainting id={ch.id} title={ch.title}/>
          <span className="tale-label">{ch.label}</span>
          {(state.secrets.includes(ch.id) || (ch.finale && state.true_ending)) &&
            <span className="tale-star" title={ch.finale ? ui.hidden : words.note}><Sparkles size={16}/></span>}
        </span>
        <span className="tale-info">
          <strong>{ch.title}</strong>
          <span className="tale-status">{ch.locked ? <><LockKeyhole size={14}/>{ch.locked}</> :
            <>{ch.finished ? <Check size={15}/> : <BookOpen size={14}/>}{ch.finished ? text.story.reread : text.story.read}
              {ch.seen && <small><GitBranch size={13}/>{number(ch.seen.length)} / 2</small>}
            </>}
          </span>
        </span>
      </button>)}
    </div>
    <div className="tale-notes">
      <p>{hint}</p>
      {state.secrets.map(n => <button key={n} onClick={() => setNoteId(n)}><Sparkles size={14}/>{book.episodes[n].note.name}</button>)}
    </div>
    {dialog}
  </section>
}
