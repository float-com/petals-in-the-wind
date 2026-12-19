import type { GameRound } from './gamesQuests'
import type { Song } from './lanternScore'

export type Difficulty = 'calm' | 'flurry'
export type Grade = 'perfect' | 'good' | 'miss'
export type SongResult = Record<Grade, number> & { difficulty: Difficulty; combo: number }

export type Chart = Song & {
  difficulty: Difficulty
  perfect_ms: number
  good_ms: number
  grades: Partial<Record<number, Grade>>
}
export type RhythmRound = GameRound & { chart: Chart }
export const keys = ['D', 'F', 'J', 'K']

// Windows in the server chart never overlap. Don't let mashing multiple lanes
// rescue a missed note, even while its receipt is still in flight.
export function judge(chart: Chart, grades: Chart['grades'], lane: number, offset: number) {
  const index = chart.notes.findIndex(note => Math.abs(note.at - offset) <= chart.good_ms)
  if (index < 0 || grades[index]) return
  const note = chart.notes[index]
  const grade: Grade = lane !== note.lane ? 'miss' :
    Math.abs(note.at - offset) <= chart.perfect_ms ? 'perfect' : 'good'
  return { index, grade }
}

export function statusAt(chart: Chart, grades: Chart['grades'], elapsed: number) {
  let combo = 0
  let grade: Grade | undefined
  let done = 0
  for (let i = 0; i < chart.notes.length; i++) {
    if (!grades[i] && elapsed <= chart.notes[i].at + chart.good_ms) break
    grade = grades[i] ?? 'miss'
    combo = grade === 'miss' ? 0 : combo + 1
    done++
  }
  return { grade, combo, done }
}
