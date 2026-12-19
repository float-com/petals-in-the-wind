import { useId, useState } from 'react'
import { Camera, MapPin, Footprints, Bird, AudioLines, Flame, RotateCcw } from 'lucide-react'
import type { GameControls } from './App'
import { type Character } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { CharacterArt, backgrounds } from './art/CharacterArt'
import './trips.css'

import { useSeconds, useServerState } from './useServerState'

import { Wisp } from './GhostCorner'

type Place = 'gate' | 'market' | 'trail' | 'river'
type Encounter = 'granny' | 'lost' | 'petal' | 'friend'
type Card = { location: Place; line: number; encounter: Encounter | null; encounter_line: number | null; created_at: string }
type Walks = { cards: Card[]; remaining: number; cooldown: number }
const scenes = { gate: backgrounds.hall, trail: backgrounds.greenhouse, market: backgrounds.cyber, river: backgrounds.cyber }
const places: Place[] = ['gate', 'market', 'trail', 'river']
const activity = {
  gate: { icon: Bird, response: 2 },
  market: { icon: Wisp, response: 2 },
  trail: { icon: AudioLines, response: 1 },
  river: { icon: Flame, response: 1 },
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
