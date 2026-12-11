import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { translations, type Copy, type Language } from './copy'

const storageKey = 'hutao.language'

function initialLanguage(): Language {
  try {
    return localStorage.getItem(storageKey) === 'zh' ? 'zh' : 'en'
  } catch {
    return 'en'
  }
}

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  copy: Copy
  number: (value: number) => string
  date: (value: string) => string
  time: (value: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children, localOnly = false }: { children: ReactNode; localOnly?: boolean }) {
  const [language, updateLanguage] = useState(initialLanguage)
  const touched = useRef(false)
  const queue = useRef(Promise.resolve())
  const sync = (value:Language) => {
    queue.current = queue.current.catch(()=>{}).then(async()=>{
      const response = await fetch('/api/preferences', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:value})})
      if (!response.ok) throw new Error('preferences')
    }).catch(()=>{})
  }
  const setLanguage = (value: Language) => {
    touched.current = true
    updateLanguage(value)
    if (localOnly) return
    try { localStorage.setItem(storageKey, value) } catch { /* session only */ }
    sync(value)
  }
  useEffect(()=>{
    if (localOnly) return
    let active=true
    async function hydrate() {
      let stored: string | null = null
      try { stored = localStorage.getItem(storageKey) } catch { /* consult server */ }
      if (stored==='en' || stored==='zh') {sync(stored);return}
      try {
        const response=await fetch('/api/preferences')
        if(!response.ok) return
        const data=await response.json()
        if(active && !touched.current && (data.language==='en'||data.language==='zh')) {
          updateLanguage(data.language)
          try {localStorage.setItem(storageKey,data.language)} catch { /* optional cache */ }
        }
      } catch { /* use the browser preference while disconnected */ }
    }
    void hydrate()
    window.addEventListener('online',hydrate)
    return ()=>{active=false;window.removeEventListener('online',hydrate)}
  },[localOnly])
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
    document.title = copy.brand

  }, [language, copy])

  const context = useMemo<LanguageContextValue>(() => {
    const locale = language === 'zh' ? 'zh-CN' : 'en-US'
    const numbers = new Intl.NumberFormat(locale)
    const dates = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric',
    })
    const times = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit',
    })
    return {
      language, setLanguage, copy,
      number: value => numbers.format(value),
      date: value => dates.format(new Date(value)),
      time: value => times.format(new Date(value)),
    }
  }, [language, copy])

  return <LanguageContext.Provider value={context}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('LanguageProvider is missing')
  return context
}
