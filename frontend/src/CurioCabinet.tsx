import { useId, useState, type CSSProperties } from 'react'
import { ArrowLeft, Check, Coins, Footprints, GalleryVerticalEnd, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Character } from './api'
import type { GameControls } from './App'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { requestId } from './requestId'
import { names, pieces, remark, shelfHook, stories, type Piece } from './curios'
import { Butterfly, CurioArt } from './art/CurioArt'
import { Wisp } from './GhostCorner'
import './curios.css'

const labels = {
  zh: {
    title: '奇物武器架', back: '回到商店', collection: '奇物图鉴', index: '回到图鉴', home: '回小屋看看',
    note: '架上留一件，出门选一件。只添故事，不加战力。', pick: '挑一件奇物', buy: '收藏', low: '金币不足',
    display: '摆上展架', carry: '带去出游', clear: '从架上取下', leave: '取消随行', owned: '收藏于',
    locked: '尚未收藏', again: '再听一句', onWall: '陈列中', travel: '随行中',
    hints: ['夜里轻触展架，唤起红蝶与一簇暖光。', '开启声音，点一下，听铜铃的余韵。', '带去厨房，等糖葫芦出锅。',
      '夜读时提灯，阿飘会追着灯影转。', '携扇去聊天对诗，看看风往哪儿吹。', '试着穿上魔女装，带它一起出游。', '换上霓虹套装，和它击个掌。'],
  },
  en: {
    title: 'Curio cabinet', back: 'Back to shop', collection: 'Curio album', index: 'Back to collection', home: 'Visit the cottage',
    note: 'Display one, carry one. Every piece has a story and no combat stats.', pick: 'Pick a curio', buy: 'Collect', low: 'Not enough coins',
    display: 'Display', carry: 'Take along', clear: 'Take down', leave: 'Leave at home', owned: 'Collected',
    locked: 'Not collected yet', again: 'Tap to play', onWall: 'On display', travel: 'Traveling',
    hints: ['Tap the shelf at night for red butterflies and a warm glow.', 'Turn on sound and tap for a lingering chime.', 'Take it to the kitchen when the tanghulu is ready.',
      'Wisp circles the lamp when you read at night.', 'Bring a breeze to a poetry game in chat.', 'Take a walk in the witch outfit.', 'Try a high five in the neon outfit.'],
  },
}

export function CurioLink({ album = false }: { album?: boolean }) {
  const { language } = useLanguage()
  return <Link className="curio-link" to={(album ? '/collection' : '/shop') + '#curios'}>
    <GalleryVerticalEnd size={17} aria-hidden/>{album ? labels[language].collection : labels[language].title}
  </Link>
}

export function Sparks({ code }: { code: Piece }) {
  return <span className={'curio-sparks effect-' + code} aria-hidden>
    {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--spin': (i * 45 + 22) + 'deg', '--wait': (i%3) * .09 + 's' } as CSSProperties}>
      {code === 'homa' ? <Butterfly/> : code === 'fan' ? <b/> : code === 'paw' ? '▪' : '✦'}
    </i>)}
  </span>
}

function useGlimmer(code: Piece) {
  const { play } = useSound()
  const [pulse, setPulse] = useState(0)
  function flick() {
    play(code === 'bell' ? 'bell' : code === 'fan' ? 'page' : code === 'haw' ? 'tea' : 'pet')
    setPulse(n => n + 1)
  }
  return { pulse, flick }
}

