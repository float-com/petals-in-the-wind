import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Feather, Footprints, Shirt } from 'lucide-react'
import type { OutfitId } from './api'
import { useLanguage } from './i18n'
import { getRoomActions, lifePoses, movementCopy, roomPoseImage, type RoomAction } from './roomActions'
import type { Furnishing } from './lifeScene'
import { floorMap, type Point } from './floorPath'
import './room-movement.css'

const directions: Record<string, [number, number]> = {
  arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
}

const initialPlace = { x: 50, y: 86, duration: 0, left: false }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

export function useRoomWalk(disabled: boolean, onStart: () => void, keyboard = true, furniture?: Furnishing[]) {
  const floor = useRef<HTMLButtonElement>(null)
  const feet = useRef<HTMLSpanElement>(null)
  const timer = useRef<number>()
  const [place, setPlace] = useState(initialPlace)

  // Avoid rebuilding the navigation grid on every game clock update.
  const key = JSON.stringify(furniture?.map(({ code, x, y }) => ({ code, x, y })) ?? [])
  const map = useMemo(() => floorMap(JSON.parse(key)), [key])
  const [destination, setDestination] = useState<Point>()
  const [frozen, setFrozen] = useState(false)

  // Read the rendered feet so a second tap can redirect a walk in progress.
  function position() {
    const frame = floor.current!.getBoundingClientRect()
    const point = feet.current!.getBoundingClientRect()
    return {
      x: (point.left - frame.left) * 100 / frame.width,
      y: (point.top - frame.top) * 100 / frame.height,
      frame,
    }
  }

  function stop() {
    if (timer.current === undefined || !floor.current || !feet.current) return
    window.clearTimeout(timer.current)
    timer.current = undefined
    const { x, y } = position()
    setDestination(undefined)
    setPlace({ x, y, duration: 0, left: place.left })
  }

  function walkTo(targetX: number, targetY: number, arrive?: () => void, mode: 'manual' | 'auto' | 'initial' = 'manual') {
    if (disabled || !floor.current || !feet.current) return 0
    window.clearTimeout(timer.current)
    timer.current = undefined
    const current = position()
    // The rendered seat is inside the footprint. Walk out from the logical
    // approach point, including when the player interrupts mid-performance.
    if (!place.duration && furniture) Object.assign(current, { x: place.x, y: place.y })
    const { width, height } = current.frame
    const margin = Math.min(28, 30 * height / width, 15200 / width)
    // The rainy-night preview keeps the original large portrait and camera.
    const path = furniture ? map.route(current, { x: targetX, y: targetY }) :
      [{ x: clamp(targetX, margin, 100 - margin), y: clamp(targetY, 70, 92) }]
    if (!path.length) return 0
    if (mode === 'manual') onStart()
    const target = path[path.length - 1]
    const instant = mode === 'initial' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const runs = path.map(({ x, y }, i) => {
      const prev = path[i - 1] ?? current
      const pixels = Math.hypot((prev.x - x) * width, (prev.y - y) * height) / 100
      const duration = instant || pixels < 2 ? 0 : Math.round(pixels / (furniture ? width * .235 : clamp(width * .48, 200, 420)) * 1000)
      return { x, y, duration, left: x < prev.x }
    })
    const duration = runs.reduce((sum, run) => sum + run.duration, 0)
    setDestination(duration ? target : undefined)
    let index = 0
    function advance() {
      const run = runs[index++]
      if (!run) {
        timer.current = undefined
        setPlace({ ...target, duration: 0, left: false })
        setDestination(undefined)
        arrive?.()
        return
      }
      setPlace(run)
      if (run.duration) timer.current = window.setTimeout(advance, run.duration)
      else advance()
    }
    advance()
    return duration
  }

  function clickFloor(event: MouseEvent<HTMLButtonElement>) {
    if (!event.detail) return walkTo(initialPlace.x, initialPlace.y)
    const frame = event.currentTarget.getBoundingClientRect()
    walkTo((event.clientX - frame.left) * 100 / frame.width, (event.clientY - frame.top) * 100 / frame.height)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!furniture) return
    stop()
    setPlace(current => {
      const free = map.nearest(current)
      return free ? { ...current, ...free, duration: 0 } : current
    })
  }, [map])

  useEffect(() => {
    function camera(e: Event) { setFrozen((e as CustomEvent<boolean>).detail) }
    window.addEventListener('hutao:camera', camera)
    return () => window.removeEventListener('hutao:camera', camera)
  }, [])

  useEffect(() => {
    if (disabled) {
      stop()
      return
    }
    if (!keyboard || frozen) return
    function move(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return
      const direction = directions[event.key.toLowerCase()]
      if (!direction || !floor.current || document.querySelector('dialog[open], [aria-modal="true"]')) return
      const atFurniture = event.target instanceof Element && event.target.matches('button.furniture-piece')
      if (!atFurniture && event.target !== document.body && event.target !== floor.current && event.target !== feet.current?.parentElement) return
      const { frame, x, y } = position()
      if (frame.bottom < 80 || frame.top > window.innerHeight - 80) return
      event.preventDefault()
      walkTo(x + direction[0] * 9, y + direction[1] * 7)
    }
    window.addEventListener('keydown', move)
    return () => window.removeEventListener('keydown', move)
  })

  const style = {
    '--walk-x': place.x + 'cqw',
    '--walk-y': place.y + '%',
    '--walk-scale': 1 + (place.y - 86) * (furniture ? .004 : .014),
    '--target-x': (destination?.x ?? place.x) + 'cqw',
    '--target-y': (destination?.y ?? place.y) + '%',
    ...(furniture && { zIndex: Math.round(place.y * 10) + 10 }),
    '--walk-time': place.duration + 'ms',
  } as CSSProperties
  return { floor, feet, place, map, clickFloor, walkTo, stop, style, walking: !!place.duration, facing: place.duration && place.left ? 'left' : 'right' }
}

