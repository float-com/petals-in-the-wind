import { useLayoutEffect, useRef, type RefObject } from 'react'
import { ChevronRight, Coffee, Flower2, Moon, Pause, Play } from 'lucide-react'
import { teaCopy, type TeaBeat, type TeaChoice } from './firstTea'
import { useLanguage } from './i18n'

type TeaPanelProps = {
  scene: RefObject<HTMLElement>
  beat: TeaBeat
  words: string
  ghost: string
  walking: boolean
  paused: boolean
  pause: (value: boolean) => void
  advance: (choice?: TeaChoice) => void
  skip: () => void
}

export function TeaPanel({ scene, beat, words, ghost, walking, paused, pause, advance, skip }: TeaPanelProps) {
  const { language } = useLanguage()
  const tea = teaCopy[language]
  const panel = useRef<HTMLElement>(null)
  const Icon = beat.mark === 'plum' ? Flower2 : beat.mark === 'moon' ? Moon : Coffee
  const PauseIcon = paused ? Play : Pause

  // Keep the conversation in view on short screens without moving the page
  // every time a line changes or covering any of the furniture.
  useLayoutEffect(() => {
    const element = panel.current
    if (!element) return
    const reveal = () => {
      const top = scene.current?.getBoundingClientRect().top
      const bottom = element.getBoundingClientRect().bottom
      if (top !== undefined && top < 0 && bottom - top + 24 <= window.innerHeight) {
        window.scrollBy({ top: top - 12, behavior: 'instant' })
      } else {
        element.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      }
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(element)
    window.addEventListener('resize', reveal)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', reveal)
    }
  }, [beat.answers, language, scene])

  return <section className="tea-panel" aria-label={tea.title} data-life-control ref={panel}>
    <div className="tea-heading">
      <span className="tea-seal" data-mark={beat.mark}><Icon size={18} aria-hidden="true" /></span>
      <h2>{tea.chapters[beat.part - 1]}</h2>
      <span className="tea-chapter">{beat.part} / 3</span>
      <button className="tea-skip" type="button" onClick={skip}>{tea.skip}</button>
    </div>
    <p className="tea-line" aria-live="polite" aria-atomic="true">{walking ? tea.walking : words}</p>
    <div className="tea-controls" role="group" aria-label={tea.chapters[beat.part - 1]}>
      {beat.answers ? beat.answers.map(({ id }) =>
        <button key={id} type="button" className="tea-answer" disabled={walking} data-answer={id} onClick={() => advance(id)}>
          {tea[id].replace('{ghost}', () => ghost)}
        </button>
      ) : <>
        <button type="button" className="tea-pause" onClick={() => pause(!paused)}>
          <PauseIcon size={15} aria-hidden="true" />{paused ? tea.resume : tea.pause}
        </button>
        <button type="button" className="tea-next" disabled={walking} onClick={() => advance()}>
          {beat.final ? tea.finish : tea.next}<ChevronRight size={17} aria-hidden="true" />
        </button>
      </>}
    </div>
  </section>
}
