import { useCallback, useEffect, useRef, useState } from 'react'
import { post, request } from './api'
import type { GameControls } from './App'
import type { Language } from './copy'
import { comboAt, nextHand, type GameAllowance, type GameResult, type GameRound, type GameSubmission, type GameType, type MemoryRound, type Move, type Series, type TimedGame } from './gamesQuests'
import type { Difficulty, RhythmRound } from './lanternPlay'
import { useLanguage } from './i18n'
import type { PlumRound } from './mergePlay'
import { useReconnect } from './useConnection'
import { requestId } from './requestId'
import { useSound } from './Sound'
import { canHit, recoverHits, storeHits } from './timedRound'

type Phase =
  | { step: 'choose'; game: 'rps' }
  | { step: 'counting'; game: 'rps'; submission: Extract<GameSubmission, { game_type: 'rps' }>; until: number }
  | { step: 'timed'; game: TimedGame; round: GameRound; started: number; hits: string[] }
  | { step: 'tune'; game: 'rhythm' }
  | { step: 'song'; game: 'rhythm'; round: RhythmRound; started: number }
  | { step: 'merge'; game: 'merge'; round: PlumRound }
  | { step: 'memory'; game: 'memory'; round: MemoryRound }
  | { step: 'settling'; game: GameType }
  | { step: 'failed'; game: GameType; submission: GameSubmission }
  | { step: 'result'; game: GameType; result: GameResult; language: Language }

export function useArcade(game: GameControls) {
  const { language } = useLanguage()
  const { play } = useSound()
  const lastScore = useRef<{ id: string; count: number }>()
  const [available, setAvailable] = useState<{ games: GameAllowance[]; measured: number } | null>(null)
  const [commandNotice, setCommandNotice] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const recheck = useCallback(() => setRefresh(value => value + 1), [])
  useReconnect(recheck)
  const [starting, setStarting] = useState<GameType | null>(null)
  const [phase, setPhase] = useState<Phase | null>(null)
  const [series, setSeries] = useState<Series>()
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
  const waiting = (available?.games ?? []).some(item => allowed(item.game_type).wait > 0)
  useEffect(() => {
    if (!clockRunning && !waiting) return
    const timer = window.setInterval(() => setNow(performance.now()), clockRunning ? 50 : 1000)
    return () => window.clearInterval(timer)
  }, [clockRunning, waiting])

  useEffect(() => {
    if (!phase) return
    active.current?.focus({ preventScroll: true })
    active.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [phase?.step])

  useEffect(() => {
    if (phase?.step !== 'timed') return
    const id = phase.round.round_id
    const count = phase.hits.length
    // Hydrating a resumed round should not replay the previous hits.
    if (lastScore.current?.id === id && count > lastScore.current.count) {
      play('hit', comboAt(phase.round, phase.hits, performance.now() - phase.started))
    }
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

  async function start(id: GameType, difficulty?: Difficulty) {
    const status = allowed(id)
    if (locked.current || !status.allowance?.remaining || status.wait) return
    setRoundError(null)
    setSeries(undefined)
    if (id === 'rhythm' && !difficulty) {
      setPhase({ step: 'tune', game: id })
      return
    }
    if (id === 'rps') {
      setPhase({ step: 'choose', game: id })
      return
    }
    locked.current = true
    setStarting(id)
    try {
      if (id === 'rhythm') {
        const round = await post<RhythmRound>('/games/start',
          { game_type: id, difficulty, request_id: requestId() }, requestLanguage.current)
        setPhase({ step: 'song', game: id, round, started: performance.now() - round.elapsed_ms })
        return
      }
      if (id === 'merge') {
        const round = await post<PlumRound>('/games/start', { game_type: id, request_id: requestId() }, requestLanguage.current)
        setPhase({ step: 'merge', game: id, round })
        return
      }
      if (id === 'memory') {
        const round = await post<MemoryRound>('/games/start', { game_type: id }, requestLanguage.current)
        setPhase({ step: 'memory', game: id, round })
        return
      }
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
      submission: { game_type: 'rps', move, request_id: requestId() },
      until: clicked + 3000,
    })
  }

  function hit(id: string) {
    const clicked = performance.now()
    setPhase(current => {
      if (current?.step !== 'timed' || !canHit(current.round, current.hits, id, clicked - current.started)) return current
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
        if ('hits' in submission) storeHits(submission.game_type, submission.round_id, [], game.saveScope)
        if (submission.game_type === 'rps' && series) setSeries(nextHand(series, result.outcome))
        setPhase({ step: 'result', game: submission.game_type, result, language: requested })
      } else {
        setPhase({ step: 'failed', game: submission.game_type, submission })
      }
    } finally {
      locked.current = false
      setAvailable(null)
      recheck()
    }
  }

  function exit() {
    setCommandNotice(false)
    setPhase(null)
    setSeries(undefined)
    setRoundError(null)
  }

  const inProgress = !!phase && (phase.step !== 'failed' && phase.step !== 'result')
  useEffect(() => {
    const shortcut = game.shortcut
    if (shortcut?.id !== 'rhythm' || !available || starting || !shortcut.take()) return
    if (phase?.step === 'tune' || phase?.step === 'song') {
      active.current?.scrollIntoView({ block: 'center' })
      return
    }
    if (!inProgress && allowed('rhythm').allowance?.remaining) {
      setCommandNotice(false)
      void start('rhythm')
    } else {
      setCommandNotice(true)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [game.shortcut, available, starting, inProgress])

  useEffect(() => {
    if (!inProgress && allowed('rhythm').allowance?.remaining) setCommandNotice(false)
  }, [inProgress, available])

  function retry() {
    setLoadError(null)
    recheck()
  }

  return {
    active, allowed, available, commandNotice, inProgress, loadError, now, phase, roundError, series, starting,
    choose, exit, hit, retry, settle, start,
    dismissNotice: () => setCommandNotice(false),
    nextMove: () => setPhase({ step: 'choose', game: 'rps' }),
    toggleSeries: () => setSeries(series ? undefined : { player: 0, opponent: 0 }),
  }
}
