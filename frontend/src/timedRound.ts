import type { GameRound, TimedGame } from './gamesQuests'
import { saveStorageKey } from './saveStorage.ts'

export function recoverHits(kind: TimedGame, round: GameRound, scope: string | null): string[] {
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

export function storeHits(kind: TimedGame, roundId: string, hits: string[], scope: string | null) {
  try {
    const key = saveStorageKey('round.' + kind, scope)
    sessionStorage.setItem(key, JSON.stringify({ roundId, hits }))
  } catch {
    // A browser with storage disabled can still play a round.
  }
}

export function canHit(round: GameRound, hits: string[], id: string, elapsed: number) {
  const target = round.targets.find(item => item.id === id)
  return !!target && !hits.includes(id) && elapsed >= target.offset_ms &&
    elapsed < target.offset_ms + target.duration_ms && elapsed < round.duration_seconds * 1000
}
