import { useRef, useState } from 'react'
import { Camera, Star, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import { errorMessage, post, request, type Character } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { saveStorageKey } from './saveStorage'
import './album.css'

interface Photo {
  id: number
  token: string
  created_at: string
  favorite: boolean
  line_id: number
}

const photoKey = (token: string, scope: string | null) => saveStorageKey('photo.' + token, scope)

// An SVG loaded into a canvas cannot fetch its own image references.
async function inlineLayer(svg: SVGSVGElement) {
  const matrix = svg.getScreenCTM()
  if (!matrix) throw new Error('Missing room layer')
  const { x, y, width, height } = svg.viewBox.baseVal
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', String(width * 2))
  clone.setAttribute('height', String(height * 2))
  const parts = clone.querySelectorAll<SVGGraphicsElement>('g, image')
  svg.querySelectorAll<SVGGraphicsElement>('g, image').forEach((part, index) => {
    const style = getComputedStyle(part)
    parts[index].setAttribute('opacity', style.opacity)
    if (style.animationName === 'none') return
    const parent = part.parentElement as unknown as SVGGraphicsElement
    const parentMatrix = parent.getScreenCTM()
    const partMatrix = part.getScreenCTM()
    if (parentMatrix && partMatrix) {
      const { a, b, c, d, e, f } = parentMatrix.inverse().multiply(partMatrix)
      parts[index].setAttribute('transform', `matrix(${a} ${b} ${c} ${d} ${e} ${f})`)
    }
  })
  for (const image of clone.querySelectorAll('image')) {
    if (image.getAttribute('opacity') === '0') { image.remove(); continue }
    const response = await fetch(image.href.baseVal)
    if (!response.ok) throw new Error()
    const blob = await response.blob()
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
    image.setAttribute('href', data)
  }
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
  await image.decode()
  return { image, matrix, x, y, width, height }
}

function layerStyle(layer: Element, scene: HTMLElement) {
  const order = []
  let opacity = 1
  for (let node: Element | null = layer; node && node !== scene; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (style.zIndex !== 'auto') order.unshift(Number(style.zIndex))
    opacity *= Number(style.opacity)
  }
  return { order, opacity }
}

async function photograph(scene: HTMLElement) {
  const bg = scene.querySelector<HTMLImageElement>('.scene-art')!
  if (!bg.naturalWidth) await bg.decode()
  const frame = scene.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  const scale = Math.min(2, 840 / Math.max(frame.width, frame.height))
  canvas.width = Math.round(frame.width * scale)
  canvas.height = Math.round(frame.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  // Paint the exact visible lighting and weather frames before any async SVG
  // conversion. All layers use the same art coordinates, including phone crops.
  const cover = Math.max(frame.width / bg.naturalWidth, frame.height / bg.naturalHeight)
  const w = bg.naturalWidth * cover
  const h = bg.naturalHeight * cover
  const [x, y] = getComputedStyle(bg).objectPosition.split(' ').map(p => parseFloat(p) / 100)
  const paint = (image: HTMLImageElement | HTMLCanvasElement) =>
    scene.classList.contains('cottage') ? ctx.drawImage(image, 0, 0, frame.width, frame.height)
      : ctx.drawImage(image, (frame.width - w) * x, (frame.height - h) * y, w, h)
  paint(bg)
  scene.querySelectorAll<HTMLCanvasElement>('.weather-layer canvas').forEach(paint)
  ctx.save()
  for (const mote of scene.querySelectorAll<HTMLElement>('.scene-motes i')) {
    const rect = mote.getBoundingClientRect()
    const style = getComputedStyle(mote)
    ctx.globalAlpha = Number(style.opacity)
    ctx.fillStyle = style.backgroundColor
    ctx.beginPath()
    ctx.ellipse(rect.x - frame.x + rect.width / 2, rect.y - frame.y + rect.height / 2,
      rect.width / 2, rect.height / 2, .55, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  const hugging = scene.classList.contains('is-hugging') ||
    !!scene.querySelector('.room-character:is([data-pose="doze"],[data-pose="hug"])')
  const layers = [...scene.querySelectorAll<SVGSVGElement>('.furniture-piece svg, .room-character, .wisp-corner svg')]
    .filter(svg => !(hugging && svg.closest('.wisp-corner')) && svg.getClientRects().length &&
      getComputedStyle(svg).visibility === 'visible')
    .map(svg => ({ svg, ...layerStyle(svg, scene) }))
    .filter(layer => layer.opacity > 0)
    .sort((a, b) => {
      for (let i = 0; i < Math.max(a.order.length, b.order.length); i++) {
        const delta = (a.order[i] ?? 0) - (b.order[i] ?? 0)
        if (delta) return delta
      }
      return 0
    })
  const sprites = await Promise.all(layers.map(async ({ svg, opacity }) => ({ ...await inlineLayer(svg), opacity })))
  for (const { image, matrix, x, y, width, height, opacity } of sprites) {
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e - frame.left, matrix.f - frame.top)
    ctx.drawImage(image, x, y, width, height)
    ctx.restore()
  }
  return canvas.toDataURL('image/webp', .81)
}

export function CameraButton({ game }: { game: GameControls }) {
  const ui = useV2().albumUI
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function capture(scene: HTMLElement) {
    setBusy(true)
    setFailed(false)
    window.dispatchEvent(new CustomEvent('hutao:camera', { detail: true }))
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const token = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/, '$1-$2-$3-$4-$5')
    try {
      const image = await photograph(scene)
      if (!game.isActive()) return
      const key = photoKey(token, game.saveScope)
      localStorage.setItem(key, image)
      const result = await game.mutateWithResult<{ character: Character; photo: Photo }>('/photos/save', { token })
      if (!result) localStorage.removeItem(key)
    } catch {
      setFailed(true)
    } finally {
      window.dispatchEvent(new CustomEvent('hutao:camera', { detail: false }))
      setBusy(false)
    }
  }

  return <>
    <button className="camera-shutter" aria-label={ui.camera} title={ui.camera} disabled={busy || !!game.pending || !game.character}
      onClick={e => void capture(e.currentTarget.closest<HTMLElement>('.room-scene')!)}>
      <Camera size={18}/>
    </button>
    {failed && <button className="camera-error" role="alert" onClick={() => setFailed(false)}>{ui.storage}</button>}
  </>
}

function imageFor(photo: Photo, scope: string | null) {
  try { return localStorage.getItem(photoKey(photo.token, scope)) } catch { return null }
}

export function AlbumPage({ game }: { game: GameControls }) {
  const { language, date, time, number, copy } = useLanguage()
  const ui = useV2().albumUI
  const { data, error, refresh } = useLocalizedData<{ taken: number; photos: Photo[] }>('/photos/list', game.character?.game_date)
  const [active, setActive] = useState<Photo>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<unknown>()

  async function change(photo: Photo, remove: boolean) {
    if (remove && !window.confirm(ui.confirm)) return
    setFailure(undefined)
    setBusy(true)
    try {
      if (remove) {
        await request('/photos/' + photo.id, { method: 'DELETE', language })
        localStorage.removeItem(photoKey(photo.token, game.saveScope))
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
            <button disabled={busy} title={photo.favorite ? ui.unstar : ui.favorite} aria-pressed={photo.favorite} onClick={() => void change(photo, false)}><Star size={19} fill={photo.favorite ? '#f9b955' : 'none'}/></button>
            <button disabled={busy} title={ui.remove} onClick={() => void change(photo, true)}><Trash2 size={17}/></button>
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
