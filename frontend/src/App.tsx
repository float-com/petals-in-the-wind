import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, BookOpenText, CalendarCheck, ClipboardList, Coins, Gamepad2, House, MessageCircle, Shirt, Sparkles, Store, X } from 'lucide-react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { type Achievement, type Character, type DailyEvent, errorMessage, post, request } from './api'
import { languageLabels, type Language } from './copy'
import { LanguageProvider, useLanguage } from './i18n'
import Room from './Room'
import { RainPreview } from './RainPreview'
import Chat from './Chat'
import Wardrobe from './Wardrobe'
import Diary from './Diary'
import Games from './Games'
import Quests from './Quests'
import Story from './Story'
import Shop from './Shop'

import { LifeNav, CollectionPage } from './Life'
import { GardenPage, KitchenPage, WorkPage } from './GardenWork'
import { OutingPage } from './Trips'
import { AlbumPage } from './Album'

const links = [
  { to: '/', label: 'room', Icon: House },
  { to: '/chat', label: 'chat', Icon: MessageCircle },
  { to: '/games', label: 'games', Icon: Gamepad2 },
  { to: '/quests', label: 'quests', Icon: ClipboardList },
  { to: '/story', label: 'story', Icon: BookOpenText },
  { to: '/shop', label: 'shop', Icon: Store },
  { to: '/wardrobe', label: 'wardrobe', Icon: Shirt },
  { to: '/diary', label: 'diary', Icon: BookOpen },
] as const

export interface GameControls {
  character: Character | null
  pending: string | null
  mutate: (path: string, payload?: unknown) => Promise<Character | null>
  mutateWithResult: <T extends { character: Character }>(path: string, payload?: unknown) => Promise<T | null>
  accept: (character: Character, language: Language) => void
  cooldown: (action: keyof Character['cooldowns']) => number
}

export default function App() {
  const { pathname, hash } = useLocation()
  // A shared preview link must not load the save or trigger a daily event.
  if (pathname === '/' && hash === '#rainy-night') {
    return <LanguageProvider key="preview" localOnly><RainPreview /></LanguageProvider>
  }
  return <LanguageProvider key="game"><Game /></LanguageProvider>
}

