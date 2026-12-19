import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Clock3, Coins, Flower2, Gamepad2, Gem, Ghost, Hand, Scissors, Sparkles, Star } from 'lucide-react'
import type { GameControls } from './App'
import { errorMessage, post, request } from './api'
import { backgrounds, CharacterArt } from './art/CharacterArt'
import type { Language } from './copy'
import type { GameAllowance, GameResult, GameRound, GameSubmission, GameType, Move, TimedGame } from './gamesQuests'
import { arcadeCopy } from './gamesQuestsCopy'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { saveStorageKey } from './saveStorage'
import './games-quests.css'

const gameIcons = { ghost: Ghost, rps: Gamepad2, blossom: Flower2 }
const moveIcons = { rock: Gem, paper: Hand, scissors: Scissors }
const games: GameType[] = ['ghost', 'rps', 'blossom']
const moves: Move[] = ['rock', 'paper', 'scissors']

type Phase =
  | { step: 'choose'; game: 'rps' }
  | { step: 'counting'; game: 'rps'; submission: Extract<GameSubmission, { game_type: 'rps' }>; until: number }
  | { step: 'timed'; game: TimedGame; round: GameRound; started: number; hits: string[] }
  | { step: 'settling'; game: GameType }
  | { step: 'failed'; game: GameType; submission: GameSubmission }
  | { step: 'result'; game: GameType; result: GameResult; language: Language }

function recoverHits(kind: TimedGame, round: GameRound, scope: string | null): string[] {
  try {
    const stored = JSON.parse(sessionStorage.getItem(saveStorageKey('round.' + kind, scope)) || 'null')
    if (stored?.roundId !== round.round_id || !Array.isArray(stored.hits)) return []
    const known = new Set(round.targets.map(target => target.id))
    const hits: unknown[] = stored.hits
    return [...new Set(hits.filter((id): id is string => typeof id === 'string' && known.has(id)))]
  } catch {
    return []
  }
}

function storeHits(kind: TimedGame, roundId: string, hits: string[], scope: string | null) {
  try {
    const key = saveStorageKey('round.' + kind, scope)
    sessionStorage.setItem(key, JSON.stringify({ roundId, hits }))
  } catch {
    // A browser with storage disabled can still play a round.
  }
}

function playRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

