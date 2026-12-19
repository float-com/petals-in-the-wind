import { shelfPositions } from './curios'
import type { OutfitId } from './api'
import { isWorkshop, WorkshopArt } from './art/WorkshopArt'
import { PlanTray } from './PlanTray'
import type { GameControls } from './App'
import { Shelf } from './CurioCabinet'
import type { Piece } from './curios'
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Armchair, BookOpen, Check, FlipHorizontal2, Flower2, PackageOpen, Play, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { networkWords } from './connectivity'
import { errorMessage, post, RequestError } from './api'
import { furnitureImage, useLocalizedData, type Furniture, type FurnitureCode, type RoomLayout } from './expansion'
import { furnitureOverlaps, obstacle, tallPieces, tallWidth } from './roomGeometry'
import { expansionCopy } from './expansionCopy'
import { duetText, duetTypes, pairFor, type Duet } from './furnitureDuets'
import { useLanguage } from './i18n'
import { WallPhotos } from './WallPhotos'
import { Bouquet } from './art/Bouquet'
import { useV2 } from './v2'
import './room-furniture-art.css'
import './furnitureDuets.css'

const furnitureHeight: Partial<Record<FurnitureCode, number>> = {
  wooden_table: 70, red_lantern: 112, plum_bonsai: 103, bookshelf: tallPieces.bookshelf.height, rug: 43, bed: 42, chair: 111, tea_table: 50,
}

function DeskLamp() {
  return <g className="duet-lamp" transform="translate(14 25)" stroke="#713f30" strokeWidth="1.4" strokeLinejoin="round">
    <ellipse cy="1" rx="11" ry="3.3" fill="#512839" opacity=".45" stroke="none"/>
    <g className="duet-halo" fill="#ffcf73" stroke="none">
      <circle cy="-12" r="12" opacity=".35"/><circle cy="-12" r="9" opacity=".5"/>
    </g>
    <path fill="#ad6950" d="M-4-7H4L5-3Q12-2 8 1H-8Q-12-2-5-3Z"/>
    <path fill="#fff1ad" d="M-5-19H5L8-6Q0-3-8-6Z"/>
    <path fill="#c36046" d="M-7-18Q-5-22 0-22Q5-22 7-18Z"/>
    <path d="M-6-18L-7-6M6-18L7-6M0-22V-24" strokeLinecap="round"/>
    <g className="duet-flame" stroke="none">
      <path fill="#f69d40" d="M0-7C-5-7-2-12 1-16Q6-7 0-7Z"/>
      <path fill="#ffffdc" d="M0-7Q-3-8 0-12Q3-8 0-7Z"/>
    </g>
    <path stroke="#ffc275" d="M-5-1H5" strokeLinecap="round"/>
  </g>
}

function Petals() {
  return <g className="duet-petals" stroke="#a54349" strokeWidth=".9" strokeLinejoin="round">
    {[[22, 40], [64, 49], [90, 27]].map(([x, y]) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="duet-petal">
          <path fill="#feb0a5" d="M0 0Q-8-1-5-5Q0-10 0 0Z"/>
          <path d="M-4-4L-2-2" stroke="#ffe5be" strokeLinecap="round"/>
        </g>
      </g>)}
  </g>
}

