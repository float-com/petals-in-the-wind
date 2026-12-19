import { useRef, useState } from 'react'
import { Images, PinOff, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { imageFor } from './albumFiles'
import { errorMessage, post } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { arrange, frameWidth, hook, sides, type Side, type Wall } from './wall'
import './wall.css'

export function FrameArt({ src }: { src: string | null }) {
  return <svg viewBox="0 0 200 116" aria-hidden="true" stroke="#633629" strokeWidth="2" strokeLinejoin="round">
    <path d="M6 2H194Q198 2 198 6V110Q198 114 194 114H6Q2 114 2 110V6Q2 2 6 2Z" fill="#995334" strokeWidth="3"/>
    <path d="M4 5H196L187 13H13ZM4 6V110L13 102V14Z" fill="#e39e60" stroke="none"/>
    <path d="M5 110L15 101H185L195 110Z" fill="#c77c47" stroke="none"/>
    <path d="M13 12H187V104H13Z" fill="#6d372b"/>
    <path d="M9 9H191V107H9Z" fill="#f8dfae"/>
    <path d="M17 6H52M144 6H179M4 26V58M20 110H70M140 110H181" stroke="#ffcb82" strokeWidth="1.5" strokeLinecap="round"/>
    {src ? <image href={src} x="13" y="10" width="174" height="96" preserveAspectRatio="xMidYMid meet"/> :
      <path fill="#be7459" stroke="none" d="M100 63C76 87 66 55 91 56C69 37 101 26 100 50C117 27 132 54 108 57C133 65 111 87 100 63Z"/>}
    <path d="M6 18V6H19M181 6H194V18M194 98V110H181M19 110H6V98" fill="none" stroke="#ffe6a7" strokeWidth="3"/>
    <g transform="translate(186 103) rotate(-18)" fill="#cf5050" strokeWidth="1.25">
      {[0,72,144,216,288].map(a => <path key={a} transform={'rotate(' + a + ')'} d="M0 0C-9-3-5-12 0-9C6-12 8-3 0 0Z"/>)}
      <circle r="3.6" fill="#ffe49b"/>
    </g>
  </svg>
}

export function WallPhotos({ wall, scope, lantern, editing, refresh }: {
  wall: Wall; scope: string | null; lantern?: { x: number; y: number }; editing: boolean; refresh: () => void
}) {
  const ui = useV2().albumUI
  const { language, date } = useLanguage()
  const modal = useRef<HTMLDialogElement>(null)
  const [side, setSide] = useState<Side>()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState<unknown>()
  const photo = side && wall[side]
  const src = photo && imageFor(photo, scope)
  async function remove() {
    if (pending || !side) return
    setPending(true)
    setFailed(undefined)
    try {
      await post('/room/wall', arrange(wall, { side, photo: null }), language)
      modal.current?.close()
    } catch (err) {
      setFailed(err)
    } finally {
      setPending(false)
      refresh()
    }
  }

  return <>
    {sides.map(position => {
      const picture = wall[position]
      if (!picture) return null
      const { x, y, row } = hook(position, wall.rail, lantern)
      return <button type="button" key={position} className="wall-photo" data-side={position} data-rail={row}
        aria-label={ui[position] + ' · ' + ui.moods[picture.line_id]} aria-haspopup="dialog" data-life-control
        style={{ left: x + '%', top: y + '%', width: frameWidth + '%' }}
        disabled={editing || pending}
        onClick={event => {
          event.stopPropagation()
          setFailed(undefined)
          setSide(position)
          modal.current?.showModal()
        }}>
        <FrameArt src={imageFor(picture, scope)}/>
      </button>
    })}
    <dialog className="wall-view" ref={modal} data-life-control aria-label={ui.frames} onClose={() => setSide(undefined)}>
      {photo && (src ? <img src={src} alt={ui.moods[photo.line_id]}/> : <p>{ui.local}</p>)}
      {!!failed && <p role="alert">{errorMessage(failed, language)}</p>}
      <div>
        {side && photo && <>
          <p><strong>{ui[side]} · {date(photo.created_at)}</strong>{ui.moods[photo.line_id]}</p>
          <Link to="/album"><Images size={17}/>{ui.title}</Link>
          <button className="wall-remove" disabled={pending} onClick={() => void remove()}><PinOff size={17}/>{ui.unframe}</button>
        </>}
        <button className="wall-close" aria-label={ui.close} onClick={() => modal.current?.close()}><X size={20}/></button>
      </div>
    </dialog>
  </>
}
