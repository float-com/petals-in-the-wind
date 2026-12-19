import { useEffect, useRef, useState } from 'react'
import { Calendar, Check, ChevronRight, ClipboardList, Coins, Gift } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import { type Character, errorMessage, request } from './api'
import type { Language } from './copy'
import type { QuestsToday } from './gamesQuests'
import { questLinks } from './questLinks'
import { arcadeCopy } from './gamesQuestsCopy'
import { useLanguage } from './i18n'
import './games-quests.css'

interface QuestView {
  language: Language
  data?: QuestsToday
  error?: { cause: unknown }
}

function useQuests(character: Character | null) {
  const { language } = useLanguage()
  const [view, setView] = useState<QuestView | null>(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    request<QuestsToday>('/quests/today', { signal: controller.signal, language })
      .then(data => { if (!controller.signal.aborted) setView({ data, language }) })
      .catch(cause => { if (!controller.signal.aborted) setView({ error: { cause }, language }) })
    return () => controller.abort()
  }, [language, character, refresh])

  function markClaimed(code: string, today: string) {
    setView(current => {
      if (today !== current?.data?.date) return current
      return { ...current, data: { ...current.data, quests: current.data.quests.map(quest => quest.code === code ? { ...quest, claimed: true } : quest) } }
    })
  }

  return {
    view: view?.language === language ? view : null,
    markClaimed,
    retry: () => setRefresh(value => value + 1),
  }
}

export function QuestSummary({ game }: { game: GameControls }) {
  const { language, number } = useLanguage()
  const { view } = useQuests(game.character)
  const text = arcadeCopy[language]
  const quests = view?.data?.quests
  const complete = quests?.filter(quest => quest.completed).length ?? 0

  return (
    <Link className="surface quest-summary" to="/quests">
      <span className="arcade-emblem" aria-hidden="true"><ClipboardList size={21} /></span>
      <span className="quest-summary-text">
        <strong>{text.questTitle}</strong>
        {quests && <small>{text.questSummary(number(complete), number(quests.length))}</small>}
      </span>
      <ChevronRight size={19} aria-hidden="true" />
    </Link>
  )
}

export default function Quests({ game }: { game: GameControls }) {
  const { copy, language, number, date } = useLanguage()
  const text = arcadeCopy[language]
  const quests = useQuests(game.character)
  const [claiming, setClaiming] = useState<string | null>(null)
  const claimPending = useRef(false)
  const today = quests.view?.data
  const complete = today?.quests.filter(quest => quest.completed).length ?? 0

  async function claim(code: string) {
    if (claimPending.current || game.pending || !today) return
    claimPending.current = true
    setClaiming(code)
    try {
      const result = await game.mutateWithResult<{ character: Character }>('/quests/claim', { code, date: today.date })
      if (result) quests.markClaimed(code, result.character.game_date)
      else quests.retry()
    } finally {
      claimPending.current = false
      setClaiming(null)
    }
  }

  return (
    <>
      <div className="room-heading">
        <div><h1>{text.questTitle}<span className="heading-flower" aria-hidden="true">✦</span></h1><p>{text.questIntro}</p></div>
      </div>
      {quests.view?.error && <div className="arcade-error surface"><p className="inline-error" role="alert">{errorMessage(quests.view.error.cause, language)}</p><button type="button" className="secondary-button" onClick={quests.retry}>{copy.common.retry}</button></div>}
      {!quests.view && <p className="surface empty-state" role="status">{text.questLoading}</p>}
      {today && <section className="quest-list" aria-label={text.questTitle}>
        <header className="quest-list-heading">
          <time dateTime={today.date}><Calendar size={17} aria-hidden="true" />{date(today.date)}</time>
          <span>{text.questSummary(number(complete), number(today.quests.length))}</span>
        </header>
        {today.quests.map(quest => (
          <article className={'surface quest-row' + (quest.claimed ? ' quest-row-claimed' : '')} key={quest.code} data-quest={quest.code}>
            <span className="arcade-emblem" aria-hidden="true">{quest.claimed ? <Check size={23} /> : <Gift size={23} />}</span>
            <div className="quest-detail">
              <h2>{quest.title}</h2>
              <div className="quest-detail-progress">
                <div className="quest-progress-rail" role="progressbar" aria-label={quest.title} aria-valuemin={0} aria-valuemax={quest.goal} aria-valuenow={Math.min(quest.progress, quest.goal)}><div style={{ width: Math.min(100, quest.progress / quest.goal * 100) + '%' }} /></div>
                <span>{text.questProgress(number(Math.min(quest.progress, quest.goal)), number(quest.goal))}</span>
              </div>
            </div>
            <span className="quest-reward" aria-label={copy.common.coinAmount(number(quest.reward), quest.reward === 1)}><Coins size={17} aria-hidden="true" />+{number(quest.reward)}</span>
            {quest.claimed ? <span className="quest-claimed"><Check size={16} aria-hidden="true"/>{text.questClaimed}</span>
              : quest.completed
                ? <button type="button" className="primary-button" disabled={!!claiming || !!game.pending} onClick={() => void claim(quest.code)}>
                  {claiming === quest.code ? text.questClaiming : text.questClaim}
                </button>
                : questLinks[quest.code]
                  ? <Link className="quest-next secondary-button" to={questLinks[quest.code]} aria-label={text.questGo + ' · ' + quest.title}>
                    {text.questGo}<ChevronRight size={15} aria-hidden="true"/>
                  </Link>
                  : <span>{text.questInProgress}</span>}
          </article>
        ))}
      </section>}
    </>
  )
}
