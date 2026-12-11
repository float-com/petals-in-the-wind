import { translations, type Copy, type Language } from './copy'

export type Action = 'feed' | 'pet' | 'play' | 'rest'
export type OutfitId =
  | 'default' | 'pajamas' | 'gothic' | 'techwear'
  | 'reindeer' | 'jade' | 'detective' | 'sailor'
  | 'patisserie' | 'witch' | 'neon' | 'bunny'
export type BackgroundId = 'hall' | 'cyber' | 'greenhouse'

export interface Achievement {
  code: string
  name: string
  description?: string
  unlocked_at?: string | null
  reward?: number
}

export interface Atmosphere {
  period: 'morning' | 'afternoon' | 'evening' | 'late'
  season: 'spring' | 'summer' | 'autumn' | 'winter'
  weather: 'sun' | 'cloud' | 'rain' | 'snow' | 'petals'
  season_new: boolean
  season_token: string
  day: string
  anniversaries: string[]
  collected: number
  total: number
}
export interface Character {
  atmosphere: Atmosphere
  name: string
  level: number
  exp: number
  coins: number
  mood: number
  hunger: number
  energy: number
  intimacy: number
  outfit: OutfitId
  background: BackgroundId
  last_sign_in: string | null
  streak: number
  signed_in_today: boolean
  game_date: string
  cooldowns: Record<Action, number> & { chat?: number }
  achievements?: Achievement[]
  message?: string | null
}

export interface Outfit {
  id: OutfitId
  name: string
  description: string
  price: number
  level: number
  owned: boolean
}

export interface Background {
  id: BackgroundId
  name: string
  description: string
}

export interface DiaryEntry {
  date: string
  content: string
}

export interface DailyEvent {
  event_code: string
  title: string
  description: string
  choices: Array<{ id: string; label: string }>
  choice?: string | null
  result?: string | null
}

export interface ChatEntry {
  id: number | string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

interface ChatCompletion {
  text: string
  id: number
  created_at: string
  character: Character
}

type ErrorKey = keyof Copy['errors']

class RequestError extends Error {
  constructor(readonly key: ErrorKey, readonly localized?: { detail: string; language: Language }) {
    super(localized?.detail ?? key)
  }
}

async function ensureOk(response: Response, language: Language) {
  if (response.ok) return
  const body = await response.json().catch(() => null)
  const detail = body?.detail
  const message = typeof detail === 'string' ? detail : detail?.[0]?.msg ?? detail?.message
  throw new RequestError('request', typeof message === 'string' ? { detail: message, language } : undefined)
}

export async function request<T>(path: string, options: RequestInit & { language?: Language } = {}): Promise<T> {
  const { language = 'en', ...init } = options
  const headers = new Headers(options.headers)
  headers.set('Accept-Language', language)
  let response: Response
  try {
    response = await fetch('/api' + path, { ...init, headers })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new RequestError('connection')
  }
  await ensureOk(response, language)
  return response.json()
}

export function post<T>(path: string, payload?: unknown, language: Language = 'en'): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    language,
    ...(payload === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  })
}

export function sendChat(
  message: string,
  signal: AbortSignal,
  language: Language,
): Promise<ChatCompletion> {
  return request<ChatCompletion>('/chat/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
    signal,
    language,
  })
}

export function errorMessage(error: unknown, language: Language) {
  if (!(error instanceof RequestError)) return translations[language].errors.unexpected
  return error.localized?.language === language ? error.localized.detail : translations[language].errors[error.key]
}


