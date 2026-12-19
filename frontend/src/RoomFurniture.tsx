import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { Armchair, Check, FlipHorizontal2, PackageOpen, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { networkWords } from './connectivity'
import { errorMessage, post, RequestError } from './api'
import { furnitureImage, useLocalizedData, type Furniture, type FurnitureCode, type RoomLayout } from './expansion'
import { approach, furnitureOverlaps, obstacle } from './roomGeometry'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'
import './room-furniture-art.css'

const furnitureHeight: Record<FurnitureCode, number> = {
  wooden_table: 70, red_lantern: 112, plum_bonsai: 103, bookshelf: 107, rug: 43, bed: 42, chair: 111, tea_table: 50,
}

export function FurnitureArt({ code, flipped = false, savedCake = false, active = false, foreground = false }: {
  code: FurnitureCode; flipped?: boolean; savedCake?: boolean; active?: boolean; foreground?: boolean
}) {
  const height = furnitureHeight[code]
  const clip = useId()
  // The quilt, arms and table tops belong in front of the seated sprite.
  // Clip the same texture to keep each carved edge registered after flipping.
  const rim = code === 'bed' ? 'M42 29Q43 13 51 12H100V42H0V30Z'
    : code === 'chair' ? 'M0 40Q23 40 18 68L15 82H0Z M100 40Q77 40 82 68L85 82H100Z'
    : 'M0 27Q48 40 100 27V75H0Z'
  const fit = code === 'rug' ? 'none' : 'xMidYMax meet'
  return <svg viewBox={`0 0 100 ${height}`} aria-hidden="true" preserveAspectRatio={fit}>
    <g transform={flipped ? 'translate(100 0) scale(-1 1)' : undefined}>
      {foreground && <defs><clipPath id={clip}><path d={rim}/></clipPath></defs>}
      <image href={furnitureImage(code)} width="100" height={height} preserveAspectRatio={fit}
        clipPath={foreground ? 'url(#' + clip + ')' : undefined}/>
      {!foreground && active && code === 'tea_table' &&
        <path className="furniture-steam" fill="none" stroke="#fff5db" strokeLinecap="round" d="M32 15q-4-4 0-8t0-6m33 13q4-4 0-8t0-6"/>}
      {savedCake && code === 'wooden_table' && <g transform="translate(20 24) rotate(4)" strokeLinejoin="round">
        <ellipse cy="3" rx="14" ry="4.5" fill="#452426" opacity=".6"/>
        <ellipse cy="1" rx="14" ry="5.3" fill="#fff1d3" stroke="#8f5037" strokeWidth=".85"/>
        <ellipse rx="11.8" ry="3.6" fill="#efbaa1" stroke="#c88854" strokeWidth=".5"/>
        <path d="M-8 -5 Q-11 1 -6 1 Q-4 4 0 2 Q6 4 7 0 Q11 -1 8 -5Z" fill="#e69d62" stroke="#944e3c" strokeWidth=".8"/>
        <path d="M-8 -6 Q-9 -9 -4 -9 Q-1 -13 4 -9 Q7 -10 8 -8 Q5 -7 7 -5 Q4 -4 7 -3 Q5 0 1 -1 Q-3 1 -5 -2 Q-12 -2 -8 -6Z" fill="#ffdea3" stroke="#a9543e" strokeWidth=".8"/>
        <path d="M-2 -7 Q-1 -10 1 -7 Q5 -7 2 -5 Q3 -2 0 -4 Q-4 -2 -3 -5 Q-6 -7 -2 -7" fill="#d55853"/>
        <circle cy="-6" r="1" fill="#fff2b9"/>
        <path d="M8 0l1 -1 1 1M10 -2l1 -.5" stroke="#fff0ac" strokeWidth="1.2"/>
      </g>}
    </g>
  </svg>
}

const roomLimit = 8

type Point = Pick<Furniture, 'x' | 'y'>
type Changes = Partial<Pick<Furniture, 'x' | 'y' | 'placed' | 'flipped'>>

export function useRoomFurniture(seed?: RoomLayout) {
  const { language } = useLanguage()
  const layout = useLocalizedData<RoomLayout>('/room/layout', undefined, seed)
  const [pending, setPending] = useState<FurnitureCode>()
  const [failure, setFailure] = useState<unknown>()
  const [draft, setDraft] = useState<{ item: Furniture; changes: Changes }>()
  const [selected, select] = useState<FurnitureCode>()
  // Translated names can arrive later. Removing the geometry in the meantime
  // cancels the current walking route and unseats the actor.
  const furniture = layout.lastData?.furniture ?? []
  const placed = furniture.filter(item => item.placed)
  const active = placed.find(item => item.code === selected) ?? placed[0]
  const currentLanguage = useRef(language)
  currentLanguage.current = language

  async function save(item: Furniture, changes: Changes) {
    if (pending) return
    setPending(item.code)
    setFailure(undefined)
    setDraft(undefined)
    try {
      const updated = await post<RoomLayout>('/room/layout', { code: item.code, placed: item.placed, ...changes }, language)
      if (language === currentLanguage.current) layout.replace(updated)
      else layout.refresh()
      select(item.code)
    } catch (error) {
      setFailure(error)
      if (error instanceof RequestError && error.key === 'connection') setDraft({ item, changes })
      else layout.refresh()
    } finally {
      setPending(undefined)
    }
  }

  return {
    furniture, placed, pending, save, select, active, loading: !layout.lastData && !layout.error,
    retry: draft ? () => save(draft.item, draft.changes) : undefined,
    discard() {
      setDraft(undefined)
      setFailure(undefined)
      layout.refresh()
    },
    error: failure ? errorMessage(failure, language) : layout.error,
  }
}

const reactions = {
  wooden_table: { pose: 'heart', effect: '♨' },
  red_lantern: { pose: 'wave', effect: '✦' },
  plum_bonsai: { pose: 'shy', effect: '❀' },
  bookshelf: { pose: 'wave', effect: '♪' },
  bed: { pose: 'sleep', effect: 'z' },
  chair: { pose: 'heart', effect: '♪' },
  tea_table: { pose: 'heart', effect: '♨' },
  rug: { pose: 'sleep', effect: 'z' },
} as const

interface FurnitureProps {
  layout: ReturnType<typeof useRoomFurniture>
  decorating: boolean
  savedCake?: boolean
  activeCode?: FurnitureCode
  onReact: (code: FurnitureCode, pose: typeof reactions[FurnitureCode]['pose'], x: number, y: number) => void
}

function constrain(item: Furniture, x: number, y: number): Point {
  const { min_x, max_x, min_y, max_y } = item.placement
  return {
    x: Math.max(min_x, Math.min(max_x, Math.round(x))),
    y: Math.max(min_y, Math.min(max_y, Math.round(y))),
  }
}

const nudges: Record<string, [number, number]> = {
  ArrowUp: [0, -2], ArrowDown: [0, 2], ArrowLeft: [-2, 0], ArrowRight: [2, 0],
}

interface Drag {
  code: FurnitureCode
  pointer: number
  left: number
  top: number
  scene: DOMRect
}

export function RoomFurniture({ layout, decorating, savedCake, activeCode, onReact }: FurnitureProps) {
  const { language } = useLanguage()
  const room = expansionCopy[language].room
  const drag = useRef<Drag>()
  const [preview, setPreview] = useState<Point>()
  const [effect, setEffect] = useState<{ code: FurnitureCode; id: number }>()

  useEffect(() => {
    if (activeCode && !decorating) setEffect({ code: activeCode, id: Date.now() })
    else setEffect(undefined)
  }, [activeCode, decorating])

  useEffect(() => {
    if (!effect) return
    const timer = window.setTimeout(() => setEffect(undefined), 1900)
    return () => window.clearTimeout(timer)
  }, [effect])

  useEffect(() => {
    drag.current = undefined
    setPreview(undefined)
  }, [decorating, language])

  function start(e: PointerEvent<HTMLButtonElement>, item: Furniture) {
    if (!decorating || layout.pending || !e.isPrimary || e.button !== 0 || drag.current) return
    e.stopPropagation()
    if (e.pointerType === 'touch') e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const scene = e.currentTarget.closest('.room-scene')!.getBoundingClientRect()
    drag.current = { code: item.code, pointer: e.pointerId, left: e.clientX, top: e.clientY, scene }
    layout.select(item.code)
  }

  function move(e: PointerEvent<HTMLButtonElement>, item: Furniture, finish: boolean) {
    const origin = drag.current
    if (!origin || origin.pointer !== e.pointerId || origin.code !== item.code) return
    e.stopPropagation()
    // A finger can drift several pixels between pressing and selecting a piece.
    const tap = e.pointerType === 'touch' && Math.hypot(e.clientX - origin.left, e.clientY - origin.top) < 5
    const next = tap ? item : constrain(item,
      item.x + 100 * (e.clientX - origin.left) / origin.scene.width,
      item.y + 100 * (e.clientY - origin.top) / origin.scene.height,
    )
    if (!finish) {
      setPreview(next)
      return
    }
    drag.current = undefined
    setPreview(undefined)
    if (next.x === item.x && next.y === item.y) return
    if (layout.placed.some(other => other.code !== item.code && furnitureOverlaps({ ...item, ...next }, other))) return
    void layout.save(item, next)
  }

  function cancelDrag(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointer !== e.pointerId) return
    drag.current = undefined
    setPreview(undefined)
  }

  function interact(item: Furniture) {
    if (decorating) {
      layout.select(item.code)
      return
    }
    const { x, y } = approach(item)
    onReact(item.code, reactions[item.code].pose, x, y)
  }

  // Paint the rug below the other pieces, both in the room and in album snapshots.
  const ordered = [...layout.placed].sort((a, b) => Number(b.code === 'rug') - Number(a.code === 'rug') || a.y - b.y)
  const bounds = layout.active?.placement
  return <div className={'room-furniture' + (decorating ? ' is-editing' : '')}>
    {decorating && bounds && <div className="furniture-placement-area" aria-hidden="true"
      style={{ left: bounds.min_x + '%', top: bounds.min_y + '%',
        width: bounds.max_x - bounds.min_x + '%', height: bounds.max_y - bounds.min_y + '%' }} />}
    {decorating && ordered.filter(item => item.code !== layout.active?.code).map(item => {
      const footprint = obstacle(item)
      if (!footprint) return null
      return <div key={item.code} className="furniture-occupied-area" aria-hidden="true"
        style={{ left: footprint.left + '%', top: footprint.top + '%',
          width: footprint.right - footprint.left + '%', height: footprint.bottom - footprint.top + '%' }} />
    })}
    {ordered.map(item => {
      const point = drag.current?.code === item.code && preview ? preview : item
      const active = decorating && layout.active?.code === item.code
      const playing = !decorating && activeCode === item.code
      const sparks = effect?.code === item.code
      const overlap = decorating && preview && drag.current?.code === item.code &&
        layout.placed.some(other => other.code !== item.code && furnitureOverlaps({ ...item, ...point }, other))
      const layer = active && drag.current?.code === item.code ? 1051 : item.code === 'rug' ? 2 : Math.round(point.y * 10)
      const style = { left: point.x + '%', top: point.y + '%', zIndex: layer }
      return <div key={item.code} className="furniture-layer">
      <button type="button"
        className={'furniture-piece furniture-' + item.code + (active ? ' is-selected' : '') + (playing ? ' is-playing' : '') + (overlap ? ' has-overlap' : '')}
        style={style}
        aria-label={decorating ? room.editPiece(item.name) : item.name}
        aria-pressed={decorating ? active : undefined}
        onPointerDown={e => start(e, item)}
        onPointerMove={e => move(e, item, false)}
        onPointerUp={e => move(e, item, true)}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
        onKeyDown={e => {
          if (!decorating || !nudges[e.key]) return
          e.preventDefault()
          e.stopPropagation()
          const [dx, dy] = nudges[e.key]
          void layout.save(item, constrain(item, item.x + dx, item.y + dy))
        }}
        onClick={e => { e.stopPropagation(); interact(item) }}>
        <FurnitureArt code={item.code} flipped={item.flipped} savedCake={savedCake} active={playing} />
        {playing && sparks && <span key={effect.id} className="furniture-sparks" aria-hidden="true">
          {[0, 1, 2].map(index => <i key={index}>{reactions[item.code].effect}</i>)}
        </span>}
      </button>
      {playing && (item.code === 'bed' || item.code === 'chair' || item.code === 'tea_table' || item.code === 'wooden_table') &&
        <div className={'furniture-piece furniture-overlay furniture-' + item.code}
          style={{ ...style, zIndex: layer + 20 }} aria-hidden="true">
          <FurnitureArt code={item.code} flipped={item.flipped} active foreground />
        </div>}
      </div>
    })}
  </div>
}

