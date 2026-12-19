import { Award, BookOpen, Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { DiaryEntry } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import AchievementWall from './AchievementWall'
import CompanionBook from './CompanionBook'
import KeepsakeEditor from './KeepsakeEditor'

export default function Diary() {
  const { copy, date } = useLanguage()
  const diary = copy.diary
  const { data: diaries, error, refresh } = useLocalizedData<DiaryEntry[]>('/diary')

  return (
    <>
      <div className="room-heading">
        <div><h1>{diary.title}</h1><p>{diary.subtitle}</p></div>
        <Link className="secondary-button" to="/diary#achievements"><Award size={17} aria-hidden="true"/>{diary.achievements}</Link>
      </div>
      <CompanionBook Card={KeepsakeEditor} />
      <div className="diary-grid diary-with-medals">
        <section aria-labelledby="diary-heading">
          <div className="section-heading"><h2 id="diary-heading"><BookOpen size={20} aria-hidden="true" /> {diary.entries}</h2></div>
          <div className="diary-entries">
            {error && <p className="inline-error" role="alert">{error} <button onClick={refresh}>{copy.common.retry}</button></p>}
            {diaries?.map(entry => <article key={entry.date} className="surface diary-entry">
              <time dateTime={entry.date}><Calendar size={16} aria-hidden="true" />{date(entry.date)}</time>
              <p>{entry.content}</p>
            </article>)}
            {!error && !diaries?.length && <p className="surface empty-state" role={!diaries ? 'status' : undefined}>{!diaries ? diary.loading : diary.empty}</p>}
          </div>
        </section>
        <AchievementWall journalReady={Boolean(diaries || error)} />
      </div>
    </>
  )
}
