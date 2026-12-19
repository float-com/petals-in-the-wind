import { disconnected, temporaryFailure } from './connectivity.ts'
import { translations, type Copy, type Language } from './copy.ts'

export type Action = 'feed' | 'pet' | 'play' | 'rest'
export type OutfitId =
  | 'default' | 'pajamas' | 'gothic' | 'techwear'
  | 'reindeer' | 'jade' | 'detective' | 'sailor'
  | 'patisserie' | 'witch' | 'neon' | 'bunny'
export type BackgroundId = 'hall' | 'cyber' | 'greenhouse' | 'bamboo' | 'harbor' | 'snow_lodge'

export interface Achievement {
  secret?: boolean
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
  keepsakes?: {
    unlocked: Atmosphere['season'][]
    ornament: Atmosphere['season'] | ''
    forecast: Atmosphere['weather'] | null
    fortune: number | null
    gift: number
    claimed: boolean
    scene: string | null
  }
}
export interface Character {
  curios?: import('./curios').Cabinet
  style?: import('./adornments').Style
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
  timezone?: string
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
  activities: string[]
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
  emotion?: import('./chatEngine').Emotion | null
  engine?: import('./chatEngine').Engine | null
  id: number | string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  cue?: 'follow' | 'choose' | 'quiet' | null
}

interface ChatCompletion {
  emotion: import('./chatEngine').Emotion
  engine: import('./chatEngine').Engine
  text: string
  id: number
  sent_id: number
  cue: ChatEntry['cue']
  created_at: string
  character: Character
}

type ErrorKey = keyof Copy['errors']

export class RequestError extends Error {
  readonly key: ErrorKey
  readonly localized?: { detail: string; language: Language }
  readonly status?: number

  constructor(key: ErrorKey, localized?: { detail: string; language: Language }, status?: number) {
    super(localized?.detail ?? key)
    this.key = key
    this.localized = localized
    this.status = status
  }
}

async function ensureOk(response: Response, language: Language) {
  if (response.ok) return
  const body = await response.json().catch(() => null)
  const detail = body?.detail
  const message = typeof detail === 'string' ? detail : detail?.[0]?.msg ?? detail?.message
  throw new RequestError('request', typeof message === 'string' ? { detail: message, language } : undefined, response.status)
}

let gameSession: {
  controller: AbortController
  saveScope: string | null
  onUnauthorized: () => void
} | null = null

export function closeGameSession() {
  gameSession?.controller.abort()
  gameSession = null
}

export function openGameSession(saveScope: string | null, onUnauthorized: () => void) {
  closeGameSession()
  const controller = new AbortController()
  gameSession = { controller, saveScope, onUnauthorized }
  return () => !controller.signal.aborted
}

// Only retry a lost acknowledgement if the server can recognize this exact write.
function mayReplay(path: string, init: RequestInit) {
  if (init.method !== 'POST' || typeof init.body !== 'string') return false
  if (!['/curios', '/outfits/adorn', '/shop/buy', '/shop/use', '/ghost/feed', '/games/merge'].includes(path)) return false
  try {
    const body = JSON.parse(init.body)
    if (path === '/games/merge') return !!body?.round_id && Number.isSafeInteger(body.revision) && body.revision >= 0
    return typeof body?.request_id === 'string' && !!body.request_id.trim()
  } catch {
    return false
  }
}

type RequestOptions = RequestInit & { language?: Language }
export function request(path: string, options: RequestOptions & { responseType: 'blob' }): Promise<Blob>
export function request<T>(path: string, options?: RequestOptions): Promise<T>
export async function request<T>(path: string, options: RequestOptions & { responseType?: 'blob' } = {}): Promise<T | Blob> {
  const { language = 'en', responseType, ...init } = options
  const headers = new Headers(options.headers)
  headers.set('Accept-Language', language)
  const isAuth = path.startsWith('/auth/')
  const session = isAuth ? null : gameSession
  if (!isAuth && !session) throw new DOMException('Game session is closed', 'AbortError')
  if (session?.saveScope) headers.set('X-Hutao-Player', session.saveScope)
  else if (path !== '/auth/logout') headers.delete('X-Hutao-Player')
  const sessionSignal = session?.controller.signal
  const signals = [sessionSignal, options.signal].filter((s): s is AbortSignal => !!s)
  const signal = typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.any([...signals, AbortSignal.timeout(path.startsWith('/save/') ? 180000 : 30000)])
    : sessionSignal ?? options.signal
  options.signal?.throwIfAborted()
  try {
    const send = () => fetch('/api' + path, { ...init, headers, signal })
    let response: Response
    try {
      response = await send()
    } catch (error) {
      // Replay the exact receipt once if the connection dropped before acknowledgment.
      if (!(error instanceof TypeError) || signal?.aborted || options.signal?.aborted || !mayReplay(path, init)) throw error
      response = await send()
    }
    options.signal?.throwIfAborted()
    signal?.throwIfAborted()
    if (response.status === 401) session?.onUnauthorized()
    await ensureOk(response, language)
    const result = responseType === 'blob' ? await response.blob() : await response.json()
    options.signal?.throwIfAborted()
    signal?.throwIfAborted()
    return result
  } catch (error) {
    if (sessionSignal?.aborted || options.signal?.aborted) throw error
    if (error instanceof RequestError && !temporaryFailure(error.status)) throw error
    if (!isAuth) window.dispatchEvent(new Event(disconnected))
    throw new RequestError('connection')
  }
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
  options?: { prefer_ai: boolean; request_id: string },
): Promise<ChatCompletion> {
  return request<ChatCompletion>('/chat/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, ...options }),
    signal,
    language,
  })
}

export function errorMessage(error: unknown, language: Language) {
  if (!(error instanceof RequestError)) return translations[language].errors.unexpected
  return error.localized?.language === language ? error.localized.detail : translations[language].errors[error.key]
}


