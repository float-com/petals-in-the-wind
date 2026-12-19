import { useEffect, useState } from 'react'
import { BookOpen, Expand, Heart, MessageCircleHeart, MoonStar, PanelsTopLeft, PictureInPicture2, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import { LightingTrigger } from './Appearance'
import { useLanguage } from './i18n'
import { studyWords } from './studyClock'

const text = {
  zh: {
    name: '角落小屋', enter: '迷你模式', leave: '回到完整小屋', pop: '另开小窗',
    days: '小屋时间', care: '摸摸头', rest: '歇一歇',
  },
  en: {
    name: 'Little nook', enter: 'Mini mode', leave: 'Full room', pop: 'Open in a small window',
    days: 'Room time', care: 'Pat her head', rest: 'Take a nap',
  },
}

export function MiniLink() {
  const { language } = useLanguage()
  const title = text[language].enter
  return <Link className="mini-link" to="/#mini" aria-label={title} title={title}>
    <PictureInPicture2 size={19} aria-hidden="true"/><span>{title}</span>
  </Link>
}

function Clock() {
  const { time, language } = useLanguage()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    function sync() {
      window.clearTimeout(timer)
      if (document.hidden) return
      setNow(new Date())
      timer = window.setTimeout(sync, 60_000 - Date.now() % 60_000 + 40)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return <time dateTime={now.toISOString()} title={text[language].days}>{time(now.toISOString())}</time>
}

export function MiniHeading() {
  const { language } = useLanguage()
  const words = text[language]
  return <header className="nook-title" data-life-control>
    <LightingTrigger />
    <h1>{words.name}</h1>
    <Clock />
    <button className="nook-popup" type="button" aria-label={words.pop} title={words.pop}
      onClick={() => window.open('/#mini', '_blank', 'popup,noopener,width=390,height=570,resizable=yes')}>
      <PanelsTopLeft size={19} aria-hidden="true"/>
    </button>
    <Link to="/" replace className="nook-expand" aria-label={words.leave} title={words.leave}><Expand size={19} aria-hidden="true"/></Link>
  </header>
}

function Sprig() {
  return <svg className="nook-sprig" aria-hidden="true" width="48" height="24" viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6">
    <path d="M2 17Q16 17 32 9M15 15L9 9M24 12l8 4M16 14Q19 4 25 4Q25 11 16 14Z"/>
    <g fill="#e78776" stroke="#7a3f39">
      <path d="M35 7C30 0 42 0 39 7C47 2 48 13 40 11C45 18 35 20 36 13C31 20 25 11 32 10C25 6 31 1 35 7Z"/>
      <circle cx="36" cy="9" r="2.4" fill="#ffdc86"/>
    </g>
  </svg>
}

export function MiniControls({ game, study, care }: {
  game: GameControls
  study: () => void
  care: (action: 'pet' | 'rest') => void
}) {
  const { copy, language, number } = useLanguage()
  const c = game.character!
  const words = text[language]
  return <section className="nook-controls">
    <div className="nook-vitals">
      <Sprig/>
      <span><Heart size={15} aria-hidden="true"/>{copy.room.stats.mood} <b>{number(c.mood)}</b></span>
      <span><Zap size={15} aria-hidden="true"/>{copy.room.stats.energy} <b>{number(c.energy)}</b></span>
      <Sprig/>
    </div>
    <button className="primary-button study-open" type="button" disabled={!!game.pending} onClick={study}>
      <BookOpen size={18} aria-hidden="true"/>{studyWords[language].open}
    </button>
    {(['pet', 'rest'] as const).map(action => {
      const Icon = action === 'pet' ? MessageCircleHeart : MoonStar
      const label = action === 'pet' ? words.care : words.rest
      const seconds = game.cooldown(action)
      return <button className="secondary-button" key={action} type="button" disabled={!!game.pending || seconds > 0}
        onClick={() => care(action)}>
        <Icon size={17} aria-hidden="true"/>{label}{seconds > 0 && ' · ' + copy.common.secondsShort(number(seconds))}
      </button>
    })}
  </section>
}