export function CabinetPage({ game, album, offline }: { game: GameControls; album?: boolean; offline?: boolean }) {
  const { language, date, number, copy } = useLanguage()
  const t = labels[language]
  const rack = game.character?.curios
  const [code, choose] = useState<Piece>(rack?.display ?? 'homa')
  const { pulse, flick } = useGlimmer(code)
  if (!rack || !game.character) return <p role="status">{t.title} …</p>
  const index = pieces.indexOf(code)
  const owned = rack.owned[code]
  const price = rack.prices[code]
  const disabled = !!game.pending || offline
  const affordable = game.character.coins >= price
  const change = async (action: 'display' | 'carry' | 'buy') => {
    const next = await game.mutateWithResult<{ character: Character }>('/curios', {
      action, code: action !== 'buy' && rack[action] === code ? null : code,
      revision: rack.revision, request_id: requestId(),
    }, 'inline')
    if (next) flick()
  }
  return <section className="curio-page">
    <div className="room-heading">
      <div><Link to={album ? '/collection' : '/shop'}><ArrowLeft size={16}/>{album ? t.index : t.back}</Link>
        <h1>{album ? t.collection : t.title}</h1></div>
      <strong>{Object.keys(rack.owned).length} / {pieces.length}</strong>
    </div>
    <article className="curio-feature surface">
      <button type="button" className="curio-stage" onClick={flick} aria-label={t.again + ' · ' + names[language][code]}>
        <CurioArt code={code}/>{pulse > 0 && <Sparks key={pulse} code={code}/>}
        <span aria-hidden>{String(index + 1).padStart(2,'0')} / 07</span>
      </button>
      <div className="curio-story" aria-live="polite">
        <small><Sparkles size={16} aria-hidden/>{owned ? t.owned + ' · ' + date(owned) : t.locked}</small>
        <h2>{names[language][code]}</h2>
        <q>{remark(code, language, 0, game.character.outfit)}</q>
        <p>{t.hints[index]}</p>
        <div className="curio-actions">
          {owned ? <>
            <button type="button" className="secondary-button" data-cabinet="display" disabled={disabled}
              aria-pressed={rack.display === code} onClick={() => void change('display')}>
              <GalleryVerticalEnd size={16}/>{rack.display === code ? t.clear : t.display}</button>
            <button type="button" className="secondary-button" data-cabinet="carry" disabled={disabled}
              aria-pressed={rack.carry === code} onClick={() => void change('carry')}>
              <Footprints size={16}/>{rack.carry === code ? t.leave : t.carry}</button>
          </> : <button type="button" className="primary-button" data-cabinet="buy" disabled={disabled || !affordable} onClick={() => void change('buy')}>
            <Coins size={17}/>{affordable ? t.buy : t.low} · {copy.common.coinAmount(number(price), false)}</button>}
          {owned && <Link to="/">{t.home}</Link>}
        </div>
      </div>
    </article>
    <p>{t.note}</p>
    <div className="curio-list" role="group" aria-label={t.pick}>
      {pieces.map(key => <button key={key} type="button" className="surface" data-piece={key} disabled={!!game.pending}
        aria-pressed={code === key} onClick={() => choose(key)}>
        <CurioArt code={key}/><strong>{names[language][key]}</strong>
        <small>{rack.owned[key] ? <Check size={15} aria-label={t.owned}/> : <><Coins size={14}/>{rack.prices[key]}</>}
          {rack.display === key && <GalleryVerticalEnd size={15} aria-label={t.onWall}/>}
          {rack.carry === key && <Footprints size={15} aria-label={t.travel}/>}</small>
      </button>)}
    </div>
  </section>
}

export function Shelf({ code, lantern, editing, night, touch }: {
  code: Piece; lantern?: { x: number }; editing: boolean; night: boolean; touch: (phrase: string) => void
}) {
  const { language } = useLanguage()
  const { pulse, flick } = useGlimmer(code)
  const pos = shelfHook(lantern)
  const wood = 'rosewood' + useId().replace(/:/g, '')
  const short = code === 'fan' || code === 'bell'
  return <button type="button" className="curio-shelf" data-piece={code} data-life-control
    data-warm={night && (code === 'homa' || code === 'lamp')} aria-label={names[language][code]}
    disabled={editing} style={{ left: pos.x + '%', top: pos.y + '%' }}
    onClick={event => {
      event.stopPropagation()
      flick()
      touch(stories[language][code][0])
    }}>
    <svg viewBox="0 0 200 100" className="shelf-mat" aria-hidden>
      <defs>
        <linearGradient id={wood} x2="0" y2="100%">
          <stop stopColor="#693934"/><stop offset=".12" stopColor="#9c5240"/>
          <stop offset=".45" stopColor="#ffcf86"/><stop offset=".94" stopColor="#a45239"/>
          <stop offset="1" stopColor="#6d372c"/>
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="196" height="93" rx="10" fill={'url(#' + wood + ')'} stroke="#482426" strokeWidth="4"/>
      <path d="M12 16H188V83H12ZM8 86H192M10 10H190" fill="none" stroke="#ffcf86" strokeWidth="3"/>
      <path d="M49 85V55H60V85M144 85V55H155V85" fill="#81392d" stroke="#572726" strokeWidth="3"/>
      <g transform={short ? 'translate(46 -4) scale(.675)' : 'translate(10 -40) scale(1.125)'}>
        <CurioArt key={pulse} code={code} mounted/>
      </g>
      <path d="M3 84H197L190 96H10Z" stroke="#552729" strokeWidth="4" fill="#9d5235"/>
      <path d="M14 88H186" stroke="#f5b569" strokeWidth="3"/>
    </svg>
    {code === 'lamp' && (pulse || night) ? <span className="shelf-ghost" key={'w' + pulse}><Wisp level={1}/></span> : null}
    {pulse > 0 && <Sparks key={pulse} code={code}/>}
  </button>
}

export function TravelCharm({ game, moment, event }: { game: GameControls; moment: 0 | 1 | 2; event?: string }) {
  const { language } = useLanguage()
  const item = game.character?.curios?.carry
  if (!item) return null
  return <aside key={event} className="curio-bubble" role="status">
    <span><CurioArt code={item}/><Sparks code={item}/></span>
    <q>{item === 'haw' && moment === 0 ? (language === 'zh' ? '糖衣要趁热裹，晾凉了再分你一串！' : 'Dip them while the syrup is hot. This skewer is yours when it cools!') : remark(item, language, moment, game.character?.outfit)}</q>
  </aside>
}