export function FurnitureArt({ code, petals, flipped = false, savedCake = false, active = false, foreground = false, duet, lampLit }: {
  code: FurnitureCode; petals?: boolean; flipped?: boolean; savedCake?: boolean; active?: boolean; foreground?: boolean
  duet?: Duet; lampLit?: boolean
}) {
  const height = furnitureHeight[code]
  const clip = useId()
  if (isWorkshop(code)) return <WorkshopArt code={code} flipped={flipped} active={active} foreground={foreground}/>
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
      {petals && !foreground && (code === 'tea_table' || code === 'wooden_table') && <g
        transform={code === 'tea_table' ? 'translate(10 17)' : 'translate(18 14)'}
        stroke="#a94c4d" strokeWidth=".54" fill="#ffd3c2">
        <path d="M0 0C-3-2-5 1-4 1Q-2 4 0 0ZM3 1Q6-2 8 0Q7 3 3 1Z"/>
        <path fill="#f98685" d="M65 2C63 1 59 3 62 4Q65 5 65 2Z"/>
      </g>}
      {!foreground && active && code === 'tea_table' &&
        <path className="furniture-steam" fill="none" stroke="#fff5db" strokeLinecap="round" d="M32 15q-4-4 0-8t0-6m33 13q4-4 0-8t0-6"/>}
      {!foreground && duet === 'tea' && code === 'plum_bonsai' && <Petals/>}
      {foreground && duet === 'tea' && code === 'tea_table' &&
        <g transform="translate(31 13)">
          <g className="duet-cup-petal">
            <path d="M3 0Q-1-5-4 0Q-2 3 3 0Z" fill="#ffaca4" stroke="#b04454" strokeWidth=".7"/>
          </g>
        </g>}
      {foreground && lampLit && code === 'wooden_table' && <DeskLamp/>}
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

const roomLimit = 12

type Point = Pick<Furniture, 'x' | 'y'>
type Changes = Partial<Pick<Furniture, 'x' | 'y' | 'placed' | 'flipped'>>

export function useRoomFurniture(game: GameControls, seed?: RoomLayout) {
  const { language } = useLanguage()
  const layout = useLocalizedData<RoomLayout>('/room/layout', undefined, seed)
  const [pending, setPending] = useState<FurnitureCode | 'plan'>()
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
    presets: layout.lastData?.presets ?? [],
    async plan(action: 'apply' | 'rename' | 'save', slot: number, revision: number, name?: string) {
      if (pending || game.pending) return false
      setPending('plan')
      setFailure(undefined)
      setDraft(undefined)
      try {
        const next = await game.mutateWithResult<{ character: import('./api').Character; layout: RoomLayout }>(
          '/room/presets', { action, slot, revision, name }, 'inline')
        if (next && language === currentLanguage.current) layout.replace(next.layout)
        else layout.refresh()
        if (next && action === 'apply') select(undefined)
        return !!next
      } finally { setPending(undefined) }
    },
    wall: layout.lastData?.wall, bouquet: layout.lastData?.bouquet, refresh: layout.refresh,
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

const effects: Record<FurnitureCode, string> = {
  wooden_table: '♨', red_lantern: '✦', plum_bonsai: '❀', bookshelf: '♪',
  bed: 'z', chair: '♪', tea_table: '♨', rug: 'z',
  plum_screen: '❀', goldfish_bowl: '○', music_box: '♪', incense_burner: '', plum_cushion: 'z',
  ink_stand: '✧', wind_chime: '♫', snack_cabinet: '♡',
}

interface FurnitureProps {
  petals?: boolean
  display?: Piece | null
  secondary?: Piece | null
  outfit?: OutfitId
  night?: boolean
  onCurio?: (line: string) => void
  scope: string | null
  layout: ReturnType<typeof useRoomFurniture>
  decorating: boolean
  savedCake?: boolean
  activeCode?: FurnitureCode
  duet?: Duet
  lampLit?: boolean
  onReact: (code: FurnitureCode) => void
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

export function RoomFurniture({ petals, display, secondary, outfit, night, onCurio, layout, scope, decorating, savedCake, activeCode, onReact, duet, lampLit }: FurnitureProps) {
  const { language } = useLanguage()
  const room = expansionCopy[language].room
  const drag = useRef<Drag>()
  const [preview, setPreview] = useState<Point>()
  const [effect, setEffect] = useState<{ code: FurnitureCode; id: number }>()

  useEffect(() => {
    if (activeCode && !decorating && !duet) setEffect({ code: activeCode, id: Date.now() })
    else setEffect(undefined)
  }, [activeCode, decorating, duet])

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
    onReact(item.code)
  }

  // Paint the rug below the other pieces, both in the room and in album snapshots.
  const ordered = [...layout.placed].sort((a, b) => Number(b.code === 'rug') - Number(a.code === 'rug') || a.y - b.y)
  const lantern = drag.current?.code === 'red_lantern' && preview ? preview : ordered.find(item => item.code === 'red_lantern')
  const bounds = layout.active?.placement
  const chime = drag.current?.code === 'wind_chime' && preview ? preview : ordered.find(item => item.code === 'wind_chime')
  const exhibits = [display, secondary].filter((item): item is Piece => !!item)
  const stands = shelfPositions(exhibits.length, lantern, chime)
  const pair = duet && !decorating ? pairFor(duet, ordered) : undefined
  const desk = duet === 'reading' && lampLit && activeCode === 'wooden_table' ? pair?.[1] : undefined
  const light = desk ? {
    '--duet-x': (desk.x + (desk.flipped ? 6.5 : -6.5)) + '%',
    '--duet-y': (desk.y - 18) + '%',
  } as CSSProperties : undefined
  return <div className={'room-furniture' + (decorating ? ' is-editing' : '')}
    data-duet={pair && duet} data-lit={desk ? true : undefined} style={light}>
    {onCurio && stands.map((pos, i) => <Shelf key={exhibits[i]} code={exhibits[i]} pos={pos} outfit={outfit}
      night={!!night} editing={decorating} touch={onCurio}/>)}
    {layout.wall && (layout.wall.left || layout.wall.right) && <WallPhotos wall={layout.wall} scope={scope}
      lantern={lantern} editing={decorating} refresh={layout.refresh}/>}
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
      const width = tallWidth(item.code, point.y)
      const style = { left: point.x + '%', top: point.y + '%', zIndex: layer, width: width && width + '%' }
      return <div key={item.code} className="furniture-layer">
      <button type="button"
        data-paired={pair?.includes(item) || undefined}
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
        <FurnitureArt code={item.code} petals={petals} flipped={item.flipped} savedCake={savedCake} active={playing} duet={pair && duet} />
        {playing && sparks && !pair && <span key={effect.id} className="furniture-sparks" aria-hidden="true">
          {[0, 1, 2].map(index => <i key={index}>{effects[item.code]}</i>)}
        </span>}
      </button>
      {layout.bouquet?.table === item.code && <div className="table-bouquet" data-table={item.code}
        style={{ ...style, left: (point.x + (item.flipped ? -1 : 1) * (item.code === 'tea_table' ? -3.9 : 5)) + '%', zIndex: layer + 22 }}>
        <Bouquet pair={layout.bouquet.pair}/>
      </div>}
      {playing && (item.code === 'bed' || item.code === 'chair' || item.code === 'tea_table' || item.code === 'wooden_table' || item.code === 'ink_stand') &&
        <div className={'furniture-piece furniture-overlay furniture-' + item.code}
          style={{ ...style, zIndex: layer + 20 }} aria-hidden="true">
          <FurnitureArt code={item.code} flipped={item.flipped} active foreground duet={pair && duet} lampLit={!!desk} />
        </div>}
      </div>
    })}
  </div>
}

