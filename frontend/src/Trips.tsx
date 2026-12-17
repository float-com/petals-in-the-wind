import { useEffect, useId, useRef, useState } from 'react'
import { Camera, MapPin, Footprints, X, Pencil, Cookie, Gamepad2, Bird, AudioLines, Flame, RotateCcw } from 'lucide-react'
import type { GameControls } from './App'
import { type Character, request, errorMessage } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { CharacterArt, backgrounds } from './art/CharacterArt'
import './trips.css'

type Place = 'gate' | 'market' | 'trail' | 'river'
type Encounter = 'granny' | 'lost' | 'petal' | 'friend'
type Card = { location: Place; line: number; encounter: Encounter | null; encounter_line: number | null; created_at: string }
type Walks = { cards: Card[]; remaining: number; cooldown: number }
type Pet = {
  name: string; has_custom_name: boolean; level: number; exp: number; mood: number; hunger: number
  feeds: number; cakes: number; played: boolean; hits: number; target: string | null; seconds: number
}
const scenes = { gate: backgrounds.hall, trail: backgrounds.greenhouse, market: backgrounds.cyber, river: backgrounds.cyber }
const places: Place[] = ['gate', 'market', 'trail', 'river']
const activity = {
  gate: { icon: Bird, response: 2 },
  market: { icon: Wisp, response: 2 },
  trail: { icon: AudioLines, response: 1 },
  river: { icon: Flame, response: 1 },
}

function useServerState<T>(path: string, date?: string) {
  const { language } = useLanguage()
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const version = useRef(0)
  const [received, setReceived] = useState(0)
  function sync(value: T) {
    version.current++
    setData(value)
    setReceived(Date.now())
    setError('')
  }
  useEffect(() => {
    const id = ++version.current
    const controller = new AbortController()
    request<T>(path, { language, signal: controller.signal })
      .then(result => { if (id === version.current) sync(result) })
      .catch(error => { if (!controller.signal.aborted && id === version.current) setError(errorMessage(error, language)) })
    return () => controller.abort()
  }, [path, date, language, reload])
  return { data, sync, error, received, refresh: () => setReload(value => value + 1) }
}

function useSeconds(received: number, seconds = 0) {
  const [now, setNow] = useState(Date.now)
  const end = received + seconds * 1000
  useEffect(() => {
    if (end <= Date.now()) {
      setNow(Date.now())
      return
    }
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= end) window.clearInterval(timer)
    }, 250)
    return () => window.clearInterval(timer)
  }, [end])
  return Math.max(0, Math.ceil((end - Math.max(now, received)) / 1000))
}

function RiverFair() {
  const glow = useId()
  return <svg className="trip-fair" viewBox="0 0 680 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id={glow}>
        <stop stopColor="#fff1a4" />
        <stop offset=".68" stopColor="#ffac60" />
        <stop offset="1" stopColor="#ef5847" />
      </radialGradient>
    </defs>
    <path fill="#32253d" d="M0 198V134l46 11 60-22 60 24 66-13 117 20 81-27 103 18 60-30 87 12v72Z"/>
    <path fill="none" stroke="#ffd58a" strokeWidth="6" strokeDasharray="4 9 3 4 4 14" d="M0 162h680M0 180h680"/>
    <path fill="#442436" d="M0 201Q340 48 680 201v25h-83Q340 98 83 226H0Z"/>
    <path stroke="#ac4d45" fill="none" strokeWidth="8" d="M0 185Q340 32 680 185"/>
    <path stroke="#ffbb60" fill="none" strokeWidth="3" d="M0 179Q340 26 680 179"/>
    <path fill="none" stroke="#562736" strokeWidth="3" d="M0 6Q340 93 680 6"/>
    {Array.from({length: 13}, (_,i) => {
      const x = 28 + i * 52
      return <g key={x} transform={`translate(${x},${50 - (x - 340) ** 2 / 2600})`}>
        <path stroke="#693135" strokeWidth="2" d="M0 0v50"/>
        <rect x="-14" y="9" width="28" height="32" rx="12" fill={'url(#' + glow + ')'} stroke="#b33d38"/>
        <path stroke="#ffedac" fill="none" d="M-5 11q-9 15 0 27M5 11q9 15 0 27"/>
        <path stroke="#6f2835" strokeWidth="4" d="M-6 8h12M-6 41h12"/>
        <path stroke="#ee6953" strokeWidth="4" d="M0 46v10"/>
      </g>
    })}
    {[85,164,246,465,560,603].map((x,i) => <g key={x} transform={`translate(${x} ${213 + i % 3 * 24})`}>
      <ellipse cy="4" rx="29" ry="3" fill="#ffc994" opacity=".5"/>
      <path fill="#ffbd76" stroke="#8f4140" d="M-19 -9l14 3q4 -9 5 -12l6 12 13 -3 -9 10h-20Z"/>
      <path fill="#fff7b9" d="M0 -6q-9 -4 0 -15q8 14 0 15Z"/>
    </g>)}
    <path d="M155 320q180 -90 370 0" fill="#925345" stroke="#e49e6b" strokeWidth="4"/>
  </svg>
}