export function DecorationPanel({ layout }: { layout: ReturnType<typeof useRoomFurniture> }) {
  const { language, number } = useLanguage()
  const text = expansionCopy[language]
  const room = text.room
  const item = layout.active
  return (
    <section className="surface room-tray decoration-tray" id="decorate" aria-labelledby="decoration-heading">
      <div className="room-tray-header">
        <h2 id="decoration-heading"><Armchair size={20} aria-hidden="true" />{room.decorate}</h2>
        <span className="decoration-count">{room.placed(number(layout.placed.length), number(roomLimit))}</span>
      </div>
      {layout.error && <p className="inline-error" role="alert">{layout.error}</p>}
      {layout.retry && <div className="furniture-tools">
        <button type="button" className="secondary-button retry-placement" onClick={layout.retry}>{networkWords[language].retry}</button>
        <button type="button" className="secondary-button" onClick={layout.discard}>{networkWords[language].discard}</button>
      </div>}
      {layout.loading && <p role="status">{text.loading}</p>}
      {!layout.loading && !layout.error && !layout.furniture.length &&
        <p>{room.noFurniture} <Link to="/shop">{room.visitShop}</Link></p>}
      {layout.furniture.length > 0 && <>
        <p className="furniture-help">{room.moveHelp}</p>
        <div className="room-tray-items decoration-items">
          {layout.furniture.map(piece => <button type="button" key={piece.code} className="secondary-button furniture-option"
            aria-pressed={item?.code === piece.code} aria-label={piece.placed ? room.editPiece(piece.name) : room.place(piece.name)}
            disabled={!!layout.pending} onClick={() => piece.placed ? layout.select(piece.code) : void layout.save(piece, { placed: true })}>
            <span className="decoration-swatch"><FurnitureArt code={piece.code} flipped={piece.flipped} /></span>
            <span>{piece.name}</span>
            {piece.placed && <span className="decoration-check"><Check size={13} aria-hidden="true" /></span>}
          </button>)}
        </div>
      </>}
      {item && <div className="furniture-tools">
        <strong>{item.name}</strong>
        <button type="button" className="secondary-button" disabled={!!layout.pending}
          onClick={() => void layout.save(item, { flipped: !item.flipped })}>
          <FlipHorizontal2 size={15} aria-hidden="true" />{room.flip}
        </button>
        <button type="button" className="secondary-button" disabled={!!layout.pending}
          onClick={() => void layout.save(item, { x: item.placement.x, y: item.placement.y, flipped: false })}>
          <RotateCcw size={15} aria-hidden="true" />{room.reset}
        </button>
        <button type="button" className="secondary-button" disabled={!!layout.pending}
          onClick={() => void layout.save(item, { placed: false })}>
          <PackageOpen size={15} aria-hidden="true" />{room.store(item.name)}
        </button>
      </div>}
    </section>
  )
}