export function FurnitureDuets({ layout, active, onPlay }: {
  layout: ReturnType<typeof useRoomFurniture>; active?: Duet; onPlay: (duet: Duet) => void
}) {
  const text = duetText[useLanguage().language]
  const buttons = duetTypes.map(duet => {
    const pair = pairFor(duet, layout.placed)
    if (!pair) return null
    const Icon = duet === 'tea' ? Flower2 : BookOpen
    const Action = active === duet ? RotateCcw : Play
    return <button type="button" key={duet} data-play-duet={duet} data-active={active === duet || undefined}
      disabled={!!layout.pending} onClick={event => {
        onPlay(duet)
        const scene = event.currentTarget.closest('.room-grid')?.querySelector('.room-scene')
        scene?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      }}>
      <Icon size={19} aria-hidden="true" />
      <span><strong>{text[duet]}</strong>
        <small>{pair[0].name} + {pair[1].name}</small>
      </span>
      {active === duet && <span className="sr-only">{text.replay}</span>}
      <Action size={15} aria-hidden="true" />
    </button>
  })
  if (!buttons.some(Boolean)) return null
  return <div className="furniture-duets" role="group" aria-label={text.stage} data-life-control>
    <strong>{text.stage}</strong>{buttons}
  </div>
}

export function DecorationPanel({ layout }: { layout: ReturnType<typeof useRoomFurniture> }) {
  const { language, number } = useLanguage()
  const text = expansionCopy[language]
  const room = text.room
  const item = layout.active
  const album = useV2().albumUI
  return (
    <section className="surface room-tray decoration-tray" id="decorate" aria-labelledby="decoration-heading">
      <div className="room-tray-header">
        <h2 id="decoration-heading"><Armchair size={20} aria-hidden="true" />{room.decorate}</h2>
        <span className="decoration-count">{room.placed(number(layout.placed.length), number(roomLimit))}</span>
      </div>
      {!!layout.furniture.length && <PlanTray layout={layout}/>}
      <Link className="decorate-album" to="/album">{album.frames} · {album.chooseFrames}</Link>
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
        <p className="furniture-help">{duetText[language].hint}</p>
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
