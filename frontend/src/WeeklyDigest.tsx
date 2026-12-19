import { useLayoutEffect, useRef, useState } from 'react'
import { Download, Flower2, Image, RefreshCw, Shirt, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { usePicture } from './usePicture'
import { favoriteText, picks, totals, weekSummary, type Digest } from './weekly'
import { drawWeek } from './weeklyCard'
import './weekly.css'

export default function WeeklyDigest({ today }: { today?: string }) {
  const { language, copy } = useLanguage()
  const { data, refresh, error } = useLocalizedData<Digest>('/diary/weekly', today)
  if (error) return <p role="alert" className="inline-error">{error} <button onClick={refresh}>{copy.common.retry}</button></p>
  if (!data) return <p className="empty-state" role="status">{language === 'zh' ? '正在整理这七天的回忆…' : 'Gathering seven days of memories…'}</p>
  return <DigestPage data={data} refresh={refresh}/>
}

function DigestPage({ data, refresh }: { data: Digest; refresh: () => void }) {
  const { language, copy, number, date } = useLanguage()
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const summary = weekSummary(data)
  const [illustration, setIllustration] = useState(false)
  const [file, setFile] = useState<Blob>()
  const [failed, setFailed] = useState(false)
  const photo = illustration ? undefined : data.highlight ?? undefined
  const { image, reload } = usePicture('/art/story/blossom.webp', photo)
  const canvas = useRef<HTMLCanvasElement>(null)
  const ready = image !== undefined && !(photo && !image)

  useLayoutEffect(() => {
    setFile(undefined)
    setFailed(false)
    if (!ready) return
    let active = true
    try {
      const card = canvas.current!
      drawWeek(card.getContext('2d')!, data, image ?? null, photo?.date)
      card.toBlob(blob => {
        if (!active) return
        if (blob) setFile(blob)
        else setFailed(true)
      }, 'image/png')
    } catch {
      setFailed(true)
    }
    return () => { active = false }
  }, [data, image, photo, ready])

  function save() {
    if (!file || !ready) return
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'petals-week-' + data.days[6].date + '.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      setFailed(true)
    }
  }

  return <section className="surface weekly" aria-labelledby="weekly-heading">
    <div className="week-pages">
      <header>
        <div><h2 id="weekly-heading">{t('梅下七日', 'Our week in bloom')}</h2><p>{summary.label}</p></div>
        <button className="secondary-button" type="button" onClick={refresh} aria-label={t('刷新周报', 'Refresh digest')}><RefreshCw size={16}/></button>
      </header>
      <h3>{summary[language]}</h3>
      <ol className="week-days">
        {data.days.map(d => <li key={d.date} data-together={d.together}>
          <time dateTime={d.date} aria-label={date(d.date) + ' · ' + (d.together ? t('相伴', 'Together') : t('安静的一天', 'Quiet day'))}>
            {d.together ? <Flower2 size={21} aria-hidden="true"/> : <i aria-hidden="true"/>}
            {d.date.slice(-2)}
          </time>
        </li>)}
      </ol>
      <dl className="week-totals">
        {totals.map(item => <div key={item.key}><dt>{item[language]}</dt><dd>{number(data[item.key])}</dd></div>)}
      </dl>
      <dl className="week-picks">
        {picks.map(item => <div key={item.key}>
          {item.key === 'food' ? <Utensils size={19} aria-hidden="true"/> : <Shirt size={19} aria-hidden="true"/>}
          <dt>{item[language]}</dt><dd>{favoriteText(data[item.key], language)}</dd>
        </div>)}
      </dl>
      {data.highlight ? <div className="week-picture">
        <label><input type="checkbox" checked={!illustration} onChange={e => setIllustration(!e.target.checked)}/>
          <Image size={17} aria-hidden="true"/>{t('使用高光照片', 'Include highlight')} · {date(data.highlight.date)}</label>
        <p>{t('优先选本周收藏的原图。取消勾选可改用插画。', 'Starred photos come first. Uncheck for an illustration.')}</p>
      </div> : <p>{data.photos
        ? <Link to="/album">{t('照片还缺原图，去相册同步', 'Visit the album to sync missing photos')}</Link>
        : <Link to="/">{t('这一周还没有相片，回小屋拍一张', 'Take a photo in the cottage for this week')}</Link>}</p>}
      <div className="week-export">
        <button type="button" className="primary-button" disabled={!ready || !file} onClick={save}><Download size={17}/>{t('下载双语周报', 'Save bilingual card')}</button>
        <small>{t('仅保存到本机', 'Saved locally')} · PNG</small>
      </div>
      {failed && <p className="inline-error" role="alert">{t('导出失败，请重试。', 'Export failed. Please retry.')} <button onClick={reload}>{copy.common.retry}</button></p>}
    </div>
    <div className="week-paper">
      <canvas ref={canvas} width="1080" height="1440" role="img" aria-label={t('中英双语陪伴周报预览', 'Bilingual weekly digest preview')} hidden={!ready || failed}/>
      {image === undefined ? <p role="status">{t('正在装裱…', 'Framing the card…')}</p>
        : image === null && <p role="status">{photo ? t('照片暂时打不开，可重试或取消勾选。', 'Photo unavailable. Retry or uncheck it.')
          : t('插画暂时打不开，已改用手绘梅枝。', 'Illustration unavailable. Using a painted branch.')} <button onClick={reload}>{copy.common.retry}</button></p>}
    </div>
  </section>
}
