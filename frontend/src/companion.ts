import { useEffect, useRef, useState } from 'react'
import { errorMessage, post, request, RequestError, type Character } from './api'
import type { Language } from './copy'
import type { PromiseKind } from './promiseCopy'

export interface Memory {
  kind: string
  key: string
  count: number
  first_at: string
  last_at: string
  label: string
}
export interface Greeting {
  kind: 'short' | 'warm' | 'scene' | 'miss' | 'reunion' | 'first'
  minutes_away: number
  delta_minutes: number | null
  promise?: PromiseKind
}
export interface LifeStatus {
  nickname: string
  autonomy: boolean
  greetings: boolean
  days: number
  categories: string[]
  stage: number
  first_tea_pending: boolean
  memories: Memory[]
  greeting?: Greeting | null
  promise?: { kind: PromiseKind; created_at: string } | null
}
export type Reply = 'busy' | 'home'
export interface Arrival { visit: string; greeting: Greeting }

// randomUUID is unavailable on a phone connected over plain LAN HTTP.
function visitId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  return Array.from(bytes, (n, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0')).join('')
}

export function useCompanion(character: Character | null, language: Language, isActive: () => boolean, seed?: LifeStatus) {
  const [status, setStatus] = useState<LifeStatus | undefined>(seed)
  const initial = useRef({ character, language })
  const [arrival, setArrival] = useState<Arrival>()
  const [failure, setFailure] = useState<unknown>()
  const [attempt, refresh] = useState(0)
  const current = useRef({ language })
  current.current = { language }
  const activeVisit = useRef('')
  const pendingNote = useRef<{ kind: PromiseKind; request_id: string }>()
  const revision = useRef(0)
  const retryVisit = useRef<() => void>()
  const initialized = !!character

  useEffect(() => {
    if (status?.promise || status?.greeting?.promise) pendingNote.current = undefined
  }, [status])

  // Polling character, changing languages or opening a still image is not a visit.
  useEffect(() => {
    if (!initialized || (seed && !attempt && initial.current.character === character && initial.current.language === language)) return
    const controller = new AbortController()
    const requestedAt = revision.current
    request<LifeStatus>('/life/status', { language, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted && requestedAt === revision.current) {
          setStatus(data)
          setFailure(undefined)
        }
      }).catch(error => { if (!controller.signal.aborted) setFailure(error) })
    return () => controller.abort()
  }, [character, language, initialized, attempt])

  useEffect(() => {
    if (!initialized) return
    let heartbeat: number | undefined
    function leave() {
      const visit = activeVisit.current
      window.clearInterval(heartbeat)
      retryVisit.current = undefined
      activeVisit.current = ''
      if (!visit || !isActive()) return
      void request('/life/visit', {
        method: 'POST', keepalive: true, language: current.current.language,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visit_id: visit, phase: 'leave' }),
      }).catch(() => {}) // The last foreground heartbeat is the fallback on abrupt exit.
    }
    function enter() {
      if (!isActive() || document.hidden || activeVisit.current) return
      setArrival(undefined)
      const visit = visitId()
      activeVisit.current = visit
      let accepted = false
      let entering = false
      async function beat() {
        if (!isActive() || entering || document.hidden || activeVisit.current !== visit) return
        entering = true
        const requested = current.current.language
        const requestedAt = revision.current
        try {
          const data = await post<LifeStatus & {visit_expired?: boolean}>('/life/visit',
            { visit_id: visit, phase: accepted ? 'stay' : 'enter' }, requested)
          if (activeVisit.current !== visit) return
          if (data.visit_expired) {
            // Start a new foreground interval. Never credit time spent disconnected.
            window.clearInterval(heartbeat)
            activeVisit.current = ''
            enter()
            return
          }
          if (requested === current.current.language && requestedAt === revision.current) {
            revision.current++
            setStatus(data)
          } else refresh(n => n + 1)
          if (!accepted && data.greetings && data.greeting) setArrival({ visit, greeting: data.greeting })
          accepted = true
          setFailure(undefined)
        } catch (error) {
          if (activeVisit.current === visit) setFailure(error)
        } finally { entering = false }
      }
      void beat()
      retryVisit.current = beat
      heartbeat = window.setInterval(beat, 30_000)
    }
    function visibility() { if (document.hidden) leave(); else enter() }
    function online() { retryVisit.current?.() }
    // Defer registration so the StrictMode setup/cleanup probe cannot consume a greeting.
    const timer = window.setTimeout(enter, 0)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', enter)
    window.addEventListener('online', online)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', enter)
      window.removeEventListener('online', online)
      leave()
    }
  }, [initialized, isActive])

  async function respond(choice: Reply) {
    const visit = activeVisit.current
    if (!isActive() || !visit || visit !== arrival?.visit) return false
    const requestedAt = revision.current
    const next = await post<LifeStatus>('/life/respond', { visit_id: visit, choice }, language)
    if (activeVisit.current !== visit) return false
    if (current.current.language === language && requestedAt === revision.current) {
      revision.current++
      setStatus(next)
    } else refresh(n => n + 1)
    return true
  }

  async function makePromise(kind: PromiseKind) {
    if (!isActive()) throw new DOMException('Game session is closed', 'AbortError')
    // Preserve the same key for a manual retry after a lost response.
    const note = pendingNote.current?.kind === kind ? pendingNote.current : { kind, request_id: visitId() }
    pendingNote.current = note
    try {
      const next = await post<LifeStatus>('/life/promise', note, language)
      if (!isActive()) return
      pendingNote.current = undefined
      revision.current++
      if (current.current.language === language) setStatus(next)
      else {
        setStatus(previous => previous && { ...previous, promise: next.promise })
        refresh(n => n + 1)
      }
    } catch (error) {
      if (error instanceof RequestError && error.status === 409) {
        pendingNote.current = undefined
        refresh(n => n + 1)
      }
      throw error
    }
  }

  return {
    status, arrival, respond, activeVisit, makePromise,
    error: failure ? errorMessage(failure, language) : '',
    retry: () => { refresh(n => n + 1); retryVisit.current?.() },
  }
}
