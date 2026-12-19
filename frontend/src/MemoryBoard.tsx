import { useEffect, useRef, useState } from 'react'
import { Check, Clock3, Flower2 } from 'lucide-react'
import { errorMessage, post, type OutfitId } from './api'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { arcadeCopy } from './gamesQuestsCopy'
import type { MemoryRound } from './gamesQuests'
import { CharacterArt } from './art/CharacterArt'
import { ItemArt } from './art/ItemArt'
import { Wisp } from './GhostCorner'
import { outfitArt } from './expansion'

function Picture({ code }: { code: string }) {
  if (code === 'wisp') return <Wisp />
  if (Object.hasOwn(outfitArt, code)) return <CharacterArt outfit={code as OutfitId} />
  return <ItemArt code={code} />
}

export default function MemoryBoard({ initial, onFinish, onExit, pending }: {
  initial: MemoryRound
  onFinish: () => void
  onExit: () => void
  pending: boolean
}) {
  const { language, copy, number } = useLanguage()
  const text = arcadeCopy[language]
  const { play } = useSound()
  const [round, setRound] = useState(initial)
  const [end, setEnd] = useState(() => performance.now() + initial.duration_seconds * 1000 - initial.elapsed_ms)
  const [now, setNow] = useState(() => performance.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ cause: unknown; index: number }>()
  const [hiddenTurn, setHiddenTurn] = useState(-1)
  const lock = useRef(false)
  const finish = useRef(onFinish)
  finish.current = onFinish
  const { cards, turn, showing, matched, finished } = round.memory
  const mismatch = showing.length === 2 && !matched.includes(showing[0])
  const comparing = mismatch && hiddenTurn !== turn
  const blocked = busy || comparing || finished || now >= end

  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 150)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!mismatch) return
    const timer = window.setTimeout(() => setHiddenTurn(turn), 950)
    return () => window.clearTimeout(timer)
  }, [turn, mismatch])
  const done = finished || now >= end + 100
  useEffect(() => {
    if (!done || busy || pending) return
    const timer = window.setTimeout(() => finish.current(), finished ? 650 : 0)
    return () => window.clearTimeout(timer)
  }, [done, finished, busy, pending])

  async function flip(index: number) {
    if (blocked || lock.current) return
    lock.current = true
    setBusy(true)
    setError(undefined)
    try {
      const next = await post<MemoryRound>('/games/flip', { round_id: round.round_id, index, turn }, language)
      setEnd(performance.now() + next.duration_seconds * 1000 - next.elapsed_ms)
      setRound(next)
      if (next.memory.matched.length > matched.length) play('hit', next.memory.matched.length / 2)
      else play('page')
    } catch (cause) {
      setError({ cause, index })
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return <>
    <div className="arcade-meters memory-meter">
      <span aria-label={text.clock}><Clock3 size={15}/>{copy.common.secondsShort(number(Math.max(0, Math.ceil((end - now) / 1000))))}</span>
      <span>{text.pairs} {number(matched.length / 2)} / {number(cards.length / 2)}</span>
      <span>{text.flip} {number(turn)} / 120</span>
    </div>
    <div className="memory-grid" aria-busy={busy}>
      {cards.map((face, index) => {
        const found = matched.includes(index)
        const visible = found || !mismatch || comparing ? face : null
        const name = visible?.name[language]
        const label = [text.card + ' ' + number(index + 1), name, found && text.matched].filter(Boolean).join(' · ')
        return <button key={index} className="memory-card" type="button" aria-label={label}
          aria-disabled={blocked || !!visible || !!error} data-visible={!!visible} data-matched={found}
          onClick={() => { if (!visible && !error) void flip(index) }}>
          <span aria-hidden="true">
            {visible ? <Picture code={visible.code} /> : <Flower2 size={26} />}
          </span>
          {found && <Check className="pair-mark" aria-hidden="true" size={15} />}
        </button>
      })}
    </div>
    <p className="arcade-reaction" role="status">
      {showing.length === 2 ? mismatch ? text.miss : text.match :
        showing.length ? cards[showing[0]]?.name[language] : text.games.memory.rules}
    </p>
    {error && <p className="inline-error" role="alert">{errorMessage(error.cause, language)}{' '}
      <button type="button" className="secondary-button" disabled={blocked} onClick={() => void flip(error.index)}>{copy.common.retry}</button>
    </p>}
    <button type="button" className="arcade-back" onClick={onExit} disabled={busy}>{text.backToGames}</button>
  </>
}
