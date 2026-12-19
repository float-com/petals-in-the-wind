import { useMemo, useRef, useState } from 'react'
import { Award, BookOpen, ChevronDown, RotateCcw, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { DiaryEntry } from './api'
import type { LifeStatus } from './companion'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import WeeklyDigest from './WeeklyDigest'
import SaveArchive from './SaveArchive'
import type { GameControls } from './App'
import AchievementWall from './AchievementWall'
import { bookCopy } from './bookCopy'
import CompanionBook, { categories } from './CompanionBook'
import { filterDays, timeline } from './diaryTimeline'
import KeepsakeEditor from './KeepsakeEditor'
import './diary.css'

export default function Diary({ game }: { game: GameControls }) {
  const { copy: { diary }, language } = useLanguage()
  const { hash } = useLocation()
  const weekly = hash === '#weekly'
  const local = game.saveScope === null
  const archive = local && hash === '#save'
  return <>
    <div className="room-heading">
      <div><h1>{diary.title}</h1><p>{diary.subtitle}</p></div>
      <Link className="secondary-button" to="/diary#achievements"><Award size={17} aria-hidden="true"/>{diary.achievements}</Link>
    </div>
    <nav className="journal-tabs" aria-label={diary.title}>
      <Link to="/diary" aria-current={!weekly && !archive ? 'page' : undefined}>{language === 'zh' ? '回忆手账' : 'Journal'}</Link>
      <Link to="/diary#weekly" aria-current={weekly ? 'page' : undefined}>{language === 'zh' ? '陪伴周报' : 'Weekly digest'}</Link>
      {local && <Link to="/diary#save" aria-current={archive ? 'page' : undefined}>{language === 'zh' ? '单机存档' : 'Save archive'}</Link>}
    </nav>
    {archive ? <SaveArchive game={game}/> : weekly ? <WeeklyDigest today={game.character?.game_date}/> : <DiaryPages/>}
  </>
}

function DiaryPages() {
  const { copy, day, date, language, number } = useLanguage()
  const diary = copy.diary
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const words = useMemo(() => bookCopy(language), [language])
  const life = useLocalizedData<LifeStatus>('/life/status')
  const { data: diaries, error, refresh } = useLocalizedData<DiaryEntry[]>('/diary')
  const [limit, setLimit] = useState(8)
  const [month, setMonth] = useState('')
  const [activity, setActivity] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const [keyword, setKeyword] = useState('')
  const days = useMemo(() => timeline(diaries ?? [], life.data?.memories ?? [], day), [diaries, life.data, day])
  const months = useMemo(() => Array.from(new Set(days.map(d => d.date.slice(0, 7)))), [days])
  const format = useMemo(() => new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en-US',
    { year: 'numeric', month: 'short', timeZone: 'UTC' }), [language])
  const shown = useMemo(() => filterDays(days, month, activity, keyword, words.memoryTypes),
    [days, month, activity, keyword, words])
  const filtered = month || activity || keyword
  const ready = Boolean((diaries || error) && (life.data || life.error))
  function clear() {
    setMonth('')
    setKeyword('')
    setActivity('')
    setLimit(8)
    search.current?.focus({ preventScroll: true })
  }

  return <>
    <CompanionBook Card={KeepsakeEditor} life={life} />
    <div className="diary-grid">
      <section aria-labelledby="diary-heading">
        <div className="section-heading">
          <h2 id="diary-heading"><BookOpen size={20} aria-hidden="true"/>{t('回忆时光轴', 'Our timeline')}</h2>
          <span className="diary-count" role="status">{ready && t(number(shown.length) + ' 天',
            number(shown.length) + (shown.length === 1 ? ' day' : ' days'))}</span>
        </div>
        <div role="search" aria-label={diary.entries} className="diary-search surface" onChange={() => setLimit(8)}>
          <label>
            <Search size={18} aria-hidden="true"/>
            <input ref={search} type="search" value={keyword} onChange={event => setKeyword(event.target.value)}
              aria-label={t('搜索日记与共同经历', 'Search entries and moments')} maxLength={100}
              placeholder={t('搜索日记与共同经历', 'Search entries and moments')}/>
          </label>
          <select aria-label={t('月份', 'Month')} value={month} onChange={event => setMonth(event.target.value)}>
            <option value="">{t('所有月份', 'All months')}</option>
            {months.map(m => <option key={m} value={m}>{format.format(new Date(m + '-01'))}</option>)}
          </select>
          <select aria-label={t('活动类型', 'Activity')} value={activity} onChange={event => setActivity(event.target.value)}>
            <option value="">{t('所有活动', 'All activities')}</option>
            {categories.map((key, i) => <option key={key} value={key}>{words.categories[i]}</option>)}
          </select>
          <button disabled={!filtered} onClick={clear} aria-label={t('清空筛选', 'Clear filters')} title={t('清空筛选', 'Clear filters')}>
            <RotateCcw size={17} aria-hidden="true"/>
          </button>
        </div>
        {(error || life.error) && <p className="inline-error" role="alert">{error || life.error} <button onClick={() => {
          if (error) refresh()
          if (life.error) life.refresh()
        }}>{copy.common.retry}</button></p>}
        <div className="diary-entries">
          {shown.slice(0, limit).map(entry => <article key={entry.date} className="diary-entry">
            <time dateTime={entry.date}>{date(entry.date)}</time>
            {entry.content && <p>{entry.content}</p>}
            {entry.moments.length > 0 && <ul>
              {entry.moments.map(m => <li key={m.id}>
                <span>{words.memoryTypes[m.kind] ?? words.tabs.moments}{m.edge && ' · ' + words[m.edge]}</span>
                <strong>{m.label}{m.count > 1 && m.edge !== 'first' && ' × ' + number(m.count)}</strong>
              </li>)}
            </ul>}
          </article>)}
          {limit < shown.length && <button className="secondary-button" onClick={() => setLimit(limit + 8)}>
            {words.more}<ChevronDown size={16} aria-hidden="true"/></button>}
          {!error && !life.error && !shown.length && <div className="surface empty-state">
            <p>{!ready ? diary.loading : filtered ? t('没翻到这样的记录。', 'No matching pages.') : diary.empty}</p>
            {!!filtered && ready && <button className="secondary-button" onClick={clear}>{t('查看全部', 'Show everything')}</button>}
          </div>}
        </div>
      </section>
      <AchievementWall journalReady={ready}/>
    </div>
  </>
}
