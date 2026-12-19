import { Sparks } from './CurioCabinet'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, Feather, Flower2, Lamp, X } from 'lucide-react'
import { errorMessage, request, RequestError } from './api'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { poetryText, type Answer, type Poem, type PoetryBook, type PoetryResult, type Topic } from './poetryText'
import './poetry.css'

type Mode = Topic | 'book'
const icons = { verse: Feather, riddle: Lamp, book: BookOpen }
const topics: Mode[] = ['verse', 'riddle', 'book']

function PoemPage({ poem }: { poem: Poem }) {
  const { language } = useLanguage()
  const translations = [language, language === 'zh' ? 'en' : 'zh'] as const
  return <article className="poem-leaf">
    <Flower2 size={24} aria-hidden="true" />
    {translations.map(lang => <div key={lang} lang={lang === 'zh' ? 'zh-CN' : 'en'}>
      <h3>{poem.title[lang]}</h3>
      {poem.lines[lang].map((line, index) => <p key={index}>{line}</p>)}
    </div>)}
  </article>
}

function PoetryDialog({ mode, close, fan }: { fan: boolean; mode: Mode; close: () => void }) {
  const { language, copy, number } = useLanguage()
  const { play } = useSound()
  const words = poetryText[language]
  const dialog = useRef<HTMLDialogElement>(null)
  const active = useRef<AbortController>()
  const [book, setBook] = useState<PoetryBook>()
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState<PoetryResult['result']>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{ cause: unknown; payload?: Answer }>()
  const refresh = error?.cause instanceof RequestError && error.cause.status === 409
  const question = mode !== 'book' ? book?.[mode] : undefined
  const page = mode === 'book' ? book?.poems[index] : book?.poems.find(poem => poem.id === result?.page)
  const Icon = icons[mode]

  async function load(payload?: Answer) {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setPending(true)
    setError(undefined)
    try {
      const options = { signal: controller.signal, language }
      const next = payload
        ? await request<PoetryResult>('/poetry/answer', {
          ...options, method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' },
        })
        : await request<PoetryBook>('/poetry', options)
      if (controller.signal.aborted) return
      setBook(next)
      const feedback = payload ? (next as PoetryResult).result : undefined
      setResult(feedback)
      if (feedback?.correct) play(feedback.page ? 'award' : 'hit')
    } catch (cause) {
      if (!controller.signal.aborted) setError({ cause, payload })
    } finally {
      if (active.current === controller) {
        active.current = undefined
        setPending(false)
      }
    }
  }

  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    void load()
    return () => {
      active.current?.abort()
      active.current = undefined
      el.close()
    }
  }, [])

  function turnPage(delta: number) {
    play('page')
    setIndex(i => i + delta)
  }

  return <dialog ref={dialog} className="poetry-dialog" aria-labelledby="poetry-title" onCancel={close}>
    <header>
      <h2 id="poetry-title"><Icon size={20} aria-hidden="true" />{words[mode]}</h2>
      <button type="button" aria-label={words.close} onClick={close}><X size={20}/></button>
    </header>
    {book && <div className="poetry-progress">
      <span>{words.saved} · {number(book.poems.length)} / {number(book.total)}</span>
      {!page && question && <strong>{number(question.part)} / 2</strong>}
    </div>}
    {!book && pending && <p role="status">{words.loading}</p>}
    {book && <div aria-live="polite">
      {page ? <>
        {fan && result && <Sparks code="fan" key={result.page}/>}
        {result?.page && <p className="poetry-praise">{result.added ? words.added : words.again}</p>}
        <PoemPage poem={page} />
        {mode === 'book' ? <div className="poetry-pages">
          <button type="button" aria-label={words.previous} title={words.previous} disabled={!index} onClick={() => turnPage(-1)}><ChevronLeft/></button>
          <span>{number(index + 1)} / {number(book.poems.length)}</span>
          <button type="button" aria-label={words.next} title={words.next} disabled={index + 1 === book.poems.length} onClick={() => turnPage(1)}><ChevronRight/></button>
        </div> : <button className="primary-button" type="button" onClick={() => { setResult(undefined); play('page') }}>{words.continue}</button>}
      </> : mode !== 'book' && question ? <>
        <p className="poetry-praise">{question.hint ? words.wrong : question.first
          ? mode === 'verse' ? words.verseFirst : words.riddleFirst
          : mode === 'verse' ? words.verseIntro : words.riddleIntro}</p>
        {question.first && <small>{words.first} · {question.first[language]}</small>}
        <div className="poetry-prompt">
          <h3>{question.prompt[language]}</h3>
          {question.hint && <p>{words.hint} · {question.hint[language]}</p>}
        </div>
        <div className="poetry-choices" aria-busy={pending}>
          {question.choices.map((choice, i) =>
            <button key={i} type="button" disabled={pending || !!error}
              onClick={() => void load({ kind: mode, turn: question.turn, choice: i })}>
              <span aria-hidden="true">{'ABC'[i]}</span>{choice[language]}
            </button>)}
        </div>
      </> : <p className="poem-leaf">{words.empty}</p>}
    </div>}
    {error && <p role="alert" className="inline-error">{errorMessage(error.cause, language)}{' '}
      <button className="secondary-button" type="button" onClick={() => void load(refresh ? undefined : error.payload)}>
        {refresh ? words.refresh : copy.common.retry}
      </button>
    </p>}
  </dialog>
}

export default function Poetry({ fan }: { fan: boolean }) {
  const { language } = useLanguage()
  const words = poetryText[language]
  const [mode, setMode] = useState<Mode>()
  return <>
    <div className="poetry-topics" role="group" aria-label={words.topics}>
      {topics.map(topic => {
        const Icon = icons[topic]
        return <button key={topic} data-topic={topic} type="button" aria-haspopup="dialog" onClick={() => setMode(topic)}>
          <Icon size={15} aria-hidden="true" />{words[topic]}
        </button>
      })}
    </div>
    {mode && <PoetryDialog fan={fan} mode={mode} close={() => setMode(undefined)} />}
  </>
}
