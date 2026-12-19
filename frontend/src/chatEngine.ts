import type { CharacterPose } from './art/CharacterArt'
import { saveStorageKey } from './saveStorage.ts'

export type Emotion = 'calm' | 'happy' | 'warm' | 'sleepy' | 'shy'
export type Engine = 'local' | 'deepseek'
export type Availability = { available: boolean; remaining: number; limit: number }
export const poses: Record<Emotion, CharacterPose> = {
  calm: 'idle', happy: 'wave', warm: 'heart', sleepy: 'sleep', shy: 'shy',
}

export function preferAI(scope: string | null, value?: boolean) {
  try {
    const key = saveStorageKey('prefer-ai', scope)
    if (value !== undefined) sessionStorage.setItem(key, value ? 'yes' : 'no')
    return sessionStorage.getItem(key) === 'yes'
  } catch { return value ?? false }
}

export function engineBadge(prefer: boolean, status?: Availability, last?: Engine) {
  if (!prefer) return 'local'
  if (!status?.available || !status.remaining || last === 'local') return 'fallback'
  return 'deepseek'
}