export function WalkHint() {
  const text = movementCopy[useLanguage().language]
  return <span className="scene-hint">
    <Footprints size={15} aria-hidden="true"/>
    <span className="wide-label">{text.move}</span>
    <span className="short-label">{text.shortMove}</span>
    <span className="walk-keys"> · {text.keys}</span>
  </span>
}

export function WalkFloor({ walk, disabled }: { walk: ReturnType<typeof useRoomWalk>; disabled: boolean }) {
  const text = movementCopy[useLanguage().language]
  return <button type="button" className="walk-floor" ref={walk.floor} onClick={walk.clickFloor}
    disabled={disabled} aria-label={text.move + ' · ' + text.keys} />
}

export function PoseRibbon({ outfit, active, perform }: {
  outfit: OutfitId
  active?: RoomAction
  perform: (id: RoomAction) => void
}) {
  const { language } = useLanguage()
  const [daily, setDaily] = useState(false)
  const words = movementCopy[language]
  const choices = daily ? lifePoses.map((id, i) => ({
    id, label: words.labels[i], src: roomPoseImage(outfit, id),
  })) : getRoomActions(outfit, language)
  return <>
    <div className="pose-tabs">
      <button type="button" aria-pressed={!daily} onClick={() => setDaily(false)}><Shirt size={15}/>{words.poses}</button>
      <button type="button" aria-pressed={daily} onClick={() => setDaily(true)}><Feather size={15}/>{words.daily}</button>
    </div>
    <div className={'pose-ribbon' + (daily ? ' daily-poses' : '')} role="group" aria-label={daily ? words.daily : words.poses}>
    {choices.map(({ id, src, label }) =>
      <button type="button" key={id} aria-pressed={active === id} onClick={() => perform(id)}>
        <img src={src} alt="" draggable={false} loading="lazy" decoding="async" />
        <span>{label}</span>
      </button>
    )}
    </div>
  </>
}