function Postcard({ card, game }: { card?: Card; game: GameControls }) {
  const { tripsUI: ui, outing, encounter } = useV2()
  const location = card?.location ?? 'gate'
  const [plays, setPlays] = useState(0)
  const { icon: Motif, response } = activity[location]
  return <article className="trip-card surface">
    <div className={'trip-view trip-' + location} style={{ backgroundImage: 'url(' + scenes[location] + ')' }}>
      {location === 'river' && <RiverFair />}
      <CharacterArt className="trip-portrait" outfit={game.character?.outfit} pose={plays ? 'heart' : 'wave'} />
      {plays > 0 && <div key={plays} className="trip-motif" aria-hidden="true"><Motif /></div>}
      <strong><MapPin size={15} />{card ? ui[location] : ui.choose}</strong>
    </div>
    {card && <div className="trip-caption">
      <div className="trip-event">
        <b>{ui[`${location}Event`]}</b>
        <button className="secondary-button" onClick={() => setPlays(value => value + 1)}>
          {plays > 0 && <RotateCcw size={14} />}
          {plays ? ui.replay : ui[`${location}Action`]}
        </button>
      </div>
      <p aria-live="polite">{outing[location][plays ? response : card.line]}</p>
      {card.encounter && card.encounter_line !== null && <div className="trip-surprise">
        <b>{ui[card.encounter]}</b><p>{encounter[card.encounter][card.encounter_line]}</p>
      </div>}
    </div>}
  </article>
}

