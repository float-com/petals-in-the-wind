import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Flower2, Leaf, Waves } from 'lucide-react'
import { request } from './api'
import type { Photo } from './albumFiles'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { collectedLines, drawCard, frames, type CardPage, type Frame } from './keepsakeCard'
import type { PoetryBook } from './poetryText'
import './keepsake.css'

const frameIcons = { plum: Flower2, wave: Waves, ginkgo: Leaf }

function usePicture(art: string, photo?: Photo) {
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{ key: string; image: HTMLImageElement | null }>()
  const id = photo?.id
  const key = (id ? 'photo-' + id : art) + ':' + retry
  useEffect(() => {
    if (!id && !art) return
    const controller = new AbortController()
    const { signal } = controller
    async function read() {
      let url: string | undefined
      try {
        const image = new Image()
        if (id) {
          const file = await request('/photos/' + id + '/image', { signal, responseType: 'blob' })
          if (signal.aborted) return
          url = URL.createObjectURL(file)
        }
        image.src = url ?? art
        await image.decode()
        if (!signal.aborted) setResult({ key, image })
      } catch {
        if (!signal.aborted) setResult({ key, image: null })
      } finally {
        if (url) URL.revokeObjectURL(url)
      }
    }
    void read()
    return () => controller.abort()
  }, [key, id, art])
  return { image: result?.key === key ? result.image : undefined, reload: () => setRetry(n => n + 1) }
}