export default function Games({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const { play } = useSound()
  const lastScore = useRef<{ id: string; count: number }>()
  const text = arcadeCopy[language]
  const [available, setAvailable] = useState<{ games: GameAllowance[]; measured: number } | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [starting, setStarting] = useState<GameType | null>(null)
  const [phase, setPhase] = useState<Phase | null>(null)
  const [now, setNow] = useState(() => performance.now())
  const [loadError, setLoadError] = useState<{ cause: unknown } | null>(null)
  const [roundError, setRoundError] = useState<{ cause: unknown } | null>(null)
  const locked = useRef(false)
  const active = useRef<HTMLDivElement>(null)
  const requestLanguage = useRef(language)
  requestLanguage.current = language

  useEffect(() => {
    const controller = new AbortController()
    request<{ games: GameAllowance[] }>('/games/today', { signal: controller.signal, language })
      .then(value => {
        if (controller.signal.aborted) return
        const measured = performance.now()
        setAvailable({ games: value.games, measured })
        setNow(measured)
        setLoadError(null)
      })
      .catch(cause => { if (!controller.signal.aborted) setLoadError({ cause }) })
    return () => controller.abort()
  }, [game.character?.game_date, language, refresh])

  const clockRunning = phase?.step === 'timed' || phase?.step === 'counting'
  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), clockRunning ? 50 : 1000)
    return () => window.clearInterval(timer)
  }, [clockRunning])

  useEffect(() => {
    if (phase) active.current?.focus()
  }, [phase?.step])

  useEffect(() => {
    if (phase?.step !== 'timed') return
    const id = phase.round.round_id
    const count = phase.hits.length
    // Hydrating a resumed round should not replay the previous hits.
    if (lastScore.current?.id === id && count > lastScore.current.count) play('hit', count)
    lastScore.current = { id, count }
    storeHits(phase.game, id, phase.hits, game.saveScope)
  }, [phase, game.saveScope, play])

  const timerExpired = phase?.step === 'timed'
    ? now >= phase.started + phase.round.duration_seconds * 1000 + 75
    : phase?.step === 'counting' && now >= phase.until

  useEffect(() => {
    if (!timerExpired || !phase || game.pending) return
    if (phase.step === 'counting') {
      void settle(phase.submission)
    } else if (phase.step === 'timed') {
      void settle({ game_type: phase.game, round_id: phase.round.round_id, hits: phase.hits })
    }
  }, [timerExpired, phase, game.pending])

  function allowed(id: GameType) {
    const allowance = available?.games.find(item => item.game_type === id)
    const elapsed = available ? Math.floor(Math.max(0, now - available.measured) / 1000) : 0
    return { allowance, wait: allowance ? Math.max(0, allowance.cooldown_seconds - elapsed) : 0 }
  }

  function shortTime(seconds: number) {
    const zero = number(0)
    return number(Math.floor(seconds / 60)).padStart(2, zero) + ':' + number(seconds % 60).padStart(2, zero)
  }

  async function start(id: GameType) {
    const status = allowed(id)
    if (locked.current || !status.allowance?.remaining || status.wait) return
    setRoundError(null)
    if (id === 'rps') {
      setPhase({ step: 'choose', game: id })
      return
    }
    locked.current = true
    setStarting(id)
    try {
      const round = await post<GameRound>('/games/start', { game_type: id }, requestLanguage.current)
      const received = performance.now()
      setNow(received)
      setPhase({ step: 'timed', game: id, round, started: received - round.elapsed_ms, hits: recoverHits(id, round, game.saveScope) })
    } catch (cause) {
      setRoundError({ cause })
      setRefresh(value => value + 1)
    } finally {
      locked.current = false
      setStarting(null)
    }
  }

  function choose(move: Move) {
    const clicked = performance.now()
    setNow(clicked)
    setPhase({
      step: 'counting',
      game: 'rps',
      submission: { game_type: 'rps', move, request_id: playRequestId() },
      until: clicked + 3000,
    })
  }

  function hit(id: string) {
    const clicked = performance.now()
    setPhase(current => {
      if (current?.step !== 'timed' || current.hits.includes(id)) return current
      const target = current.round.targets.find(item => item.id === id)
      const elapsed = clicked - current.started
      if (!target || elapsed < target.offset_ms || elapsed >= target.offset_ms + target.duration_ms || elapsed >= current.round.duration_seconds * 1000) return current
      return { ...current, hits: [...current.hits, id] }
    })
  }

  async function settle(submission: GameSubmission) {
    if (locked.current || game.pending) return
    locked.current = true
    setRoundError(null)
    setPhase({ step: 'settling', game: submission.game_type })
    const requested = requestLanguage.current
    try {
      const result = await game.mutateWithResult<GameResult>('/games/play', submission)
      if (result) {
        if ('round_id' in submission) storeHits(submission.game_type, submission.round_id, [], game.saveScope)
        setPhase({ step: 'result', game: submission.game_type, result, language: requested })
      } else {
        setPhase({ step: 'failed', game: submission.game_type, submission })
      }
    } finally {
      locked.current = false
      setAvailable(null)
      setRefresh(value => value + 1)
    }
  }

  function exit() {
    setPhase(null)
    setRoundError(null)
  }

  const inProgress = !!phase && (phase.step !== 'failed' && phase.step !== 'result')
  const activeGame = phase ? text.games[phase.game] : null
  const scene = game.character?.background || 'hall'

  return (
    <>
      <div className="room-heading">
        <div><h1>{text.title}<span className="heading-flower" aria-hidden="true">✦</span></h1><p>{text.subtitle}</p></div>
      </div>
      {loadError && <div className="arcade-error surface"><p className="inline-error" role="alert">{errorMessage(loadError.cause, language)}</p><button className="secondary-button" type="button" onClick={() => { setLoadError(null); setRefresh(value => value + 1) }}>{copy.common.retry}</button></div>}
      {phase && activeGame && (
        <section className={'surface arcade-play arcade-' + phase.game} aria-labelledby="arcade-active" ref={active} tabIndex={-1}>
          <header className="arcade-play-header">
            <h2 id="arcade-active">{activeGame.name}</h2>
            {phase.step === 'timed' && <div className="arcade-meters">
              <span aria-label={text.clock}><Clock3 size={15} aria-hidden="true" />{shortTime(Math.max(0, Math.ceil((phase.round.duration_seconds * 1000 - now + phase.started) / 1000)))}</span>
              <span><Star size={15} aria-hidden="true" />{phase.game === 'ghost' ? text.score : text.points} {number(phase.hits.length)}</span>
            </div>}
          </header>
          {phase.step === 'timed' && (
            <TimedArena round={phase.round} now={now} started={phase.started} targetLabel={text.target[phase.game]} scene={backgrounds[scene]} gameType={phase.game} hits={phase.hits} hit={hit} />
          )}
          {phase.step === 'timed' && <p className="arcade-reaction" aria-live="polite">
            {phase.hits.length ? text.hitLines[phase.game][(phase.hits.length - 1) % text.hitLines[phase.game].length] : text.liveHint[phase.game]}
          </p>}
          {phase.step === 'choose' && <div className="arcade-rps">
            <CharacterArt outfit={game.character?.outfit} pose="wave" className="arcade-hutao" />
            <p>{text.movesPrompt}</p>
            <div className="arcade-moves">{moves.map(move => {
              const Icon = moveIcons[move]
              return <button key={move} type="button" className="secondary-button arcade-move" onClick={() => choose(move)}><Icon size={26} aria-hidden="true" /><span>{text.moves[move]}</span></button>
            })}</div>
            <button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button>
          </div>}
          {phase.step === 'counting' && <div className="arcade-rps">
            <CharacterArt outfit={game.character?.outfit} pose="wave" className="arcade-hutao" />
            <strong className="arcade-countdown">{number(Math.max(1, Math.ceil((phase.until - now) / 1000)))}</strong>
            <p>{text.counting}</p>
          </div>}
          {phase.step === 'settling' && <p className="empty-state" role="status">{text.settling}</p>}
          {phase.step === 'failed' && <div className="arcade-error"><p className="inline-error" role="alert">{text.settlementFailed}</p><button type="button" className="primary-button" disabled={!!game.pending} onClick={() => void settle(phase.submission)}>{copy.common.retry}</button><button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button></div>}
          {phase.step === 'result' && <div className="arcade-result">
            <div>
              <span className="arcade-result-caption">{text.result}</span>
              <h3>{text.outcomes[phase.result.outcome]}</h3>
              <p>{phase.result.message_translations?.[language] ?? (phase.language === language ? phase.result.message : text.reply[phase.result.outcome])}</p>
              {phase.result.move && phase.result.hutao_move ? (
                <div className="arcade-result-moves">
                  <MoveResult move={phase.result.move} label={text.yourMove} name={text.moves[phase.result.move]} />
                  <MoveResult move={phase.result.hutao_move} label={text.herMove} name={text.moves[phase.result.hutao_move]} />
                </div>
              ) : <p className="arcade-result-points">{text.points} <strong>{number(phase.result.score)}</strong></p>}
              <dl className="arcade-rewards">
                <div><dt><Coins size={16} aria-hidden="true" />{text.coins}</dt><dd>+{number(phase.result.coins_earned)}</dd></div>
                <div><dt><Sparkles size={16} aria-hidden="true" />{text.exp}</dt><dd>+{number(phase.result.exp_earned)}</dd></div>
                {phase.game === 'blossom' && <div><dt><Flower2 size={16} aria-hidden="true" />{text.fullness}</dt><dd>+{number(phase.result.hunger_earned)}</dd></div>}
              </dl>
              <button type="button" className="primary-button" disabled={!!starting || !allowed(phase.game).allowance?.remaining || !!allowed(phase.game).wait} onClick={() => void start(phase.game)}>{starting ? text.starting : text.playAgain}</button>
              <button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button>
            </div>
            <CharacterArt outfit={game.character?.outfit} pose={phase.result.outcome === 'win' ? 'heart' : 'shy'} className="arcade-hutao" />
          </div>}
          {phase.step === 'result' && roundError && <p className="inline-error" role="alert">{errorMessage(roundError.cause, language)}</p>}
        </section>
      )}
      {!phase && roundError && <p className="inline-error" role="alert">{errorMessage(roundError.cause, language)}</p>}
      {(!available && !loadError) && <p className="empty-state" role="status">{text.loading}</p>}
      <div className="arcade-card-grid">
        {games.map(id => {
          const Icon = gameIcons[id]
          const { allowance, wait } = allowed(id)
          return <article key={id} className={'surface arcade-card arcade-' + id}>
            <span className="arcade-emblem" aria-hidden="true"><Icon size={27} /></span>
            <h2>{text.games[id].name}</h2>
            <p>{text.games[id].rules}</p>
            <p className="arcade-points">{text.games[id].points}</p>
            <footer>
              <div>
                {allowance && <small>{text.left(number(allowance.remaining), number(allowance.limit))}</small>}
                {allowance && !allowance.remaining ? <small>{text.usedUp}</small> : wait ? <small>{text.wait(shortTime(wait))}</small> : null}
              </div>
              <button type="button" className="primary-button" disabled={!!starting || inProgress || !allowance?.remaining || !!wait} onClick={() => void start(id)}>{starting === id ? text.starting : text.start}</button>
            </footer>
          </article>
        })}
      </div>
    </>
  )
}

