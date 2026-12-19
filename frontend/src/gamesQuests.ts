import type { PlumBoard } from './mergePlay'
import type { SongResult } from './lanternPlay'
import type { Character } from './api'
import type { Language } from './copy'

export type GameType = 'ghost' | 'rps' | 'blossom' | 'memory' | 'rhythm' | 'merge'
export type TimedGame = 'ghost' | 'blossom'
export type Move = 'rock' | 'paper' | 'scissors'
export type Outcome = 'win' | 'loss' | 'draw'

export interface GameAllowance {
  game_type: GameType
  remaining: number
  limit: number
  cooldown_seconds: number
}

export interface RoundTarget {
  id: string
  offset_ms: number
  duration_ms: number
  x: number
  y: number
}

export interface GameRound {
  round_id: string
  duration_seconds: number
  elapsed_ms: number
  targets: RoundTarget[]
}

export interface MemoryRound extends GameRound {
  memory: {
    cards: ({ code: string; name: Record<Language, string> } | null)[]
    turn: number
    matched: number[]
    showing: number[]
    finished: boolean
  }
}

export function comboAt(round: GameRound, hits: string[], elapsed: number) {
  let combo = 0
  for (const target of round.targets) {
    if (hits.includes(target.id)) combo++
    else if (elapsed >= target.offset_ms + target.duration_ms) combo = 0
    else break
  }
  return combo
}

export type Series = { player: number; opponent: number }

export function nextHand(series: Series, outcome: Outcome): Series {
  return { player: series.player + Number(outcome === 'win'), opponent: series.opponent + Number(outcome === 'loss') }
}

export type GameSubmission =
  | { game_type: TimedGame; round_id: string; hits: string[] }
  | { game_type: 'rhythm'; round_id: string }
  | { game_type: 'memory'; round_id: string }
  | { game_type: 'merge'; round_id: string; revision: number }
  | { game_type: 'rps'; move: Move; request_id: string }

export interface GameResult {
  game_type: GameType
  score: number
  best_combo: number
  grades?: SongResult | null
  merge?: PlumBoard | null
  coins_earned: number
  exp_earned: number
  hunger_earned: number
  outcome: Outcome
  move?: Move | null
  hutao_move?: Move | null
  message: string
  message_translations?: Record<Language, string>
  character: Character
}

export interface DailyQuest {
  code: string
  title: string
  goal: number
  progress: number
  completed: boolean
  claimed: boolean
  reward: number
}

export interface QuestsToday {
  date: string
  quests: DailyQuest[]
}
