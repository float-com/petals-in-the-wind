import type { Character } from './api'
import type { Language } from './copy'

export type GameType = 'ghost' | 'rps' | 'blossom'
export type TimedGame = Exclude<GameType, 'rps'>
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

export type GameSubmission =
  | { game_type: TimedGame; round_id: string; hits: string[] }
  | { game_type: 'rps'; move: Move; request_id: string }

export interface GameResult {
  game_type: GameType
  score: number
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