export function OutingPage({ game }: { game: GameControls }) {
  const { tripsUI: ui } = useV2()
  const { time } = useLanguage()
  const { data, sync, received, error, refresh } = useServerState<Walks>('/outing/today', game.character?.game_date)
  const seconds = useSeconds(received, data?.cooldown)
  const [index, setIndex] = useState(0)
  const tired = (game.character?.energy ?? 0) < 10
  async function walk() {
    const next = await game.mutateWithResult<Walks & { character: Character }>('/outing/go')
    if (next) {
      sync(next)
      setIndex(0)
    } else refresh()
  }
  return <>
    <div className="room-heading"><div><h1>{ui.title}</h1><p>{ui.hint}</p></div></div>
    <div className="trip-grid">
      <aside className="trip-controls surface">
        <strong><Footprints size={18} /> {ui.left} · {data?.remaining ?? '–'} / 3</strong>
        <button type="button" className="primary-button" disabled={!data?.remaining || !!game.pending || !!seconds || tired} onClick={walk}>{ui.go}</button>
        {data && (!data.remaining || seconds > 0 || tired) && <p role="status">{!data.remaining ? ui.empty : seconds ? ui.wait + ' ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : ui.energy}</p>}
        {error && <button className="secondary-button" onClick={refresh}>{error} · {ui.retry}</button>}
        {!!data?.cards.length && <section>
          <h2>{ui.today}</h2>
          {data.cards.map((entry,i) => <button key={entry.created_at} className="trip-log" aria-pressed={i === index} onClick={() => setIndex(i)}>
            <Camera size={16}/>{ui[entry.location]}<time>{time(entry.created_at)}</time>
          </button>)}
        </section>}
      </aside>
      <Postcard key={data?.cards[index]?.created_at} card={data?.cards[index] ?? data?.cards[0]} game={game}/>
    </div>
    <div className="trip-strip">{places.map(place => <div key={place} className={'trip-' + place} style={{backgroundImage: 'url(' + scenes[place] + ')'}}>
      {place === 'river' && <RiverFair />}
      <span>{ui[place]}</span>
    </div>)}</div>
  </>
}

export function Wisp({ level = 1 }: { level?: number }) {
  return <svg className="little-wisp" viewBox="0 0 100 92" role="presentation" aria-hidden="true">
    <path fill="#fff6ec" stroke="#ce746e" strokeWidth="3.5" d="M17 40C16 -3 83 -5 81 41C95 50 92 64 78 57Q74 74 86 80Q90 88 68 85C37 82 23 70 19 57C1 65 3 46 17 40Z"/>
    <g fill="#faaca4"><ellipse cx="27" cy="46" rx="7" ry="4"/><ellipse cx="70" cy="46" rx="7" ry="4"/></g>
    <path fill="none" stroke="#98434d" strokeWidth="4" strokeLinecap="round" d="M26 37L36 32M61 32L71 37M42 43Q44 50 49 45Q55 50 57 43"/>
    {level > 1 && <path fill="#e3a346" stroke="#a06b46" d="M15 18l6 -3 2 -7 3 7 7 2 -6 3 -3 7 -3 -7z"/>}
    {level > 2 && <path fill="#e06671" d="M51 65q-22-18-15 5l15-3q19 12 15-7z"/>}
    {level > 3 && <path fill="#ffcc68" stroke="#c17b4d" strokeWidth="2" d="M43 10L40 1l7 5 5-6 5 6 7-5-3 10Z"/>}
    {level > 4 && <path fill="#fff099" stroke="#eaab35" d="M80 25l3-10 3 10 9 3-9 3-3 9-3-9-9-3z"/>}
  </svg>
}

export function GhostCorner({ game, onName, flight }: { game: GameControls; onName?: (name: string) => void; flight?: React.CSSProperties }) {
  const { tripsUI: ui, ghost } = useV2()
  const { copy } = useLanguage()
  const { data: pet, sync, error, refresh, received } = useServerState<Pet>('/ghost/status', game.character?.game_date)
  const [name, setName] = useState<string>()
  const [line, setLine] = useState(0)
  const [reaction, setReaction] = useState<string>()
  const dialog = useRef<HTMLDialogElement>(null)
  const seconds = useSeconds(received, pet?.seconds)
  const customName = pet?.has_custom_name ? pet.name : ''
  const displayName = customName || ui.name
  useEffect(() => { onName?.(customName) }, [onName, customName])
  if (!pet) return error ? <button className="wisp-corner" onClick={refresh}>{ui.retry}</button> : null
  const active = !!pet.target && seconds > 0
  const size = 52 + Math.min(6, pet.level - 1) * 5
  const unlocked = [...ghost.daily, ...ghost.level.slice(0, pet.level - 1)]
  function speak() {
    setLine(last => (last + 1) % unlocked.length)
    setReaction(undefined)
  }
  async function act(action: string, payload: object) {
    const next = await game.mutateWithResult<Pet & { character: Character }>('/ghost/' + action, payload)
    if (!next) return refresh()
    sync(next)
    setName(undefined)
    setReaction(action === 'feed' ? (next.level > (pet?.level ?? 1) ? 'level' : 'fed') : undefined)
  }
  const target = pet.target
  const message = active ? ghost.play[pet.hits % 4] :
    reaction === 'level' ? ghost.level[(pet.level - 2) % 5] : reaction === 'fed' ? ui.fed : unlocked[line % unlocked.length]
  return <>
    <button type="button" className="wisp-corner" style={{width: size, ...flight}} aria-label={ui.ghost + ' · ' + displayName} onClick={() => {
      speak()
      refresh()
      dialog.current?.showModal()
    }}>
      <Wisp level={pet.level}/><span>{displayName}</span>
    </button>
    <dialog ref={dialog} className="wisp-panel" onClose={() => setName(undefined)}>
      <div className="wisp-title">
        {name === undefined ? <button onClick={() => setName(displayName)} aria-label={ui.rename}><b>{displayName}</b><Pencil size={15}/></button> :
          <form onSubmit={event => { event.preventDefault(); void act('rename', {name}) }}>
            <input aria-label={ui.rename} maxLength={16} value={name} onChange={event => setName(event.target.value)}/>
            <button disabled={!name.trim() || !!game.pending}>{ui.save}</button>
          </form>}
        <button aria-label={ui.close} onClick={() => dialog.current?.close()}><X size={18}/></button>
      </div>
      <div className="wisp-speech" aria-live="polite">
        <button key={line} className="wisp-float" aria-label={ui.ghost} onClick={speak}><Wisp level={pet.level}/></button>
        <p>{message}</p>
      </div>
      {error && <button onClick={refresh}>{error} · {ui.retry}</button>}
      {active && target ? <>
        <strong>{copy.common.secondsShort(String(seconds))} · {pet.hits} / 5</strong>
        <div className="wisp-hide" style={{backgroundImage:'url(' + backgrounds[game.character?.background ?? 'hall'] + ')'}}>
          <CharacterArt outfit={game.character?.outfit} />
          <button aria-label={ui.ghost} disabled={!!game.pending} onClick={() => act('play', {target})}
            style={{left: (pet.hits % 2 ? 65 : 6) + parseInt(target.slice(0,2),16)%14 + '%', top: 5 + parseInt(target.slice(2,4),16)%70 + '%'}}>
            <Wisp level={pet.level}/>
          </button>
        </div>
      </> : <>
        <div className="wisp-stats">
          <strong>{copy.common.level(String(pet.level))} · {pet.exp}/100</strong>
          <span>{copy.room.stats.mood} {pet.mood}</span><span>{copy.room.stats.hunger} {pet.hunger}</span>
        </div>
        <b>{ui.feed} · {pet.feeds} / 3</b>
        <div className="wisp-feeding">
          <button className="secondary-button" disabled={!pet.feeds || !!game.pending || (game.character?.coins ?? 0)<5} onClick={() => act('feed',{food:'cookie'})}><Cookie size={15}/>{ui.cookie}</button>
          <button className="secondary-button" disabled={!pet.feeds || !!pet.cakes || !!game.pending} onClick={() => act('feed',{food:'plum_cake'})}>{ui.cake} ×{pet.cakes}</button>
        </div>
        <small>{ui.bonus}</small>
        <div className="wisp-play">
          {pet.played ? <strong>{pet.hits === 5 ? ghost.play[4] + ' ' + ui.won : ghost.play[5]}</strong> : <small>{pet.level < 3 ? ui.lock : ui.rules}</small>}
          <button className="primary-button" disabled={pet.level < 3 || pet.played || !!game.pending} onClick={() => act('play', {})}><Gamepad2 size={17}/>{pet.played ? ui.done : ui.play}</button>
        </div>
      </>}
    </dialog>
  </>
}
