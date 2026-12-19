import { useRef, useState } from 'react'
import { Download, Star, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import { errorMessage, post, request } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { forgetLocal, imageFor, type Photo } from './albumFiles'
import { usePhotoSync } from './usePhotoSync'
import { offlineAlbum } from './offlineAlbum'
import './album.css'

async function photoData(photo: Photo, scope: string | null, language: 'en' | 'zh') {
  if (!photo.has_image) return imageFor(photo, scope)
  const blob = await request('/photos/' + photo.id + '/image', { language, responseType: 'blob' })
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function AlbumPage({ game }: { game: GameControls }) {
  const { language, date, time, number, copy } = useLanguage()
  const ui = useV2().albumUI
  const { data, error, refresh } = useLocalizedData<{ taken: number; photos: Photo[] }>('/photos/list', game.character?.game_date)
  const [active, setActive] = useState<Photo>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<unknown>()

  const [exporting, setExporting] = useState(false)
  const { syncing, syncFailure } = usePhotoSync(game, { photos: data?.photos, refresh })

  async function download() {
    if (!data) return
    setFailure(undefined)
    setExporting(true)
    try {
      const file = await offlineAlbum(data.photos, photo => {
        if (!game.isActive()) throw new DOMException('Inactive session', 'AbortError')
        return photoData(photo, game.saveScope, language)
      })
      if (!game.isActive()) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'petals-album.html'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch (reason) {
      setFailure(reason)
    } finally {
      setExporting(false)
    }
  }

  async function change(photo: Photo, remove: boolean) {
    if (remove && !window.confirm(ui.confirm)) return
    setFailure(undefined)
    setBusy(true)
    try {
      if (remove) {
        await request('/photos/' + photo.id, { method: 'DELETE', language })
        forgetLocal(photo, game.saveScope)
      } else {
        await post('/photos/favorite', { id: photo.id, favorite: !photo.favorite }, language)
      }
      refresh()
    } catch (reason) {
      setFailure(reason)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="room-heading"><h1>{ui.title}</h1>{data && <p>{ui.remaining} · {number(data.taken)} / 5</p>}</div>
    {data && data.photos.length > 0 && <div className="album-tools">
      <button className="secondary-button" disabled={busy || exporting || syncing} onClick={() => void download()}>
        <Download size={16} aria-hidden="true"/>{exporting ? ui.exporting : ui.export}
      </button>
    </div>}
    {!!syncFailure && <p className="inline-error" role="status">{ui.syncFailed} {errorMessage(syncFailure, language)} <button onClick={refresh}>{copy.common.retry}</button></p>}
    {(error || !!failure) && <p className="inline-error" role="alert">{error || errorMessage(failure, language)} <button onClick={() => { setFailure(undefined); refresh() }}>{copy.common.retry}</button></p>}
    {data && !data.photos.length && <Link className="surface empty-state" to="/">{ui.empty}</Link>}
    <div className="album-grid">
      {data?.photos.map(photo => {
        const src = imageFor(photo, game.saveScope)
        const caption = ui.moods[photo.line_id]
        return <article key={photo.id} className="surface album-print">
          <button className="album-image" disabled={!src} onClick={() => { setActive(photo); dialog.current?.showModal() }}>
            {src ? <img src={src} alt={caption} loading="lazy"/> : <span>{ui.local}</span>}
          </button>
          <div><time>{date(photo.created_at)} · {time(photo.created_at)}</time>
            <button disabled={busy || exporting || syncing} title={photo.favorite ? ui.unstar : ui.favorite} aria-pressed={photo.favorite} onClick={() => void change(photo, false)}><Star size={19} fill={photo.favorite ? '#f9b955' : 'none'}/></button>
            <button disabled={busy || exporting || syncing} title={ui.remove} onClick={() => void change(photo, true)}><Trash2 size={17}/></button>
          </div>
          <p>{caption}</p>
        </article>
      })}
    </div>
    <dialog ref={dialog} className="album-view" aria-label={ui.title} onClose={() => setActive(undefined)}>
      <button aria-label={ui.close} onClick={() => dialog.current?.close()}><X/></button>
      {active && <><img src={imageFor(active, game.saveScope) || undefined} alt={ui.moods[active.line_id]}/><p>{ui.moods[active.line_id]}</p></>}
    </dialog>
  </>
}
