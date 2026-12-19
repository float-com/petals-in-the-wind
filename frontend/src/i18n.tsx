import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { translations, type Copy, type Language } from './copy'
import { gameClock } from './gameClock'
import { request } from './api'
import { saveStorageKey } from './saveStorage'

const localLanguageKey = saveStorageKey('language')
const gateLanguageKey = saveStorageKey('inviteLanguage')

function storedLanguage(key: string): Language | null {
  try {
    const value = localStorage.getItem(key)
    return value === 'zh' || value === 'en' ? value : null
  } catch {
    return null
  }
}

export function storeLanguage(language: Language, saveScope: string) {
  try { localStorage.setItem(saveStorageKey('language', saveScope), language) } catch { /* session only */ }
}

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  copy: Copy
  number: (value: number) => string
  day: (value: string) => string
  date: (value: string) => string
  time: (value: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children, localOnly = false, rememberLocal = false, isSessionActive, saveScope, inviteLanguage }: {
  children: ReactNode
  localOnly?: boolean
  rememberLocal?: boolean
  isSessionActive?: () => boolean
  saveScope?: string | null
  inviteLanguage?: Language | null
}) {
  const storageKey = rememberLocal ? gateLanguageKey : saveStorageKey('language', saveScope)
  const [language, updateLanguage] = useState(() =>
    inviteLanguage ?? storedLanguage(storageKey) ?? (rememberLocal ? storedLanguage(localLanguageKey) : null) ?? 'en',
  )
  const [timeZone, setTimeZone] = useState('Asia/Shanghai')
  const chosenLanguage = useRef<Language | null>(inviteLanguage ?? null)
  const queue = useRef(Promise.resolve())
  const activeSync = useRef<AbortController>()
  const sync = (value: Language) => {
    const signal = activeSync.current?.signal
    if (!signal) return
    queue.current = queue.current.catch(()=>{}).then(async()=>{
      if (signal.aborted || isSessionActive?.() === false) return
      const prefs = await request<{ timezone?: string }>('/preferences', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: value }), signal })
      if (!signal.aborted && prefs.timezone) setTimeZone(prefs.timezone)
    }).catch(()=>{})
  }
  const setLanguage = (value: Language) => {
    if (isSessionActive?.() === false) return
    chosenLanguage.current = value
    updateLanguage(value)
    if (!localOnly || rememberLocal) {
      try { localStorage.setItem(storageKey, value) } catch { /* session only */ }
    }
    if (!localOnly) sync(value)
  }
  useEffect(()=>{
    if (localOnly) return
    const controller = new AbortController()
    activeSync.current = controller
    async function hydrate() {
      if (isSessionActive?.() === false) return
      const stored = chosenLanguage.current ?? storedLanguage(storageKey)
      if (stored) {
        sync(stored)
        return
      }
      try {
        const data = await request<{ language: unknown; timezone?: string }>('/preferences', { signal: controller.signal })
        if (!controller.signal.aborted && data.timezone) setTimeZone(data.timezone)
        if (isSessionActive?.() !== false && !controller.signal.aborted && !chosenLanguage.current && (data.language === 'en' || data.language === 'zh')) {
          updateLanguage(data.language)
          if (!saveScope) {
            try { localStorage.setItem(storageKey, data.language) } catch { /* optional cache */ }
          }
        }
      } catch { /* use the browser preference while disconnected */ }
    }
    void hydrate()
    window.addEventListener('online',hydrate)
    return () => { controller.abort(); window.removeEventListener('online', hydrate) }
  }, [localOnly, isSessionActive, storageKey, saveScope])
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
    document.title = copy.brand

  }, [language, copy])

  const context = useMemo<LanguageContextValue>(() => {
    const locale = language === 'zh' ? 'zh-CN' : 'en-US'
    const numbers = new Intl.NumberFormat(locale)
    return {
      language, setLanguage, copy,
      number: value => numbers.format(value),
      ...gameClock(locale, timeZone),
    }
  }, [language, copy, timeZone])

  return <LanguageContext.Provider value={context}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('LanguageProvider is missing')
  return context
}
