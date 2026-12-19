import { Flower2, MoonStar } from 'lucide-react'
import type { Reply } from './companion'
import { useLanguage } from './i18n'
import { sceneCopy, type AnswerState } from './useRoomLife'

export function LifeAnswers({ answer, state }: { answer: (choice: Reply) => void; state?: AnswerState }) {
  const words = sceneCopy[useLanguage().language]
  if (state) return <div className="life-answers" data-life-control aria-live="polite">
    <button disabled={!state.failed} onClick={() => answer(state.choice)}>
      {state.failed ? words.retry : words.saving}
    </button>
  </div>
  return <div className="life-answers" data-life-control>
    <button onClick={() => answer('home')}><Flower2 size={15} />{words.home}</button>
    <button onClick={() => answer('busy')}><MoonStar size={15} />{words.busy}</button>
  </div>
}
