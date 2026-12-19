import { useEffect } from 'react'
import { ChevronRight, CloudRain, Flower2, MoonStar, RotateCcw, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { backgrounds, CharacterArt } from './art/CharacterArt'
import { languageLabels } from './copy'
import type { Reply } from './companion'
import { FurnitureArt } from './RoomFurniture'
import { useLanguage } from './i18n'
import { WeatherLayer } from './Life'
import type { RoomContext } from './lifeScene'
import { getRoomActions } from './roomActions'
import { useRoomWalk, WalkFloor } from './RoomMovement'
import { Wisp } from './GhostCorner'
import { sceneCopy, useRoomLife, type AnswerState } from './useRoomLife'

export function LifeAnswers({ answer, state }: { answer: (choice: Reply) => void; state?: AnswerState }) {
  const words = sceneCopy[useLanguage().language]
  if (state) return <div className="life-answers" data-life-control aria-live="polite">
    <button disabled={!state.failed} onClick={() => answer(state.choice)}>
      {state.failed ? words.retry : words.saving}
    </button>
  </div>
  return <div className="life-answers" data-life-control>
    <button onClick={() => answer('home')}><Flower2 size={15} />{words.home}</button>
    <button onClick={() => answer('busy')}><MoonStar size={15} />{words.busy}</button>
  </div>
}

// The preview runs the real director against a fixed scene, without a game session.
const context: RoomContext = {
  outfit: 'bunny', scene: 'hall', stats: { hunger: 70, mood: 80, energy: 22 },
  poses: getRoomActions('bunny', 'en').map(p => p.id),
  atmosphere: { period: 'late', weather: 'rain', season: 'autumn', day: '', season_new: false,
    season_token: '', anniversaries: [], collected: 0, total: 0 },
  furniture: [{ code: 'rug', x: 34, y: 92 }, { code: 'wooden_table', x: 81, y: 84 }],
  status: { stage: 3, nickname: '', days: 5, categories: ['care', 'chat'], greetings: true, autonomy: true, first_tea_pending: false,
    memories: [{ kind: 'food', key: 'plum_cake', count: 1, label: '', first_at: '', last_at: '' }] },
}

export function RainPreview() {
  const { language, setLanguage, copy } = useLanguage()
  const words = sceneCopy[language]
  const other = language === 'en' ? 'zh' : 'en'
  const navigate = useNavigate()
  const walk = useRoomWalk(false, () => {}, false)
  const life = useRoomLife({ context, walk, preview: true, blocked: false })
  const cue = life.frame?.cue
  const hugging = cue?.action === 'doze'
  const caption = life.ended ? words.ended : cue?.action === 'window' ? words.rain :
    walk.walking ? words.hello : life.text(language, words.ghost) || (hugging ? words.away : words.hello)
  useEffect(() => {
    window.scrollTo(0, 0)
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') navigate('/', { replace: true }) }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [navigate])
  return <main className="room-page rain-screen">
    <article className="rain-preview" aria-labelledby="rain-heading">
      <header>
        <span className="rain-seal"><CloudRain size={23}/></span>
        <div><small>23:00 · {words.prologue}</small><h1 id="rain-heading">{words.title}</h1></div>
        <button className="rain-language" onClick={() => setLanguage(other)} aria-label={copy.header.switchLanguage}>{languageLabels[other]}</button>
        <Link to="/" replace title={words.close} aria-label={words.close}><X size={21}/></Link>
      </header>
      <section className="room-scene stage-hall" data-scene="hall" data-life={cue?.action ?? 'listening'}>
        <img className="scene-art" src={backgrounds.hall} alt="" draggable={false}/>
        <div className="scene-shading" />
        <WeatherLayer a={context.atmosphere} scene="hall" />
        <WalkFloor walk={walk} disabled />
        {context.furniture.map(item => <div key={item.code} className={'rain-piece rain-' + item.code}
          style={{ left: item.x + '%', top: item.y + '%' }}>
          <FurnitureArt code={item.code} savedCake={cue?.savedCake}/>
        </div>)}
        {!hugging && <div className="rain-wisp" aria-hidden="true"><Wisp/></div>}
        <div className="actor-plane" style={walk.style}>
          <div className="character-button" data-facing={walk.facing}>
            <span className="scene-contact-shadow" />
            <span className="actor-feet" ref={walk.feet}/>
            <span className="actor-facing">
              <CharacterArt outfit={context.outfit} action={cue?.action} className="room-character" walking={walk.walking}/>
            </span>
          </div>
        </div>
      </section>
      <div className="rain-script">
        <div className="rain-caption" aria-live="polite">
          <strong><Flower2 size={16}/>{cue?.group && !walk.walking ? copy.characterName : words.title}</strong>
          <p key={caption}>{caption}</p>
        </div>
        {cue?.ask && <LifeAnswers answer={life.answer} />}
        <button className="rain-next" disabled={walk.walking} onClick={life.ended ? life.replay : life.next}>
          {life.ended ? <><RotateCcw size={15}/>{words.replay}</> : <>{words.skip}<ChevronRight size={16}/></>}
        </button>
      </div>
      <footer><span>{words.hint}</span><Link to="/" replace>{words.close}<ChevronRight size={14}/></Link></footer>
    </article>
  </main>
}