function Game() {
  const { language, setLanguage, copy, number } = useLanguage()
  const { pathname } = useLocation()
  const [character, setCharacter] = useState<Character | null>(null)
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

  const loadEvent = useCallback(async () => {
    const version = ++eventVersion.current
    const requestedLanguage = currentLanguage.current
    try {
      const next = await post<DailyEvent>('/events/trigger', undefined, requestedLanguage)
      if (eventVersion.current !== version) return
      setDailyEvent({ event: next, language: requestedLanguage })
      setEventError(null)
    } catch (error) {
      if (eventVersion.current === version) setEventError({ error, language: requestedLanguage })
    }
  }, [])

  useEffect(() => {
    if (hasCharacter) void loadEvent()
  }, [hasCharacter, gameDate, language, loadEvent])

  const accept = useCallback((next: Character, requestedLanguage: Language) => {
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
      const added = next.achievements.map(award => ({ award, language: requestedLanguage }))
      setAwards(current => [...current, ...added])
    }
  }, [])

  const reload = useCallback(async (signal?: AbortSignal, background = false) => {
    if (mutating.current || loadRequest.current) return
    const version = stateVersion.current
    const requestId = Symbol()
    loadRequest.current = requestId
    if (!background) setLoading(true)
    try {
      const next = await request<Character>('/character', { signal, language })
      if (!signal?.aborted && !mutating.current && stateVersion.current === version) {
        accept({ ...next, message: null, achievements: [] }, language)
      }
    } catch (error) {
      if (!signal?.aborted && (!background || version === 0)) setLoadError({ error })
    } finally {
      if (loadRequest.current === requestId) loadRequest.current = null
      if (!signal?.aborted && !background) setLoading(false)
    }
  }, [accept, language])

  useEffect(() => {
    const controller = new AbortController()
    void reload(controller.signal)
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') {
        setNow(Date.now())
        void reload(controller.signal, true)
      }
    }
    const refreshTimer = window.setInterval(refreshWhenVisible, 60_000)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      controller.abort()
      loadRequest.current = null
      window.clearInterval(timer)
      window.clearInterval(refreshTimer)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [reload])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const needsAwardTranslation = awards.some(item => item.language !== language)
  useEffect(() => {
    if (!needsAwardTranslation) return
    const controller = new AbortController()
    request<Achievement[]>('/achievements', { language, signal: controller.signal })
      .then(catalog => {
        if (controller.signal.aborted) return
        setAwards(current => current.map(item => {
          const translated = catalog.find(award => award.code === item.award.code)
          return translated ? { award: translated, language } : item
        }))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [language, needsAwardTranslation])

  async function runMutation<T>(path: string, payload: unknown, characterFrom: (value: T) => Character) {
    if (mutating.current) return null
    mutating.current = true
    setPending(path)
    try {
      const next = await post<T>(path, payload, language)
      accept(characterFrom(next), language)
      return next
    } catch (error) {
      setNotice({ error })
      return null
    } finally {
      mutating.current = false
      setPending(null)
    }
  }

  function mutate(path: string, payload?: unknown) {
    return runMutation<Character>(path, payload, next => next)
  }

  function mutateWithResult<T extends { character: Character }>(path: string, payload?: unknown) {
    return runMutation<T>(path, payload, next => next.character)
  }

  function cooldown(action: keyof Character['cooldowns']) {
    const elapsed = Math.max(0, Math.floor((now - updated) / 1000))
    return Math.max(0, (character?.cooldowns[action] || 0) - elapsed)
  }

  const game: GameControls = { character, pending, accept, mutate, mutateWithResult, cooldown }
  const signedIn = character?.signed_in_today
  const noticeText = notice && ('error' in notice ? errorMessage(notice.error, language) : notice.language === language ? notice.message : '')
  const isErrorNotice = !!notice && 'error' in notice

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <NavLink to="/" end className="brand" aria-label={copy.header.home}>
            <span className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none">
                <rect x="5.5" y="5.5" width="25" height="25" rx="7.5" stroke="currentColor" opacity=".5" />
                <g fill="currentColor">
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(72 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(144 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(216 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(288 18 18)" />
                </g>
                <circle cx="18" cy="18" r="2.2" fill="#9a5261" />
              </svg>
            </span>
            <span>{copy.brand}</span>
          </NavLink>
          <nav className="site-nav" aria-label={copy.header.navigation}>
            {links.map(({ to, label, Icon }) => (
              <NavLink end={to === '/'} to={to} key={to}>
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
                <span>{copy.nav[label]}</span>
              </NavLink>
            ))}
          </nav>
          <div className="header-tools">
            <span className="coin-pill" title={copy.common.coins}>
              <Coins size={17} aria-hidden="true" />
              <span>{character ? number(character.coins) : '—'}</span>
            </span>
            <button className="signin-button" type="button" disabled={signedIn || !!pending || !character} onClick={() => void mutate('/character/signin')} title={character?.streak ? copy.header.streak(number(character.streak), character.streak === 1) : copy.header.daily}>
              <CalendarCheck size={17} aria-hidden="true" />
              <span>{signedIn ? copy.header.checkedIn : copy.header.checkIn}</span>
            </button>
            <button className="language-switch" type="button" aria-label={copy.header.switchLanguage} title={copy.header.switchLanguage} onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}>
              <span lang="en" className={language === 'en' ? 'language-active' : undefined}>{languageLabels.en}</span>
              <span aria-hidden="true">/</span>
              <span lang="zh-CN" className={language === 'zh' ? 'language-active' : undefined}>{languageLabels.zh}</span>
            </button>
          </div>
        </div>
      </header>
      <LifeNav />

      <main className={pathname === '/' ? 'page-shell page-shell--room' : 'page-shell'}>
        {loadError && (
          <div className="connection-banner" role="status">
            <span>{errorMessage(loadError.error, language)}</span>
            <button type="button" disabled={loading} onClick={() => void reload()}>{copy.common.retry}</button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Room game={game} event={dailyEvent?.language === language ? dailyEvent.event : null} eventError={eventError?.language === language ? errorMessage(eventError.error, language) : ''} reloadEvent={loadEvent} />} />
          <Route path="/chat" element={<Chat game={game} />} />
          <Route path="/games" element={<Games game={game} />} />
          <Route path="/quests" element={<Quests game={game} />} />
          <Route path="/story" element={<Story game={game} />} />
          <Route path="/shop" element={<Shop game={game} />} />
          <Route path="/wardrobe" element={<Wardrobe game={game} />} />
          <Route path="/diary" element={<Diary />} />
          <Route path="/outing" element={<OutingPage game={game}/>} />
          <Route path="/garden" element={<GardenPage game={game}/>} />
          <Route path="/kitchen" element={<KitchenPage game={game}/>} />
          <Route path="/work" element={<WorkPage game={game}/>} />
          <Route path="/album" element={<AlbumPage game={game}/>} />
          <Route path="/collection" element={<CollectionPage game={game}/>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="site-footer">
        {pathname === '/' && <p className="site-intro">{copy.room.intro}</p>}
        <span>{copy.brand}<span className="footer-star" aria-hidden="true"> ✦</span></span>
      </footer>

      {noticeText && <div className={isErrorNotice ? 'toast toast-error' : 'toast'} role={isErrorNotice ? 'alert' : 'status'}>{noticeText}<button type="button" aria-label={copy.common.dismiss} onClick={() => setNotice(null)}><X size={16} /></button></div>}
      {awards.length > 0 && (
        <div className="award-backdrop" onClick={() => setAwards([])}>
          <section className="award-dialog surface" role="alertdialog" aria-modal="true" aria-labelledby="award-heading" onClick={event => event.stopPropagation()}>
            <div className="award-icon"><Sparkles size={32} /></div>
            <h2 id="award-heading">{copy.diary.unlocked}</h2>
            {awards.filter(item => item.language === language).map(({ award }) => <p key={award.code}>{award.name}{award.reward ? ' · +' + copy.common.coinAmount(number(award.reward), award.reward === 1) : ''}</p>)}
            <button autoFocus type="button" className="primary-button" onClick={() => setAwards([])} onKeyDown={event => { if (event.key === 'Escape') setAwards([]) }}>{copy.diary.accept}</button>
          </section>
        </div>
      )}
    </>
  )
}
