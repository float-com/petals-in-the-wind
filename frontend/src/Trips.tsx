import { TravelCharm } from './CurioCabinet'
import { useState } from 'react'
import { Camera, MapPin, Footprints, Bird, AudioLines, Flame, RotateCcw } from 'lucide-react'
import type { GameControls } from './App'
import { type Character } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { CharacterArt } from './art/CharacterArt'
import { TripScene, type Place } from './art/TripScene'
import './trips.css'

import { useSeconds, useServerState } from './useServerState'

import { Wisp } from './GhostCorner'

type Encounter = 'granny' | 'lost' | 'petal' | 'friend'
type Card = { location: Place; line: number; encounter: Encounter | null; encounter_line: number | null; created_at: string }
type Walks = { cards: Card[]; remaining: number; cooldown: number }
const places: Place[] = ['gate', 'market', 'trail', 'river']
const activity = {
  gate: { icon: Bird, response: 2 },
  market: { icon: Wisp, response: 2 },
  trail: { icon: AudioLines, response: 1 },
  river: { icon: Flame, response: 1 },
}

function Postcard({ card, game }: { card?: Card; game: GameControls }) {
  const { tripsUI: ui, outing, encounter } = useV2()
  const location = card?.location ?? 'gate'
  const [plays, setPlays] = useState(0)
  const { icon: Motif, response } = activity[location]
  return <article className="trip-card surface">
    <div className={'trip-view trip-' + location}>
      <TripScene place={location}/>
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
    <TravelCharm game={game} moment={1} event={data?.cards[index]?.created_at}/>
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
    <div className="trip-strip">{places.map(place => <div key={place} className={'trip-' + place}>
      <TripScene place={place}/>
      <span>{ui[place]}</span>
    </div>)}</div>
  </>
}
