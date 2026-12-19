import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Clock3, MoonStar, Sun, X } from 'lucide-react'
import type { Atmosphere } from './api'
import { useLanguage } from './i18n'
import { applyLight, lightFor, modes, readLighting, readingKey, readingMode, type Light, type ReadingMode } from './lighting'

const labels = {
  zh: {
    title: '小屋灯色', paper: '日间暖纸', candle: '烛光夜读', auto: '跟随小屋',
    hint: '跟随小屋时，傍晚六点燃灯，清晨六点熄灯。选择会保存在这个浏览器里。',
    temporary: '浏览器未允许保存，灯色只在这次打开时生效。',
    close: '合上灯色设置', now: '当前灯色',
  },
  en: {
    title: 'Room lighting', paper: 'Warm paper', candle: 'Candlelight', auto: 'Room time',
    hint: 'Room time lights the lanterns from 6 pm to 6 am. This browser remembers your choice.',
    temporary: 'Storage is unavailable. This setting lasts until you reload.',
    close: 'Close lighting settings', now: 'Current lighting',
  },
}

type Lighting = {
  mode: ReadingMode
  light: Light
  change: (mode: ReadingMode) => void
  show: () => void
  temporary: boolean
  setPeriod: (period: Atmosphere['period']) => void
}

const Context = createContext<Lighting | null>(null)
export function useLighting() {
  const lighting = useContext(Context)
  if (!lighting) throw new Error('Lighting provider is missing')
  return lighting
}

export function LightingProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(readLighting)
  const [period, setPeriod] = useState<Atmosphere['period']>()
  const [temporary, setTemporary] = useState(false)
  const [open, setOpen] = useState(false)
  const { mode } = saved
  const light = lightFor(mode, period, saved.light)
  useLayoutEffect(() => {
    applyLight(light)
    if (mode === 'auto' && period) {
      try { localStorage.setItem(readingKey + '.last', light) } catch { setTemporary(true) }
    }
  }, [light, mode, period])
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!event.key || event.key === readingKey || event.key === readingKey + '.last') {
        setSaved(readLighting())
        setTemporary(false)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function change(value: ReadingMode) {
    const mode = readingMode(value)
    setSaved({ mode, light })
    try {
      localStorage.setItem(readingKey, mode)
      setTemporary(false)
    } catch { setTemporary(true) }
  }
  return <Context.Provider value={{ mode, light, temporary, change, setPeriod, show: () => setOpen(true) }}>
    {children}
    {open && <LightingDialog close={() => setOpen(false)} />}
  </Context.Provider>
}

export function LanternMark() {
  return <svg viewBox="0 0 40 46" className="lantern-mark" width="30" height="34" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
    <g stroke="#784034" strokeWidth="1.9">
      <path d="M16 7Q20-2 24 7M20 33V44M16 38L15 43M24 38L25 43" stroke="currentColor" fill="none"/>
      <path d="M13 9C2 11 1 27 13 31H27C39 27 38 11 27 9Z" fill="#db644b"/>
      <path d="M17 9C9 12 10 28 17 31H23C30 28 31 12 23 9Z" fill="#ffaf61"/>
      <path d="M20 13Q16 18 17 20C10 18 12 24 17 23Q20 28 23 23C28 24 29 18 23 20Q24 17 20 13Z" fill="#ffefab" stroke="#99503a" strokeWidth="1.25"/>
      <path d="M12 6H28L27 10H13ZM13 30H27L28 34H12Z" fill="#f6c26e"/>
    </g>
  </svg>
}

export function LightingTrigger() {
  const { language } = useLanguage()
  const { light, mode, show } = useLighting()
  const words = labels[language]
  const label = words.title + ' · ' + words[mode] + (mode === 'auto' ? ' · ' + words[light] : '')
  return <button type="button" className="lighting-trigger" aria-label={label} title={label} aria-haspopup="dialog" onClick={show}>
    <LanternMark/>
  </button>
}

export function LightingSettings() {
  const { language } = useLanguage()
  const { mode, light, change, temporary } = useLighting()
  const words = labels[language]
  const icons = { paper: Sun, candle: MoonStar, auto: Clock3 }
  return <div className="lighting-settings">
    <div role="group" aria-label={words.title} className="lighting-choices">
      {modes.map(value => {
        const Icon = icons[value]
        return <button key={value} type="button" aria-pressed={mode === value} data-mode={value} onClick={() => change(value)}>
          <span><Icon size={20} aria-hidden="true"/>{value === mode && <Check className="lighting-checked" size={14} aria-hidden="true"/>}</span>
          {words[value]}
        </button>
      })}
    </div>
    <p role="status">{mode === 'auto' && <strong>{words.now} · {words[light]}　</strong>}{temporary ? words.temporary : words.hint}</p>
  </div>
}

function LightingDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const { language } = useLanguage()
  useEffect(() => {
    const element = ref.current!
    element.showModal()
    element.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
    return () => element.close()
  }, [])
  return <dialog ref={ref} className="light-dialog surface" aria-labelledby={id} onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <section>
      <header><LanternMark/><h2 id={id}>{labels[language].title}</h2>
        <button type="button" aria-label={labels[language].close} onClick={close}><X size={20}/></button>
      </header>
      <LightingSettings/>
    </section>
  </dialog>
}
