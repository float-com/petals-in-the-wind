import { useSound } from './Sound'
import { preferAI, type Availability, type Engine } from './chatEngine'
import { requestId } from './requestId'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { request, sendChat, type ChatEntry } from './api'
import type { GameControls } from './App'
import { emptyHistory, historyPage, historyQuery, withTurn, type Direction } from './chatHistory'
import { useLanguage } from './i18n'

type Mark = { id: string; offset: number } | 'bottom'

function mark(view: HTMLDivElement): Mark | null {
  const edge = view.getBoundingClientRect().top
  for (const row of view.querySelectorAll<HTMLElement>('[data-message]')) {
    const rect = row.getBoundingClientRect()
    if (rect.bottom > edge) return { id: row.dataset.message!, offset: rect.top - edge }
  }
  return null
}

export function useConversation(game: GameControls, initialText: string) {
  const { language } = useLanguage()
  const { mixer, voice } = useSound()
  const mode = useRef(voice)
  mode.current = voice
  useEffect(() => () => mixer.speech.stop(), [mixer])
  const [prefer, setPrefer] = useState(() => preferAI(game.saveScope))
  const [last, setLast] = useState<Engine>()
  const [status, setStatus] = useState<Availability>()
  const lookup = useRef<AbortController>()
  const refresh = useCallback(() => {
    lookup.current?.abort()
    const controller = new AbortController()
    lookup.current = controller
    void request<Availability>('/chat/engine', { signal: controller.signal, language })
      .then(state => { if (!controller.signal.aborted) setStatus(state) })
      .catch(() => { if (!controller.signal.aborted) setStatus(undefined) })
  }, [language])
  useEffect(() => {
    refresh()
    window.addEventListener('online', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      lookup.current?.abort()
    }
  }, [refresh])
  function choose(next: boolean) {
    preferAI(game.saveScope, next)
    setPrefer(next)
    setLast(undefined)
  }
  const [draft, setDraft] = useState(initialText)
  const [feed, setFeed] = useState(emptyHistory)
  const [reading, setReading] = useState<Direction | null>('latest')
  const [outbox, setOutbox] = useState<ChatEntry>()
  const [error, setError] = useState<{ cause: unknown; retry?: Direction }>()
  const [away, setAway] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const active = useRef<AbortController>()
  const restore = useRef<Mark | null>(null)
  const atBottom = useRef(true)
  const cooldown = game.cooldown('chat')

  const measure = useCallback(() => {
    const view = scroll.current
    if (!view) return
    const gap = view.scrollHeight - view.scrollTop - view.clientHeight
    atBottom.current = gap <= 1
    setAway(gap > view.clientHeight / 2)
  }, [])

  // A wrapped topic, a taller draft or a shorter window changes the space
  // for history. Follow the newest message only if it was already in view.
  useLayoutEffect(() => {
    const view = scroll.current
    if (!view) return
    const observer = new ResizeObserver(() => {
      if (atBottom.current) view.scrollTop = view.scrollHeight
      measure()
    })
    observer.observe(view)
    return () => observer.disconnect()
  }, [measure])

  useLayoutEffect(() => {
    const view = scroll.current
    const point = restore.current
    restore.current = null
    if (!view || !point) return
    if (point === 'bottom') view.scrollTop = view.scrollHeight
    else {
      const row = view.querySelector<HTMLElement>('[data-message="' + point.id + '"]')
      if (row) view.scrollTop += row.getBoundingClientRect().top - view.getBoundingClientRect().top - point.offset
    }
    measure()
  }, [feed, outbox, measure])

  async function read(direction: Direction) {
    if (active.current) return
    const view = scroll.current
    const from = view?.scrollTop
    const bookmark = view && direction !== 'latest' ? mark(view) : 'bottom'
    const controller = new AbortController()
    active.current = controller
    setReading(direction)
    setError(undefined)
    try {
      const rows = await request<ChatEntry[]>(historyQuery(direction, feed), { signal: controller.signal, language })
      if (controller.signal.aborted) return
      // A translated loading label must not move the bookmark. If the player
      // scrolled while the page was arriving, preserve the new reading position.
      restore.current = view && direction !== 'latest' && view.scrollTop !== from ? mark(view) : bookmark
      setFeed(historyPage(feed, direction, rows))
    } catch (cause) {
      if (!controller.signal.aborted) setError({ cause, retry: direction })
    } finally {
      if (active.current === controller) {
        active.current = undefined
        setReading(null)
      }
    }
  }

  useEffect(() => {
    void read('latest')
    return () => {
      active.current?.abort()
      active.current = undefined
    }
  }, [])

  function jump() {
    if (feed.later) void read('latest')
    else if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }

  async function submit() {
    const text = draft.trim()
    if (!text || active.current || reading || cooldown || feed.later || error?.retry === 'latest') return
    const controller = new AbortController()
    active.current = controller
    setError(undefined)
    setDraft('')
    restore.current = 'bottom'
    const pending: ChatEntry = { id: 'outbox', role: 'user', content: text, created_at: new Date().toISOString() }
    setOutbox(pending)
    try {
      const done = await sendChat(text, controller.signal, language, { prefer_ai: prefer, request_id: requestId() })
      if (controller.signal.aborted) return
      const view = scroll.current
      restore.current = view && view.scrollHeight - view.scrollTop - view.clientHeight > 48 ? mark(view) : 'bottom'
      // Require the same opt-in both when the turn started and when it arrives.
      if (voice !== 'off' && voice === mode.current) {
        mixer.speech.speak({
          text: done.text, emotion: done.emotion,
          load: voice === 'server' ? async signal => {
            const audio = await request('/voice/' + done.id, {
              method: 'POST', language, signal, responseType: 'blob',
              headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ consent: true }),
            })
            if (audio.type !== 'audio/wav' || audio.size > 2097152) throw new Error('Voice unavailable')
            return audio.arrayBuffer()
          } : undefined,
        })
      }
      setLast(done.engine)
      if (prefer) refresh()
      setFeed(withTurn(feed, { ...pending, id: done.sent_id, created_at: done.created_at }, {
        id: done.id, engine: done.engine, emotion: done.emotion, role: 'assistant', content: done.text, created_at: done.created_at, cue: done.cue,
      }))
      // The reply itself is feedback. Keep earned badges, skip the generic toast.
      game.accept({ ...done.character, message: null }, language)
    } catch (cause) {
      if (controller.signal.aborted) return
      setError({ cause })
      // A lost response can still have committed. Never resend automatically.
      let saved = false
      try {
        const rows = await request<ChatEntry[]>(historyQuery('latest', feed), { signal: controller.signal, language })
        if (controller.signal.aborted) return
        const prior = Number(feed.items.at(-1)?.id ?? 0)
        saved = rows.some(row => row.role === 'user' && row.content === text && Number(row.id) > prior)
        restore.current = 'bottom'
        setFeed(historyPage(feed, 'latest', rows))
      } catch { /* Keep this window intact while offline. */ }
      if (saved) setError(undefined)
      else if (!controller.signal.aborted) setDraft(value => value || text)
    } finally {
      if (active.current === controller) {
        active.current = undefined
        setOutbox(undefined)
        input.current?.focus({ preventScroll: true })
      }
    }
  }
  return { engine: { prefer, choose, last, status, refresh }, draft, setDraft, feed, reading, outbox, error, away, scroll, input, cooldown, read, jump, measure, submit }
}
