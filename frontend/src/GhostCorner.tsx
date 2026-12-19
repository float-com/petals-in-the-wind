import { requestId } from './requestId'
import { useEffect, useRef, useState } from 'react'
import { X, Pencil, Cookie, Gamepad2 } from 'lucide-react'
import type { GameControls } from './App'
import { type Character } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { CharacterArt, backgrounds } from './art/CharacterArt'
import type { Cue } from './lifeScene'
import { roomWisp, unlockedActs, wispText, type WispAct } from './wispCompanion'
import './trips.css'
import './wispCompanion.css'

import { useSeconds, useServerState } from './useServerState'

export type Pet = {
  name: string; has_custom_name: boolean; level: number; exp: number; mood: number; hunger: number
  feeds: number; cakes: number; played: boolean; hits: number; target: string | null; seconds: number
}

function ReadingLantern() {
  return <g className="wisp-light" stroke="#804333" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <circle className="wisp-glow" cx="10" cy="78" r="29" stroke="none" fill="#ffc957" opacity=".26" />
    <path fill="none" d="M2 65Q4 52 16 50L19 65" />
    <path fill="#ed7860" d="M2 65C-11 70-9 89 3 91H17C28 89 30 71 18 65Z" />
    <path fill="#ffce63" d="M7 65Q-4 77 7 91H13Q24 77 13 65Z" stroke="#ad5639" strokeWidth="1.5" />
    <path fill="#fff3b5" stroke="none" d="M10 70L12 76L16 78L12 80L10 86L8 80L4 78L8 76Z" />
    <path d="M3 64H17M3 92H17M10 92V99" strokeWidth="4" />
    <path d="M7 104L10 97L13 104Z" fill="#df6955" />
  </g>
}

function PlumPetal() {
  return <g stroke="#98434d" strokeWidth="2.1" strokeLinejoin="round">
    <g className="wisp-petal">
      <path d="M50 48Q58 51 70 57" fill="none" stroke="#825040" strokeLinecap="round" />
      <path d="M59 52Q65 40 77 44Q73 54 59 52Z" fill="#a4bd80" stroke="#76503e" />
      <path d="M61 53C77 46 95 52 84 62C88 76 68 78 61 53Z" fill="#fa979f" />
      <path d="M65 55Q75 57 79 63" fill="none" stroke="#ffe1c7" strokeLinecap="round" />
    </g>
    <path className="wisp-shed" fill="#fdb1ae" d="M75 64Q87 64 82 72Q74 77 75 64Z" />
  </g>
}

export function Wisp({ level = 1, act }: { level?: number; act?: WispAct }) {
  return <svg className="little-wisp" data-wisp-act={act} viewBox="0 0 100 92" role="presentation" aria-hidden="true">
    <path fill="#fff6ec" stroke="#ce746e" strokeWidth="3.5" d="M17 40C16 -3 83 -5 81 41C95 50 92 64 78 57Q74 74 86 80Q90 88 68 85C37 82 23 70 19 57C1 65 3 46 17 40Z"/>
    <g fill="#faaca4"><ellipse cx="27" cy="46" rx="7" ry="4"/><ellipse cx="70" cy="46" rx="7" ry="4"/></g>
    <path fill="none" stroke="#98434d" strokeWidth="4" strokeLinecap="round" d="M26 37L36 32M61 32L71 37M42 43Q44 50 49 45Q55 50 57 43"/>
    {level > 1 && <path fill="#e3a346" stroke="#a06b46" d="M15 18l6 -3 2 -7 3 7 7 2 -6 3 -3 7 -3 -7z"/>}
    {level > 2 && <path fill="#e06671" d="M51 65q-22-18-15 5l15-3q19 12 15-7z"/>}
    {level > 3 && <path fill="#ffcc68" stroke="#c17b4d" strokeWidth="2" d="M43 10L40 1l7 5 5-6 5 6 7-5-3 10Z"/>}
    {level > 4 && <path fill="#fff099" stroke="#eaab35" d="M80 25l3-10 3 10 9 3-9 3-3 9-3-9-9-3z"/>}
    {act === 'lantern' && <ReadingLantern/>}
    {act === 'petal' && <PlumPetal/>}
  </svg>
}

