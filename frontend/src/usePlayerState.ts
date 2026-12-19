import { useCallback, useEffect, useRef, useState } from 'react'
import { type Achievement, type Character, type DailyEvent, post, request } from './api'
import { useLighting } from './Appearance'
import type { Shortcut } from './commands'
import type { Language } from './copy'
import { reconnected } from './connectivity'
import { useLanguage } from './i18n'
import type { RoomBootstrap } from './Room'
import { useSound } from './Sound'
import { weatherSound } from './soundscape'

export interface GameControls {
  shortcut?: Shortcut
  hasAwards: boolean
  saveScope: string | null
  isActive: () => boolean
  character: Character | null
  pending: string | null
  mutate: (path: string, payload?: unknown) => Promise<Character | null>
  mutateWithResult: <T extends { character: Character }>(path: string, payload?: unknown, feedback?: 'inline') => Promise<T | null>
  accept: (character: Character, language: Language) => void
  cooldown: (action: keyof Character['cooldowns']) => number
}

type Player = Pick<GameControls, 'saveScope' | 'isActive' | 'shortcut'>

// A room read may finish after a write or a switch to another save.
// Keep the request guard and the write generation together for every route.
export function usePlayerState({ saveScope, isActive, shortcut }: Player, inRoom: boolean, inChat = false) {
  const { language } = useLanguage()
  const { mixer, play } = useSound()
  const [character, setCharacter] = useState<Character | null>(null)
  const [bootstrap, setBootstrap] = useState<RoomBootstrap>()
  const { setPeriod } = useLighting()
  const period = character?.atmosphere.period
  useEffect(() => { if (period) setPeriod(period) }, [period, setPeriod])
  const needsRoom = useRef(true)
  const [dailyEvent, setDailyEvent] = useState<{ event: DailyEvent; language: Language } | null>(null)
  const [eventError, setEventError] = useState<{ error: unknown; language: Language } | null>(null)
  const [updated, setUpdated] = useState(0)
  const [now, setNow] = useState(Date.now)
  const [pending, setPending] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<{ error: unknown } | null>(null)
  const [notice, setNotice] = useState<{ message: string; language: Language } | { error: unknown } | null>(null)
  const [awards, setAwards] = useState<{ award: Achievement; language: Language }[]>([])
  const [loading, setLoading] = useState(false)
  const mutating = useRef(false)
  const loadRequest = useRef<symbol | null>(null)
  const stateVersion = useRef(0)
  const eventVersion = useRef(0)
  const currentLanguage = useRef(language)
  currentLanguage.current = language
  const hasCharacter = character !== null
  const gameDate = character?.game_date
  const weather = inRoom || inChat ? weatherSound(character?.atmosphere) : null
  useEffect(() => { mixer.weather(weather) }, [mixer, weather])

  const loadEvent = useCallback(async () => {
    if (!isActive()) return
    const version = ++eventVersion.current
    const requestedLanguage = currentLanguage.current
    try {
      const next = await post<DailyEvent>('/events/trigger', undefined, requestedLanguage)
      if (!isActive() || eventVersion.current !== version) return
      setDailyEvent({ event: next, language: requestedLanguage })
      setEventError(null)
    } catch (error) {
      if (isActive() && eventVersion.current === version) setEventError({ error, language: requestedLanguage })
    }
  }, [isActive])

  useEffect(() => {
    if (hasCharacter && !(bootstrap?.character.game_date === gameDate && dailyEvent?.language === language)) void loadEvent()
  }, [hasCharacter, gameDate, language, loadEvent])

  const accept = useCallback((next: Character, requestedLanguage: Language) => {
    if (!isActive()) return
    stateVersion.current += 1
    setCharacter(next)
    const time = Date.now()
    setUpdated(time)
    setNow(time)
    setLoadError(null)
    if (next.message && requestedLanguage === currentLanguage.current) {
      setNotice({ message: next.message, language: requestedLanguage })
    }
    if (next.achievements?.length) {
      play('award')
      const added = next.achievements.map(award => ({ award, language: requestedLanguage }))
      setAwards(current => [...current, ...added])
    }
  }, [isActive, play])

  const reload = useCallback(async (signal?: AbortSignal, background = false) => {
    if (!isActive() || mutating.current || loadRequest.current) return
    const version = stateVersion.current
    const requestId = Symbol()
    loadRequest.current = requestId
    if (!background) setLoading(true)
    try {
      const seed = inRoom && needsRoom.current
        ? await request<RoomBootstrap>('/room/bootstrap', { signal, language })
        : undefined
      const next = seed?.character ?? await request<Character>('/character', { signal, language })
      if (!signal?.aborted && !mutating.current && stateVersion.current === version) {
        if (seed) {
          needsRoom.current = false
          eventVersion.current++
          setEventError(null)
          setBootstrap(seed)
          setDailyEvent({ event: seed.event, language })
        }
        accept({ ...next, message: null, achievements: [] }, language)
      }
    } catch (error) {
      if (isActive() && !signal?.aborted && (!background || version === 0)) setLoadError({ error })
    } finally {
      if (loadRequest.current === requestId) loadRequest.current = null
      if (isActive() && !signal?.aborted && !background) setLoading(false)
    }
  }, [accept, isActive, language, inRoom])

  useEffect(() => {
    const controller = new AbortController()
    if (inRoom || !stateVersion.current) void reload(controller.signal)
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') {
        setNow(Date.now())
        void reload(controller.signal, true)
      }
    }
    const refreshTimer = window.setInterval(refreshWhenVisible, 60_000)
    window.addEventListener(reconnected, refreshWhenVisible)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      controller.abort()
      loadRequest.current = null
      window.clearInterval(refreshTimer)
      window.removeEventListener(reconnected, refreshWhenVisible)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [reload, inRoom])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!inRoom) {
      needsRoom.current = true
      setBootstrap(undefined)
    } else if (!pending && !bootstrap && !loadError) {
      // A purchase may still have held the mutation guard on navigation.
      void reload()
    }
  }, [inRoom, pending, bootstrap, loadError, reload])

  const needsAwardTranslation = awards.some(item => item.language !== language)
  useEffect(() => {
    if (!isActive() || !needsAwardTranslation) return
    const controller = new AbortController()
    request<Achievement[]>('/achievements', { language, signal: controller.signal })
      .then(catalog => {
        if (!isActive() || controller.signal.aborted) return
        setAwards(current => current.map(item => {
          const translated = catalog.find(award => award.code === item.award.code)
          return translated ? { award: translated, language } : item
        }))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [isActive, language, needsAwardTranslation])

  async function runMutation<T>(path: string, payload: unknown, characterFrom: (value: T) => Character) {
    if (!isActive() || mutating.current) return null
    mutating.current = true
    setPending(path)
    try {
      const next = await post<T>(path, payload, language)
      if (!isActive()) return null
      accept(characterFrom(next), language)
      return next
    } catch (error) {
      if (isActive()) setNotice({ error })
      return null
    } finally {
      mutating.current = false
      if (isActive()) setPending(null)
    }
  }

  function mutate(path: string, payload?: unknown) {
    return runMutation<Character>(path, payload, next => next)
  }

  function mutateWithResult<T extends { character: Character }>(path: string, payload?: unknown, feedback?: 'inline') {
    return runMutation<T>(path, payload, next =>
      feedback === 'inline' ? { ...next.character, message: null } : next.character)
  }

  const elapsed = Math.max(0, Math.floor((now - updated) / 1000))
  function cooldown(action: keyof Character['cooldowns']) {
    return Math.max(0, (character?.cooldowns[action] || 0) - elapsed)
  }

  // Don't re-render the whole room once a second when no action is cooling down.
  const ticking = Object.values(character?.cooldowns ?? {}).some(seconds => Number(seconds) > elapsed)
  useEffect(() => {
    if (!ticking) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [ticking])

  const game: GameControls = {
    shortcut, saveScope, isActive, character, pending, accept, mutate, mutateWithResult,
    cooldown, hasAwards: awards.length > 0,
  }
  return {
    game, bootstrap, dailyEvent, eventError, loadEvent, loadError, loading, reload,
    notice, setNotice, awards, setAwards,
  }
}