function MoveResult({ move, label, name }: { move: Move; label: string; name: string }) {
  const Icon = moveIcons[move]
  return <div><Icon size={21} aria-hidden="true" /><span>{label} <strong>{name}</strong></span></div>
}

function TimedArena({ round, now, started, targetLabel, scene, gameType, hits, hit }: {
  round: GameRound
  now: number
  started: number
  targetLabel: string
  scene: string
  gameType: TimedGame
  hits: string[]
  hit: (id: string) => void
}) {
  const elapsed = Math.max(0, now - started)
  const Icon = gameIcons[gameType]
  return <div className="arcade-arena" style={{ backgroundImage: 'url(' + scene + ')' }}>
    {elapsed < round.duration_seconds * 1000 && round.targets
      .filter(target => elapsed >= target.offset_ms && elapsed < target.offset_ms + target.duration_ms && !hits.includes(target.id))
      .map(target => (
        <button
          key={target.id}
          type="button"
          className="arcade-target"
          aria-label={targetLabel}
          style={{
            left: target.x + '%',
            top: target.y + '%',
            '--target-life': target.duration_ms + 'ms',
          } as CSSProperties}
          onClick={() => hit(target.id)}
        >
          <Icon size={28} aria-hidden="true" />
        </button>
      ))}
  </div>
}