export function GhostCorner({ game, onName, onLevel, cue, flight, seed }: {
  seed?: Pet; game: GameControls; cue?: Cue; flight?: React.CSSProperties
  onName?: (name: string) => void; onLevel?: (level: number) => void
}) {
  const { tripsUI: ui, ghost } = useV2()
  const { copy, language } = useLanguage()
  const speech = wispText[language]
  const { data: pet, sync, error, refresh, received } = useServerState<Pet>('/ghost/status', game.character?.game_date, seed)
  const [name, setName] = useState<string>()
  const [line, setLine] = useState(0)
  const [reaction, setReaction] = useState<string>()
  const [trick, setTrick] = useState<WispAct>()
  const dialog = useRef<HTMLDialogElement>(null)
  const seconds = useSeconds(received, pet?.seconds)
  const customName = pet?.has_custom_name ? pet.name : ''
  const displayName = customName || ui.name
  useEffect(() => { onName?.(customName) }, [onName, customName])
  useEffect(() => { if (pet?.level) onLevel?.(pet.level) }, [onLevel, pet?.level])
  if (!pet) return error ? <button className="wisp-corner" onClick={refresh}>{ui.retry}</button> : null
  const active = !!pet.target && seconds > 0
  const acts = unlockedActs(pet.level)
  const helping = roomWisp(pet.level, game.character?.atmosphere?.period, cue)
  const showing = !active && trick && acts.includes(trick) ? trick : undefined
  const size = 52 + Math.min(6, pet.level - 1) * 5
  const unlocked = [...ghost.daily, ...ghost.level.slice(0, pet.level - 1)]
  function speak(next?: WispAct) {
    const count = next === 'lantern' ? speech.lanternLines.length :
      next === 'petal' ? speech.petalLines.length : unlocked.length
    setLine(last => next && next !== trick ? 0 : (last + 1) % count)
    setTrick(next)
    setReaction(undefined)
  }
  async function act(action: string, payload: object) {
    const next = await game.mutateWithResult<Pet & { character: Character }>('/ghost/' + action, payload)
    if (!next) return refresh()
    sync(next)
    setName(undefined)
    setTrick(undefined)
    setReaction(action === 'feed' ? (next.level > (pet?.level ?? 1) ? 'level' : 'fed') : undefined)
  }
  const target = pet.target
  const lines = showing === 'lantern' ? speech.lanternLines : speech.petalLines
  const message = active ? ghost.play[pet.hits % 4] :
    showing ? lines[line % lines.length] :
      reaction === 'level' ? ghost.level[(pet.level - 2) % 5] : reaction === 'fed' ? ui.fed : unlocked[line % unlocked.length]
  return <>
    <button type="button" className="wisp-corner" style={{width: size, ...flight}} aria-label={ui.ghost + ' · ' + displayName} onClick={() => {
      speak(helping)
      refresh()
      dialog.current?.showModal()
    }}>
      <Wisp level={pet.level} act={helping}/><span>{displayName}</span>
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
        <button key={line} className="wisp-float" aria-label={ui.ghost} onClick={() => speak(showing)}><Wisp level={pet.level} act={showing}/></button>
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
        {!!acts.length && <div className="wisp-tricks">
          {acts.map(act => <button key={act} type="button" data-trick={act} aria-pressed={showing === act}
            onClick={() => speak(act)}>{copy.common.level(String(act === 'lantern' ? 4 : 5))} · {speech[act]}</button>)}
        </div>}
        <div className="wisp-stats">
          <strong>{copy.common.level(String(pet.level))} · {pet.exp}/100</strong>
          <span>{copy.room.stats.mood} {pet.mood}</span><span>{copy.room.stats.hunger} {pet.hunger}</span>
        </div>
        <b>{ui.feed} · {pet.feeds} / 3</b>
        <div className="wisp-feeding">
          <button className="secondary-button" disabled={!pet.feeds || !!game.pending || (game.character?.coins ?? 0)<5} onClick={() => act('feed',{request_id: requestId(), food:'cookie'})}><Cookie size={15}/>{ui.cookie}</button>
          <button className="secondary-button" disabled={!pet.feeds || !!pet.cakes || !!game.pending} onClick={() => act('feed',{request_id: requestId(), food:'plum_cake'})}>{ui.cake} ×{pet.cakes}</button>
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
