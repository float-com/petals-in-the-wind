import { ChevronRight, Flower2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LifeStatus } from './companion'
import { bookCopy, numerals } from './bookCopy'
import { useLanguage } from './i18n'
import './companionBook.css'

export function BondEntry({ status }: { status: LifeStatus }) {
  const { language, number } = useLanguage()
  const w = bookCopy(language)
  return <Link to="/diary#memories" className="bond-entry" title={w.title}>
    <span className="bond-mark" aria-hidden="true"><Flower2 size={21}/></span>
    <span className="bond-entry-copy">
      <strong>{w.bond} {numerals[status.stage - 1]} · {w.stages[status.stage - 1]}</strong>
      <span>{w.dayCount(number(status.days))}</span>
    </span>
    <ChevronRight size={16} aria-hidden="true"/>
  </Link>
}
