import { type RefObject, useEffect, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import type { GameControls } from './App'
import { errorMessage, request, type Character } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { usePhotoSync } from './usePhotoSync'
import { useSound } from './Sound'
import './album.css'

// An SVG loaded into a canvas cannot fetch its own image references.
async function inlineLayer(svg: SVGSVGElement) {
  const matrix = svg.getScreenCTM()
  if (!matrix) throw new Error('Missing room layer')
  const { x, y, width, height } = svg.viewBox.baseVal
  const clone = svg.cloneNode(true) as SVGSVGElement
  const density = Math.max(2, Math.min(5, 480 / width))
  clone.setAttribute('width', String(width * density))
  clone.setAttribute('height', String(height * density))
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
  // At a step boundary the compositor can report two visible drawings (or
  // none). Keep one complete drawing together with its own fitted accessory.
  const steps = Array.from(clone.querySelectorAll<SVGGElement>('.stride-frame'))
  if (steps.length) {
    const active = steps.reduce((best, step) =>
      Number(step.getAttribute('opacity')) > Number(best.getAttribute('opacity')) ? step : best)
    active.style.animation = 'none'
    active.style.opacity = '1'
    active.setAttribute('opacity', '1')
    for (const step of steps) if (step !== active) step.remove()
  }
  for (const image of clone.querySelectorAll('image')) {
    if (image.getAttribute('opacity') === '0') { image.remove(); continue }
    if (image.href.baseVal.startsWith('data:image/webp;base64,')) continue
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
  const scale = 1440 / Math.max(frame.width, frame.height)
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
  const layers = [...scene.querySelectorAll<SVGSVGElement>('.weather-layer .cottage-detail, .curio-shelf > .shelf-mat, .wall-photo svg, .table-bouquet svg, .furniture-piece svg, .season-ornament svg, .room-character, .wisp-corner svg')]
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
  const encode = (quality: number) => new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob?.type === 'image/webp') resolve(blob)
      else reject(new Error('WebP unavailable'))
    }, 'image/webp', quality)
  })
  const shot = await encode(.88)
  return shot.size <= 1024 * 1024 ? shot : encode(.72)
}

interface Shot { token: string; image: Blob }

export function CameraButton({ game, stage, onSynced }: { game: GameControls; stage: RefObject<HTMLElement | null>; onSynced: () => void }) {
  const { play } = useSound()
  const ui = useV2().albumUI
  const { language, copy } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<{ error: unknown; shot?: Shot }>()
  usePhotoSync(game, { onSynced })
  const shutter = useRef<HTMLButtonElement>(null)
  const [aim, setAim] = useState(false)
  useEffect(() => {
    const shortcut = game.shortcut
    const button = shutter.current
    if (shortcut?.id === 'camera' && button && !button.disabled && shortcut.take()) {
      setAim(true)
      button.focus({ preventScroll: true })
      button.closest('.cottage-view')?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [game.shortcut, game.pending, game.character, busy])

  async function capture(scene: HTMLElement | null, shot?: Shot) {
    setBusy(true)
    setFailure(undefined)
    window.dispatchEvent(new CustomEvent('hutao:camera', { detail: true }))
    try {
      if (scene) {
        play('shutter')
        const bytes = crypto.getRandomValues(new Uint8Array(16))
        const token = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
        shot = { token, image: await photograph(scene) }
      }
      if (!shot || !game.isActive()) return
      const result = await request<{ character: Character }>('/photos/capture/' + shot.token, {
        method: 'PUT', body: shot.image, language,
      })
      if (game.isActive()) game.accept(result.character, language)
    } catch (error) {
      setFailure({ error, shot })
    } finally {
      window.dispatchEvent(new CustomEvent('hutao:camera', { detail: false }))
      setBusy(false)
    }
  }

  return <>
    <button ref={shutter} data-aim={aim || undefined} onBlur={() => setAim(false)}
      onKeyDown={e => { if (e.key === 'Escape') setAim(false) }} className="camera-shutter" aria-label={ui.camera} title={ui.camera} disabled={busy || !!game.pending || !game.character}
      onClick={() => { setAim(false); void capture(stage.current) }}>
      {aim && <span>{language === 'zh' ? '按快门拍照' : 'Press to capture'}</span>}
      <Camera size={18}/>
    </button>
    {failure && <div className="camera-error" role="alert">
      <span>{failure.shot ? errorMessage(failure.error, language) : ui.storage}</span>
      {failure.shot && <button disabled={busy || !!game.pending} onClick={() => void capture(null, failure.shot)}>{copy.common.retry}</button>}
      <button aria-label={ui.close} onClick={() => setFailure(undefined)}><X size={18}/></button>
    </div>}
  </>
}
