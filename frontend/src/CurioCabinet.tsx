import { useId, useState, type CSSProperties } from 'react'
import { ArrowLeft, Check, Coins, Footprints, GalleryVerticalEnd, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Character, OutfitId } from './api'
import type { GameControls } from './App'
import { useLanguage } from './i18n'
import { useSound } from './Sound'
import { requestId } from './requestId'
import { names, pieces, remark, polishNotes, type Piece } from './curios'
import { Butterfly, CurioArt } from './art/CurioArt'
import { Wisp } from './GhostCorner'
import './curios.css'

const labels = {
  zh: {
    title: '奇物武器架', back: '回到商店', collection: '奇物图鉴', index: '回到图鉴', home: '回小屋看看',
    note: '两件陈列，一件随行。每天可为其中一件展品拂尘，心情 +3、经验 +4。集齐十四件并累计拂尘七天，可获「往生堂剑阁主」。', pick: '挑一件奇物', buy: '收藏', low: '金币不足',
    secondary: '展架二', polish: '拂尘拭光', done: '今日已拂尘', days: '养护天数', display: '展架一', carry: '带去出游', clear: '从架上取下', leave: '取消随行', owned: '收藏于',
    locked: '尚未收藏', again: '再听一句', onWall: '陈列中', travel: '随行中',
    hints: ['夜里轻触展架，唤起红蝶与一簇暖光。', '开启声音，点一下，听铜铃的余韵。', '带去厨房，等糖葫芦出锅。',
      '夜读时提灯，阿飘会追着灯影转。', '携扇去聊天对诗，看看风往哪儿吹。', '试着穿上魔女装，带它一起出游。', '换上霓虹套装，和它击个掌。',
      '点亮龙纹，看枪锋聚起一簇火。',
      '点一下，等红绸随风舒展。',
      '点按唤起翠色灵光。',
      '轻敲竹节，看看红绳上的小葫芦。',
      '试试配圣诞套装，轻触落下霜星。',
      '换上海风来信，再看镜中的远帆。',
      '侦探装和月兔装各有一句秘密。'],
  },
  en: {
    title: 'Curio cabinet', back: 'Back to shop', collection: 'Curio album', index: 'Back to collection', home: 'Visit the cottage',
    note: 'Display two, carry one. Polish one exhibit a day for +3 mood and +4 XP. Collect all fourteen and polish on seven days for Armory Master.', pick: 'Pick a curio', buy: 'Collect', low: 'Not enough coins',
    secondary: 'Stand II', polish: 'Polish', done: 'Polished today', days: 'Care days', display: 'Stand I', carry: 'Take along', clear: 'Take down', leave: 'Leave at home', owned: 'Collected',
    locked: 'Not collected yet', again: 'Tap to play', onWall: 'On display', travel: 'Traveling',
    hints: ['Tap the shelf at night for red butterflies and a warm glow.', 'Turn on sound and tap for a lingering chime.', 'Take it to the kitchen when the tanghulu is ready.',
      'Wisp circles the lamp when you read at night.', 'Bring a breeze to a poetry game in chat.', 'Take a walk in the witch outfit.', 'Try a high five in the neon outfit.',
      'Tap to wake a flame along the scales.',
      'Tap to unfurl the silk.',
      'Tap for drifting jade sparks.',
      'Tap to swing the little gourd.',
      'Try the Christmas outfit and tap for frost.',
      'Pair with the seaside outfit to watch the sails.',
      'The detective and moon hare each have a clue.'],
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
      {code === 'homa' ? <Butterfly/> : code === 'fan' ? <b/> : code === 'paw' ? '▪' : code === 'frost' ? '❄' : code === 'jade' ? '✧' : '✦'}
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
  const [polished, mark] = useState<Piece>()
  const [code, choose] = useState<Piece>(rack?.display ?? 'homa')
  const { pulse, flick } = useGlimmer(code)
  if (!rack || !game.character) return <p role="status">{t.title} …</p>
  const index = pieces.indexOf(code)
  const owned = rack.owned[code]
  const price = rack.prices[code]
  const disabled = !!game.pending || offline
  const affordable = game.character.coins >= price
  const change = async (action: 'display' | 'secondary' | 'carry' | 'buy' | 'polish') => {
    const next = await game.mutateWithResult<{ character: Character }>('/curios', {
      action, code: action !== 'buy' && action !== 'polish' && rack[action] === code ? null : code,
      revision: rack.revision, request_id: requestId(),
    }, 'inline')
    if (next) {
      mark(action === 'polish' ? code : undefined)
      flick()
    }
  }
  return <section className="curio-page">
    <div className="room-heading">
      <div><Link to={album ? '/collection' : '/shop'}><ArrowLeft size={16}/>{album ? t.index : t.back}</Link>
        <h1>{album ? t.collection : t.title}</h1></div>
      <strong>{Object.keys(rack.owned).length} / {pieces.length}</strong>
    </div>
    <article className="curio-feature surface">
      <button type="button" className="curio-stage" data-polished={polished === code} data-piece={code} onClick={flick} aria-label={t.again + ' · ' + names[language][code]}>
        <CurioArt key={code + pulse} code={code}/>{pulse > 0 && <Sparks key={'spark-' + pulse} code={code}/>}
        <span aria-hidden>{String(index + 1).padStart(2,'0')} / {pieces.length}</span>
      </button>
      <div className="curio-story" aria-live="polite">
        <small><Sparkles size={16} aria-hidden/>{owned ? t.owned + ' · ' + date(owned) : t.locked}</small>
        <h2>{names[language][code]}</h2>
        <q>{polished === code ? polishNotes[code][language === 'zh' ? 0 : 1] : remark(code, language, 0, game.character.outfit)}</q>
        <p>{t.hints[index]}</p>
        <div className="curio-actions">
          {owned ? <>
            <button type="button" className="secondary-button" data-cabinet="display" disabled={disabled || rack.secondary === code}
              aria-pressed={rack.display === code} onClick={() => void change('display')}>
              <GalleryVerticalEnd size={16}/>{rack.display === code ? t.clear : t.display}</button>
            <button type="button" className="secondary-button" data-cabinet="secondary" disabled={disabled || rack.display === code}
              aria-pressed={rack.secondary === code} onClick={() => void change('secondary')}>
              <GalleryVerticalEnd size={16}/>{rack.secondary === code ? t.clear : t.secondary}</button>
            <button type="button" className="secondary-button" data-cabinet="carry" disabled={disabled}
              aria-pressed={rack.carry === code} onClick={() => void change('carry')}>
              <Footprints size={16}/>{rack.carry === code ? t.leave : t.carry}</button>
            {(rack.display === code || rack.secondary === code) && <button type="button" className="primary-button" data-cabinet="polish"
              disabled={disabled || rack.polished} onClick={() => void change('polish')}>
              <Sparkles size={16}/>{rack.polished ? t.done : t.polish}</button>}
          </> : <button type="button" className="primary-button" data-cabinet="buy" disabled={disabled || !affordable} onClick={() => void change('buy')}>
            <Coins size={17}/>{affordable ? t.buy : t.low} · {copy.common.coinAmount(number(price), false)}</button>}
          {owned && <Link to="/">{t.home}</Link>}
        </div>
      </div>
    </article>
    <p>{t.note} <strong>{t.days} · {number(rack.care_days)}</strong></p>
    <div className="curio-list" role="group" aria-label={t.pick}>
      {pieces.map(key => <button key={key} type="button" className="surface" data-piece={key} disabled={!!game.pending}
        aria-pressed={code === key} onClick={() => { choose(key); mark(undefined) }}>
        <CurioArt code={key}/><strong>{names[language][key]}</strong>
        <small>{rack.owned[key] ? <Check size={15} aria-label={t.owned}/> : <><Coins size={14}/>{rack.prices[key]}</>}
          {(rack.display === key || rack.secondary === key) && <GalleryVerticalEnd size={15} aria-label={t.onWall}/>}
          {rack.carry === key && <Footprints size={15} aria-label={t.travel}/>}</small>
      </button>)}
    </div>
  </section>
}

export function Shelf({ code, pos, outfit, editing, night, touch }: {
  code: Piece; pos: { x: number; y: number; width: number }; outfit?: OutfitId; editing: boolean; night: boolean; touch: (phrase: string) => void
}) {
  const { language } = useLanguage()
  const { pulse, flick } = useGlimmer(code)
  const wood = 'rosewood' + useId().replace(/:/g, '')
  const short = code === 'fan' || code === 'bell' || code === 'watch'
  return <button type="button" className="curio-shelf" data-piece={code} data-life-control
    data-warm={night && (code === 'homa' || code === 'lamp')} aria-label={names[language][code]}
    disabled={editing} style={{ left: pos.x + '%', top: pos.y + '%', width: pos.width + '%' }}
    onClick={event => {
      event.stopPropagation()
      flick()
      touch(remark(code, language, 0, outfit))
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
    {pulse > 0 && <Sparks key={'spark-' + pulse} code={code}/>}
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
