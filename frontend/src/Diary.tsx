import { useEffect, useState } from 'react'
import { Award, BookOpen, Calendar, LockKeyhole } from 'lucide-react'
import { type Achievement, type DiaryEntry, errorMessage, request } from './api'
import type { Language } from './copy'
import { useLanguage } from './i18n'
import CompanionBook from './CompanionBook'
import KeepsakeEditor from './KeepsakeEditor'

interface Journal {
  language: Language
  diaries: DiaryEntry[]
  awards: Achievement[]
  failure?: { cause: unknown }
}

export default function Diary() {
  const { copy, language, date, number } = useLanguage()
  const diary = copy.diary
  const [journal, setJournal] = useState<Journal | null>(null)
  const activeJournal = journal?.language === language ? journal : null
  const { diaries, awards } = activeJournal ?? { diaries: [], awards: [] }
  const loading = !activeJournal

  useEffect(() => {
    const controller = new AbortController()
    void Promise.allSettled([
      request<DiaryEntry[]>('/diary', { signal: controller.signal, language }),
      request<Achievement[]>('/achievements', { signal: controller.signal, language }),
    ]).then(([entries, achievements]) => {
      if (controller.signal.aborted) return
      const rejected = [entries, achievements].find(result => result.status === 'rejected')
      setJournal({
        language,
        diaries: entries.status === 'fulfilled' ? entries.value : [],
        awards: achievements.status === 'fulfilled' ? achievements.value : [],
        failure: rejected?.status === 'rejected' ? { cause: rejected.reason } : undefined,
      })
    })
    return () => controller.abort()
  }, [language])

  const unlocked = awards.filter(award => award.unlocked_at).length

  return (
    <>
      <div className="room-heading"><div><h1>{diary.title}</h1><p>{diary.subtitle}</p></div></div>
      <CompanionBook Card={KeepsakeEditor} />
      {activeJournal?.failure && <p className="inline-error" role="alert">{errorMessage(activeJournal.failure.cause, language)}</p>}
      <div className="diary-grid">
        <section aria-labelledby="diary-heading">
          <div className="section-heading"><h2 id="diary-heading"><BookOpen size={20} aria-hidden="true" /> {diary.entries}</h2></div>
          <div className="diary-entries">
            {diaries.map(entry => <article key={entry.date} className="surface diary-entry">
              <time dateTime={entry.date}><Calendar size={16} aria-hidden="true" />{date(entry.date)}</time>
              <p>{entry.content}</p>
            </article>)}
            {!diaries.length && <p className="surface empty-state" role={loading ? 'status' : undefined}>{loading ? diary.loading : diary.empty}</p>}
          </div>
        </section>
        <section aria-labelledby="achievements-heading">
          <div className="section-heading"><h2 id="achievements-heading"><Award size={20} aria-hidden="true" /> {diary.achievements}</h2>{awards.length > 0 && <span className="award-count">{number(unlocked)} / {number(awards.length)}</span>}</div>
          <div className="surface achievement-list">
            {awards.map(award => <article key={award.code} className={award.unlocked_at ? 'achievement unlocked' : 'achievement'}>
              <span className="achievement-icon">{award.unlocked_at ? <Award size={21} aria-hidden="true" /> : <LockKeyhole size={18} aria-hidden="true" />}</span>
              <div><h3>{award.name}</h3><p>{award.description}</p>{award.unlocked_at && <time dateTime={award.unlocked_at}>{date(award.unlocked_at)}</time>}</div>
            </article>)}
            {!awards.length && <p className="empty-state" role={loading ? 'status' : undefined}>{loading ? diary.loadingAwards : diary.emptyAwards}</p>}
          </div>
        </section>
      </div>
    </>
  )
}
