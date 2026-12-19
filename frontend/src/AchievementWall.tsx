import { useEffect, useRef, useState } from 'react'
import { Award, Check, LockKeyhole, X, ZoomIn } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { errorMessage, post, type Achievement } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { AchievementBadge } from './art/AchievementBadge'
import { awardStories } from './awardStories'
import './achievementWall.css'

interface Titles {
  selected: string | null
  revision: number
  titles: Record<string, string>
}

export default function AchievementWall({ journalReady }: { journalReady: boolean }) {
  const { copy, date, language, number } = useLanguage()
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const { hash, key } = useLocation()
  const wall = useRef<HTMLElement>(null)
  const awards = useLocalizedData<Achievement[]>('/achievements')
  const choices = useLocalizedData<Titles>('/titles')
  const [detail, setDetail] = useState('')
  const [filter, setFilter] = useState<'all' | 'secret' | 'earned'>('all')
  const tabs = { all: t('全部', 'All'), secret: t('隐藏章', 'Secrets'), earned: t('已获得', 'Earned') }
  const dialog = useRef<HTMLDialogElement>(null)
  const badge = awards.data?.find(item => item.code === detail)
  useEffect(() => {
    const sheet = dialog.current
    if (!sheet || !badge) return
    sheet.showModal()
    return () => sheet.close()
  }, [badge])
  const [pending, setPending] = useState('')
  const [failure, setFailure] = useState<unknown>()
  const writing = useRef(false)
  const currentLanguage = useRef(language)
  currentLanguage.current = language
  const earned = awards.data?.filter(entry => entry.unlocked_at).length ?? 0
  const shown = awards.data?.filter(entry => filter === 'all' || (filter === 'secret' ? entry.secret : entry.unlocked_at))
  const selection = choices.data
  const selected = selection?.selected
  const worn = selected && selection.titles[selected]
  const error = awards.error || choices.error || (failure ? errorMessage(failure, language) : '')

  const wallReady = Boolean(awards.data || awards.error)
  useEffect(() => {
    if (hash === '#achievements' && journalReady && wallReady) wall.current?.scrollIntoView({ block: 'start' })
  }, [hash, key, journalReady, wallReady])

  async function wear(code: string) {
    if (writing.current || !selection) return
    writing.current = true
    setPending(code)
    setFailure(undefined)
    try {
      const next = await post<Titles>('/titles', {
        code: selected === code ? null : code, revision: selection.revision,
      }, language)
      if (currentLanguage.current === language) choices.replace(next)
      else choices.refresh()
    } catch (cause) {
      setFailure(cause)
      // The write may already have reached the server. Only re-read the state.
      choices.refresh()
    } finally {
      writing.current = false
      setPending('')
    }
  }

  return <section ref={wall} id="achievements" className="medal-wall" aria-labelledby="achievements-heading">
    <div className="section-heading">
      <h2 id="achievements-heading"><Award size={20} aria-hidden="true"/>{copy.diary.achievements}</h2>
      {!!awards.data?.length && <span className="award-count">{number(earned)} / {number(awards.data.length)}</span>}
    </div>
    <div className="surface medal-board">
      <div className="medal-caption">
        <h3 aria-live="polite">{worn ? t('正在佩戴 · ', 'Wearing · ') + worn : t('挑一个趣味称谓', 'Pick a title')}</h3>
        <p>{t('每枚勋章附赠一个称谓，佩戴后会显示在房间状态栏。', 'Each badge unlocks a title to wear on your status panel in the room.')}</p>
      </div>
      {!!error && <p role="alert" className="inline-error">{error} <button onClick={() => {
        setFailure(undefined)
        awards.refresh()
        choices.refresh()
      }}>{copy.common.retry}</button></p>}
      <div role="group" className="medal-tabs" aria-label={t('筛选成就', 'Filter badges')}>
        {(['all', 'secret', 'earned'] as const).map(key =>
          <button type="button" key={key} data-filter={key} aria-pressed={filter === key}
            onClick={() => setFilter(key)}>{tabs[key]}</button>)}
      </div>
      {shown && !shown.length && !!awards.data?.length && <p role="status" className="empty-state">
        {t('还没有点亮的勋章。给她一份点心试试？', 'No badges yet. Try giving her a snack.')}
      </p>}
      <div className="medal-grid">
        {shown?.map(award => {
          const name = selection?.titles[award.code]
          const wearing = award.code === selected
          const unlocked = Boolean(award.unlocked_at)
          const action = !unlocked ? t('未解锁', 'Locked') : pending === award.code ? t('保存中…', 'Saving…')
            : wearing ? t('摘下称谓', 'Remove') : t('佩戴称谓', 'Wear')
          return <article key={award.code} data-secret={award.secret || undefined} className={'medal-card' + (unlocked ? ' earned' : '') + (wearing ? ' wearing' : '')}>
            <button className="medal-image" data-badge={award.code} aria-haspopup="dialog"
              aria-label={t('查看勋章 · ', 'Badge details · ') + award.name} onClick={() => setDetail(award.code)}>
              <AchievementBadge code={award.secret && !unlocked ? 'sealed' : award.code}/><ZoomIn size={15} aria-hidden="true"/>
            </button>
            <h3>{award.name}</h3>
            <p>{award.description}</p>
            {award.unlocked_at && <time dateTime={award.unlocked_at}>{date(award.unlocked_at)}</time>}
            <div className="medal-choice">
              <strong>{name}</strong>
              <button data-title={award.code} aria-pressed={wearing}
                aria-label={[action, name || award.name].join(' · ')}
                disabled={!name || !unlocked || !!pending || !!choices.error} onClick={() => void wear(award.code)}>
                {!unlocked ? <LockKeyhole size={13} aria-hidden="true"/> : wearing && <Check size={15} aria-hidden="true"/>}
                {action}
              </button>
            </div>
          </article>
        })}
      </div>
      {!awards.error && !awards.data?.length && <p className="empty-state" role="status">
        {!awards.data ? copy.diary.loadingAwards : copy.diary.emptyAwards}
      </p>}
    </div>
    {badge && <dialog ref={dialog} className="medal-story" aria-labelledby="medal-name"
      onClose={event => { if (!event.currentTarget.open) setDetail('') }}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div>
        <button aria-label={copy.common.dismiss} onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true"/></button>
        <AchievementBadge code={badge.secret && !badge.unlocked_at ? 'sealed' : badge.code}/>
        <h3 id="medal-name">{badge.name}</h3>
        {badge.unlocked_at
          ? <time dateTime={badge.unlocked_at}>{t('获得于 ', 'Earned ')}{date(badge.unlocked_at)}</time>
          : <span>{t('尚未解锁', 'Not yet earned')}</span>}
        <p>{badge.unlocked_at ? awardStories[badge.code]?.[language] ?? badge.description : badge.description}</p>
        {!badge.unlocked_at && <small>{t('解锁后，来读她留下的小记。', 'Earn this badge to read her note.')}</small>}
        {badge.secret && badge.unlocked_at && <small className="seal-goal">{badge.description}</small>}
        <footer>{selection?.titles[badge.code]}{badge.reward ? ' · ' + copy.common.coinAmount(number(badge.reward), badge.reward === 1) : ''}</footer>
      </div>
    </dialog>}
  </section>
}
