import { ArrowRight, Medal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from './i18n'
import { AchievementBadge } from './art/AchievementBadge'
import './playerTitle.css'

interface WornTitle {
  code: string
  zh: string
  en: string
}

export function PlayerTitle({ title }: { title: WornTitle | null }) {
  const { language } = useLanguage()
  const label = language === 'zh' ? '我的称谓' : 'My title'
  const choose = language === 'zh' ? '去成就墙挑选称谓' : 'Choose a title'
  return <Link to="/diary#achievements" className="player-title" data-equipped={title?.code ?? ''}>
    {title ? <>
      <span className="player-pin"><AchievementBadge code={title.code}/></span>
      <span><small>{label}</small><strong>{title[language]}</strong></span>
    </> : <>
      <Medal size={17} aria-hidden="true"/><strong>{choose}</strong>
    </>}
    <ArrowRight size={15} aria-hidden="true"/>
  </Link>
}
