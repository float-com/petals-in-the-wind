import { useCallback, useEffect, useRef, useState } from 'react'
import { ArchiveRestore, BookOpen, Camera, Check, Download, FileArchive, History, MessagesSquare, ShieldCheck, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { errorMessage, request } from './api'
import type { GameControls } from './App'
import { useLanguage } from './i18n'
import { usePhotoSync } from './usePhotoSync'
import {
  archiveHeaders, archiveName, checkFile, resetLocalSession, uploadArchive,
  type ArchiveStatus, type Counts, type Review,
} from './archiveTransfer'
import './saveArchive.css'

function ArchiveArt() {
  return <svg className="save-illustration" viewBox="0 0 260 160" aria-hidden="true">
    <defs>
      <linearGradient id="save-cover" x2=".6" y2="1">
        <stop stopColor="#df8b66"/><stop offset=".53" stopColor="#a24a48"/><stop offset="1" stopColor="#632c39"/>
      </linearGradient>
      <linearGradient id="save-page" x2=".15" y2="1">
        <stop stopColor="#fff7cd"/><stop offset=".68" stopColor="#f7d494"/><stop offset="1" stopColor="#ce8659"/>
      </linearGradient>
      <radialGradient id="save-wax" cx=".35" cy=".2" r=".8">
        <stop stopColor="#faac6a"/><stop offset=".7" stopColor="#bb423b"/><stop offset="1" stopColor="#762e38"/>
      </radialGradient>
    </defs>
    <ellipse cx="130" cy="140" rx="93" ry="9" fill="#6d282c" opacity=".16"/>
    <g stroke="#6b3936" strokeWidth="2.8" strokeLinejoin="round" transform="rotate(-7 121 84)">
      <rect x="51" y="37" width="152" height="94" rx="10" fill="url(#save-cover)"/>
      <rect x="55" y="32" width="145" height="94" rx="9" fill="url(#save-page)"/>
      <path d="M66 120h129m-111-5h109" stroke="#c77e4b" strokeWidth="1.5"/>
      <rect x="51" y="23" width="152" height="88" rx="10" fill="url(#save-cover)"/>
      <rect x="58" y="29" width="138" height="75" rx="6" fill="none" stroke="#f8cd87" strokeWidth="1.4"/>
      <path d="M77 25v85M56 46h14m-14 39h14" stroke="#783739"/>
      <g transform="rotate(18 143 65)">
        <rect x="112" y="10" width="77" height="72" rx="4" fill="#fff7d7"/>
        <path d="M118 16h65v53h-65z" fill="#91bec5" stroke="none"/>
        <circle cx="163" cy="32" r="10" fill="#fff5bc" stroke="none"/>
        <path d="m118 54 18-22 14 19 11-7 22 15v10h-65" fill="#558886" stroke="none"/>
        <path d="m118 55 20-5 21 9 24-8v18h-65" fill="#325961" stroke="none"/>
      </g>
      <rect x="83" y="56" width="96" height="65" rx="5" fill="url(#save-page)"/>
      <path d="m84 118 46-37 48 37" stroke="#bd7a4b" strokeWidth="1.6" fill="none"/>
      <path d="m85 58 46 36 46-36" fill="#fff0c3" stroke="#ac6548" strokeWidth="2"/>
      <circle cx="131" cy="92" r="16" fill="url(#save-wax)"/>
      <g fill="#fff0b7" stroke="none">
        {[0,72,144,216,288].map(n => <ellipse key={n} cx="131" cy="85" rx="3.3" ry="4" transform={'rotate(' + n + ' 131 92)'}/>)}
        <circle cx="131" cy="92" r="2"/>
      </g>
    </g>
    <path d="M28 58q22-1 27 13Q35 79 28 58m193 50q-6-17 14-22-2 17-14 22m-9 21q13-5 20 6-13 4-20-6" fill="#d77b79" stroke="#923f45" strokeWidth="1.6"/>
    <path d="m40 83 3 9 9 3-9 3-3 9-3-9-9-3 9-3zm181-60 3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill="#ffdc8a" stroke="#bf8049" strokeWidth="1.5"/>
  </svg>
}

function Totals({ data }: { data: Counts }) {
  const { language, number } = useLanguage()
  const zh = language === 'zh'
  return <>
    <dl className="save-totals">
      <div><dt><BookOpen size={15}/>{zh ? '日记' : 'Entries'}</dt><dd>{number(data.diaries)}</dd></div>
      <div><dt><MessagesSquare size={15}/>{zh ? '聊天' : 'Messages'}</dt><dd>{number(data.chats)}</dd></div>
      <div><dt><Camera size={15}/>{zh ? '原图' : 'Originals'}</dt><dd>{number(data.originals)}</dd></div>
    </dl>
    {data.photos > data.originals && <p className="save-warning">
      {zh ? '有 ' + number(data.photos - data.originals) + ' 张照片只有记录，缺少原图。'
        : number(data.photos - data.originals) + ' photo records have no original image.'}
    </p>}
  </>
}

type Job = 'download' | 'snapshot' | 'preview' | 'restore'

export default function SaveArchive({ game }: { game: GameControls }) {
  const { language, date, time } = useLanguage()
  const t = (cn: string, en: string) => language === 'zh' ? cn : en
  const [status, setStatus] = useState<ArchiveStatus>()
  const [reload, setReload] = useState(0)
  const [review, setReview] = useState<{ file: File; data: Review }>()
  const [confirmed, setConfirmed] = useState(false)
  const [job, setJob] = useState<Job>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const complete = useRef(false)
  const [restored] = useState(() => {
    try { return sessionStorage.getItem('hutao.restored') === '1' } catch { return false }
  })
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const result = useRef<HTMLElement>(null)
  const retry = useCallback(() => setReload(i => i + 1), [])
  const { syncing, syncFailure } = usePhotoSync(game, { onSynced: retry })
  const busy = !!job || syncing || !!game.pending
  const blocked = busy || !status
  const restore = t('从存档包恢复', 'Restore a save')
  const jobs = {
    download: t('正在打包…', 'Packing…'), snapshot: t('正在读取快照…', 'Reading snapshot…'),
    preview: t('正在核对存档…', 'Checking archive…'), restore: t('正在备份和恢复，请保持窗口打开…', 'Backing up and restoring. Keep this window open…'),
  }

  useEffect(() => {
    try { sessionStorage.removeItem('hutao.restored') } catch { /* storage disabled */ }
    const controller = new AbortController()
    setError('')
    void request<ArchiveStatus>('/save/status', { language, signal: controller.signal, headers: archiveHeaders })
      .then(setStatus).catch(e => { if (!controller.signal.aborted) setError(errorMessage(e, language)) })
    return () => controller.abort()
  }, [language, reload])
  useEffect(() => {
    if (error) result.current?.scrollIntoView({ block: 'nearest' })
  }, [error])
  useEffect(() => {
    if (review) heading.current?.focus()
  }, [review])
  useEffect(() => {
    if (job !== 'restore') return
    function warn(event: BeforeUnloadEvent) { if (!complete.current) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [job])

  function reset() {
    setReview(undefined)
    setConfirmed(false)
    setError('')
    setNotice('')
  }

  async function download(snapshot: boolean) {
    if (blocked) return
    setJob(snapshot ? 'snapshot' : 'download')
    setNotice('')
    setError('')
    try {
      const blob = await request(snapshot ? '/save/snapshot' : '/save/export', { headers: archiveHeaders, language, responseType: 'blob' })
      if (blob.type !== 'application/zip' || !blob.size) throw new Error()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = archiveName(snapshot)
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
      setNotice(t('已发起下载，请妥善保管 ZIP 文件。', 'Download started. Keep the ZIP file private.'))
    } catch (e) {
      setError(errorMessage(e, language))
    } finally { setJob(undefined) }
  }

  async function inspect(file: File) {
    if (blocked || !status) return
    reset()
    const problem = checkFile(file, status.limit)
    if (problem) {
      setError(problem === 'size' ? t('存档包过大。', 'The save archive is too large.') : t('请选择非空的 ZIP 文件。', 'Choose a non-empty ZIP file.'))
      return
    }
    setJob('preview')
    try {
      const data = await request<Review>('/save/preview', { ...uploadArchive(file), language })
      setReview({ data, file })
    } catch (e) {
      setError(errorMessage(e, language))
    } finally { setJob(undefined) }
  }

  async function replace() {
    if (!review || !confirmed || blocked) return
    setJob('restore')
    setError('')
    setNotice('')
    try {
      const result = await request<{ restored: boolean }>('/save/restore', {
        ...uploadArchive(review.file, review.data.confirmation), language,
      })
      if (!result.restored) throw new Error()
      resetLocalSession()
      // Discard all pre-restore React state and in-flight page reads.
      complete.current = true
      try { sessionStorage.setItem('hutao.restored', '1') } catch { /* storage disabled */ }
      window.location.reload()
    } catch (e) {
      reset()
      setError(errorMessage(e, language))
      setJob(undefined)
    }
  }

  return <section className="save-archive" aria-label={t('单机存档', 'Save archive')} aria-busy={busy}>
    {restored && <p className="save-success" role="status">
      <Check size={18}/>{t('存档已恢复。可下载恢复前的快照。', 'Save restored. You can download the previous save below.')}
    </p>}
    <article className="surface save-current">
      <div className="save-lead">
        <ArchiveArt/>
        <div><small>{t('本机存档', 'On this computer')} · {status?.version}</small>
          <h2>{t('把回忆带走', 'Take your memories with you')}</h2>
          <p>{t('把养成进度、日记、聊天、故事、收藏和相册原图一起装进 ZIP。', 'Pack your progress, journal, chats, stories, collections and original photos into one ZIP.')}</p>
        </div>
      </div>
      {status && <Totals data={status}/>}
      {!!syncFailure && <p className="save-warning">{t('本机照片尚未同步，请先打开相册重试。', 'Open the album to retry syncing local photos.')}</p>}
      <button className="primary-button save-download" disabled={blocked || !!syncFailure} onClick={() => void download(false)}>
        <Download size={18}/>{t('下载完整存档包', 'Download save archive')}
      </button>
      <p className="save-note">{t('含私人内容，文件未加密，请勿公开分享。', 'This file contains private messages and photos. It is not encrypted.')}</p>
      {status?.snapshot && <button className="secondary-button save-snapshot" disabled={blocked} onClick={() => void download(true)}>
        <History size={17}/>{t('下载上次恢复前的快照', 'Download pre-restore snapshot')}
      </button>}
    </article>
    <article className="surface save-restore">
      <h2 ref={heading} tabIndex={-1}><ArchiveRestore size={21}/>{review ? t('核对存档', 'Review archive') : restore}</h2>
      <input ref={input} type="file" accept=".zip,application/zip" hidden aria-label={restore} onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void inspect(file)
      }}/>
      {review ? <>
        <div className="save-file">
          <strong><FileArchive size={17}/><bdi>{review.file.name}</bdi></strong>
          <p>{date(review.data.created_at)} · {time(review.data.created_at)} · Lv. {review.data.level}</p>
        </div>
        <Totals data={review.data}/>
        <details><summary><ShieldCheck size={16}/>{t('版本和 SHA-256 校验通过', 'Version and SHA-256 verified')}</summary>
          <span>v{review.data.version} · ZIP</span><code>{review.data.sha256}</code>
        </details>
        <label className="save-consent">
          <input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)}/>
          <span>{t('我信任这个文件，确认用它替换本机进度。恢复前会自动备份。', 'I trust this file. Back up my current save, then replace it with this one.')}</span>
        </label>
        <div className="save-actions">
          <button className="secondary-button save-cancel" disabled={busy} onClick={reset}>{t('取消', 'Cancel')}</button>
          <button className="primary-button save-confirm" disabled={!confirmed || blocked || !!syncFailure} onClick={() => void replace()}>
            <ArchiveRestore size={17}/>{t('确认恢复', 'Restore save')}
          </button>
        </div>
      </> : <>
        <p>{t('换电脑时，把下载的存档包复制到这里。选择文件后，会先展示内容摘要。', 'Copy the ZIP to your new computer. Choose it here to review the contents before restoring.')}</p>
        <button className="save-choose" disabled={blocked} onClick={() => input.current?.click()}>
          <Upload size={25}/><strong>{t('选择存档包', 'Choose archive')}</strong>
          <span>ZIP · v{status?.supported?.[0] ?? status?.version}{status?.supported && status.supported.length > 1 ? `–${status.version}` : ''} · {status ? status.limit / 1048576 : '…'} MiB {t('以内', 'max')}</span>
        </button>
        <div className="save-info">
          <ShieldCheck size={20}/>
          <p>{t('请先关闭其他游戏窗口。恢复前会自动备份，可在这里下载最近一次快照。', 'Close other game windows first. An automatic snapshot is taken before each restore. Download the latest one here.')}</p>
        </div>
      </>}
    </article>
    <footer ref={result} className="save-result" aria-live="polite">
      {error && <p role="alert" className="save-warning">{error} {!status && <button onClick={retry}>{t('重试', 'Retry')}</button>}</p>}
      {!error && (job || syncing || notice) && <p role="status">{job ? jobs[job] : syncing ? t('正在同步相册…', 'Syncing photos…') : notice}</p>}
      <Link to="/album">{t('查看相册', 'View album')}</Link>
    </footer>
  </section>
}
