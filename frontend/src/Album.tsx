import { useRef, useState } from 'react'
import { ArrowLeftRight, Download, House, PanelLeft, PanelRight, PinOff, Star, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import { errorMessage, post, request } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { forgetLocal, imageFor, type Photo } from './albumFiles'
import { usePhotoSync } from './usePhotoSync'
import { offlineAlbum } from './offlineAlbum'
import { FrameArt } from './WallPhotos'
import { arrange, sides, type Wall } from './wall'
import './album.css'
import { trinkets } from './adornments'
import { CharacterArt } from './art/CharacterArt'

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
  const { data, error, refresh, replace } = useLocalizedData<{ taken: number; photos: Photo[]; wall: Wall }>('/photos/list', game.character?.game_date)
  const [active, setActive] = useState<Photo>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<unknown>()

  const [exporting, setExporting] = useState(false)
  const { syncing, syncFailure } = usePhotoSync(game, { photos: data?.photos, refresh })

  const blocked = busy || exporting || syncing
  const wall = data?.wall
  async function hang(change: Parameters<typeof arrange>[1]) {
    if (!data || !wall || blocked) return
    setBusy(true)
    setFailure(undefined)
    try {
      const updated = await post<Wall>('/room/wall', arrange(wall, change), language)
      replace({ ...data, wall: updated })
    } catch (error) {
      setFailure(error)
      refresh()
    } finally {
      setBusy(false)
    }
  }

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
    const mounted = sides.some(side => wall?.[side]?.id === photo.id)
    if (remove && !window.confirm(mounted ? ui.confirmFrame : ui.confirm)) return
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
      <Link className="secondary-button" to="/"><House size={16} aria-hidden="true"/>{ui.backRoom}</Link>
      <button className="secondary-button" disabled={blocked} onClick={() => void download()}>
        <Download size={16} aria-hidden="true"/>{exporting ? ui.exporting : ui.export}
      </button>
    </div>}
    {!!syncFailure && <p className="inline-error" role="status">{ui.syncFailed} {errorMessage(syncFailure, language)} <button onClick={refresh}>{copy.common.retry}</button></p>}
    {(error || !!failure) && <p className="inline-error" role="alert">{error || errorMessage(failure, language)} <button onClick={() => { setFailure(undefined); refresh() }}>{copy.common.retry}</button></p>}
    {data && !data.photos.length && <Link className="surface empty-state" to="/">{ui.empty}</Link>}
    {data && wall && data.photos.length > 0 && <section className="album-wall surface" aria-label={ui.frames}>
      <div className="album-wall-heading"><h2>{ui.frames}</h2><p>{wall.left || wall.right ? ui.frameHelp : ui.frameTip}</p></div>
      <div className="wall-pair" aria-live="polite">
        {sides.map(side => {
          const picture = wall[side]
          const src = picture && imageFor(picture, game.saveScope)
          return <button type="button" key={side} disabled={!src}
            onClick={() => { if (picture) { setActive(picture); dialog.current?.showModal() } }}>
            <FrameArt src={src || null}/>
            <span>{ui[side]}<span className="sr-only"> · {picture ? src ? ui.moods[picture.line_id] : ui.frameMissing : ui.wallEmpty}</span></span>
          </button>
        })}
      </div>
      <div className="wall-rails" role="group" aria-label={ui.frames}>
        {(['sides', 'beam'] as const).map(rail => <button key={rail} data-rail={rail} aria-pressed={wall.rail === rail}
          disabled={blocked} onClick={() => { if (wall.rail !== rail) void hang(rail) }}>
          <span aria-hidden="true"><i/><i/></span>{ui[rail]}
        </button>)}
      </div>
    </section>}
    <div className="album-grid">
      {data?.photos.map(photo => {
        const src = imageFor(photo, game.saveScope)
        const caption = ui.moods[photo.line_id]
        return <article key={photo.id} className="surface album-print">
          <button className="album-image" disabled={!src} onClick={() => { setActive(photo); dialog.current?.showModal() }}>
            {src ? <img src={src} alt={caption} loading="lazy"/> : <span className="missing-print">
              {photo.outfit && (photo.accessory || photo.aura) &&
                <CharacterArt outfit={photo.outfit} accessory={photo.accessory} aura={photo.aura}/>}
              {ui.local}
            </span>}
          </button>
          <div><time>{date(photo.created_at)} · {time(photo.created_at)}</time>
            <button disabled={blocked} title={photo.favorite ? ui.unstar : ui.favorite} aria-pressed={photo.favorite} onClick={() => void change(photo, false)}><Star size={19} fill={photo.favorite ? '#f9b955' : 'none'}/></button>
            <button disabled={blocked} title={ui.remove} onClick={() => void change(photo, true)}><Trash2 size={17}/></button>
          </div>
          <p>{caption}</p>
          {(photo.accessory || photo.aura) && <p className="photo-style">
            {[photo.accessory, photo.aura].map(code => code && trinkets[code]?.[language === 'zh' ? 0 : 1]).filter(Boolean).join(' · ')}
          </p>}
          {wall && <footer className="wall-actions">{sides.map(side => {
            const here = wall[side]?.id === photo.id
            const swap = !here && wall[side] && (wall.left?.id === photo.id || wall.right?.id === photo.id)
            const label = here ? ui[side === 'left' ? 'offLeft' : 'offRight'] : swap ? ui.swap : side === 'left' ? ui.frameLeft : ui.frameRight
            const Icon = here ? PinOff : swap ? ArrowLeftRight : side === 'left' ? PanelLeft : PanelRight
            return <button type="button" key={side} data-side={side} data-mounted={here || undefined}
              aria-label={here ? ui[side] + " · " + ui.unframe : label}
              disabled={blocked || (!here && !src)} onClick={() => void hang({ side, photo: here ? null : photo })}>
              <Icon size={16} aria-hidden="true"/>{label}
            </button>
          })}</footer>}
        </article>
      })}
    </div>
    <dialog ref={dialog} className="album-view" aria-label={ui.title} onClose={() => setActive(undefined)}>
      <button aria-label={ui.close} onClick={() => dialog.current?.close()}><X/></button>
      {active && <><img src={imageFor(active, game.saveScope) || undefined} alt={ui.moods[active.line_id]}/><p>{ui.moods[active.line_id]}</p></>}
    </dialog>
  </>
}