export default function KeepsakeEditor({ pages, initialPage }: { pages: CardPage[]; initialPage: number }) {
  const { language, copy, date, time, number } = useLanguage()
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const poems = useLocalizedData<PoetryBook>('/poetry')
  const album = useLocalizedData<{ photos: Photo[] }>('/photos/list')
  const [index, setIndex] = useState(Math.min(initialPage, pages.length - 1))
  const [lineIndex, setLineIndex] = useState(0)
  const [verseId, setVerseId] = useState<string>()
  const [photoId, setPhotoId] = useState('')
  const [frame, setFrame] = useState<Frame>('plum')
  const [exportError, setExportError] = useState(false)
  const [png, setPng] = useState<Blob>()
  const preview = useRef<HTMLCanvasElement>(null)
  const page = pages[index] ?? pages[0]
  const excerpt = page?.lines[lineIndex] ?? page?.lines[0]
  const verses = collectedLines(poems.lastData?.poems ?? [])
  const verse = verseId === undefined ? verses[0] : verses.find(v => v.id === verseId)
  const photos = album.lastData?.photos.filter(item => item.has_image) ?? []
  const photo = photos.find(item => String(item.id) === photoId)
  const { image, reload } = usePicture(photo ? '' : page?.image, photo)
  const photoMissing = Boolean(photoId && (!photo || image === null))
  const ready = image !== undefined && !photoMissing
  const title = page?.title
  const line = verse?.line
  const photoDate = photo?.date

  // Prepare the exact preview for a single-tap download, even on mobile.
  // Never publish the result of a slower, superseded encoding.
  useLayoutEffect(() => {
    let current = true
    setExportError(false)
    setPng(undefined)
    if (!ready || !title || !excerpt) return
    try {
      const canvas = preview.current!
      drawCard(canvas.getContext('2d')!, frame, title, excerpt, line, image, photoDate)
      canvas.toBlob(file => {
        if (!current) return
        if (file) setPng(file)
        else setExportError(true)
      }, 'image/png')
    } catch {
      setExportError(true)
    }
    return () => { current = false }
  }, [frame, ready, image, title?.zh, title?.en, excerpt?.zh, excerpt?.en, line?.zh, line?.en, photoDate])

  function download() {
    if (!png || !ready) return
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(png)
      link.download = 'petals-keepsake.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      setExportError(true)
    }
  }

  if (!page) return <p>{t('点亮第一朵羁绊花，就能制作诗笺。', 'Open your first bond flower to make a card.')}</p>

  const loading = t('正在铺开信纸…', 'Preparing the paper…')
  const caption = [title.zh, title.en, excerpt.zh, excerpt.en, line?.zh, line?.en, photoDate].filter(Boolean).join(' · ')
  return <div className="keepsake-card">
    <div className="keepsake-preview">
      <canvas width="1080" height="1440" ref={preview} role="img" aria-label={caption} hidden={!ready}/>
      {!ready && <p role="status">{photoMissing
        ? t('这张照片暂时打不开。请重试，或改用故事插画。', 'This photo is unavailable. Retry or choose the story illustration.')
        : loading}</p>}
    </div>
    <div className="keepsake-tools">
      <header>
        <h3>{t('梅花诗笺纪念卡', 'Plum Blossom Keepsake')}</h3>
        <p>{t('摘一段往事，配上打油诗。双语图片只保存在你的设备上。', 'Pair a memory with a rhyme. The bilingual card is saved only to your device.')}</p>
      </header>
      <label htmlFor="card-story">{t('羁绊故事', 'Bond story')} · {t('已解锁 ', 'Unlocked ')}{number(pages.length)} / 8
        <select id="card-story" value={pages.indexOf(page)} onChange={e => { setIndex(Number(e.target.value)); setLineIndex(0) }}>
          {pages.map((item, i) => <option key={item.image} value={i}>{item.title[language]}</option>)}
        </select>
      </label>
      <label htmlFor="card-line">{t('故事摘句', 'Story excerpt')}
        <select id="card-line" value={page.lines.indexOf(excerpt)} onChange={e => setLineIndex(Number(e.target.value))}>
          {page.lines.map((entry, i) => <option key={i} value={i}>{number(i + 1)} · {entry[language]}</option>)}
        </select>
      </label>
      <div>
        <label htmlFor="card-verse">{t('打油诗佳句', 'Pocket poetry')}
          <select id="card-verse" disabled={!verses.length} value={verse?.id ?? ''} onChange={e => setVerseId(e.target.value)}>
            <option value="">{t('不配诗', 'No verse')}</option>
            {verses.map(item => <option key={item.id} value={item.id}>{item.title[language]} · {item.line[language]}</option>)}
          </select>
        </label>
        {poems.error ? <p role="status">{poems.error} <button onClick={poems.refresh}>{copy.common.retry}</button></p>
          : !poems.lastData ? <p>{loading}</p>
          : !verses.length && <p><Link to="/chat">{t('去聊天里对诗或猜灯谜，收录第一首诗。', 'Trade rhymes or solve riddles in Chat to collect a poem.')}</Link></p>}
      </div>
      <div>
        <label htmlFor="card-photo">{t('相册照片', 'Album photo')}
          <select id="card-photo" value={photoId} onChange={e => setPhotoId(e.target.value)}>
            <option value="">{t('使用故事插画', 'Story illustration')}</option>
            {photoId && !photo && <option value={photoId} disabled>{t('照片已失效', 'Photo unavailable')}</option>}
            {photos.map((item, i) => <option key={item.id} value={item.id}>{item.favorite ? '★ ' : ''}{number(i + 1)} · {date(item.created_at)} · {time(item.created_at)}</option>)}
          </select>
        </label>
        {album.error ? <p role="status">{album.error} <button onClick={album.refresh}>{copy.common.retry}</button></p>
          : !album.lastData ? <p>{loading}</p>
          : !album.lastData.photos.length ? <p><Link to="/">{t('回房间拍一张照片。', 'Take a photo in the room.')}</Link></p>
          : photos.length !== album.lastData.photos.length && <p><Link to="/album">{t('去相册同步缺少原图的照片。', 'Open the album to sync missing photos.')}</Link></p>}
        {photoMissing && <p><button onClick={() => { reload(); album.refresh() }}>{copy.common.retry}</button></p>}
        {!photoId && image === null && <p role="status">{t('插画暂时打不开，已换用手绘梅枝。', 'Illustration unavailable. Using a painted plum branch.')} <button onClick={reload}>{copy.common.retry}</button></p>}
      </div>
      <div className="keepsake-frames" role="group" aria-label={t('花纹边框', 'Border pattern')}>
        {(Object.keys(frames) as Frame[]).map(key => {
          const Icon = frameIcons[key]
          const option = frames[key]
          return <button key={key} data-frame={key} aria-pressed={key === frame} onClick={() => setFrame(key)}
            style={{ color: option.ink, backgroundColor: option.wash }}>
            <Icon size={17} aria-hidden="true"/>{option[language]}
          </button>
        })}
      </div>
      <button className="primary-button" data-export="keepsake" disabled={!png || !ready} onClick={download}>
        <Download size={17} aria-hidden="true"/>{t('保存纪念卡', 'Save card')} · PNG
      </button>
      {exportError && <p role="alert">{t('图片未能生成，请重试。', 'Couldn’t prepare the image. Please try again.')} <button onClick={reload}>{copy.common.retry}</button></p>}
    </div>
  </div>
}
