import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Command, Camera, Footprints, Leaf, CookingPot, Lamp, BookMarked, Flower2, Snowflake, Sun, CloudRain, Cloud, Moon, Sunrise, Sparkles, X } from 'lucide-react'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { post, type Atmosphere } from './api'
import { SecretScene, SkyLabels } from './Seasons'
import type { GameControls } from './App'
import './life.css'

export { WeatherLayer } from './RoomAtmosphere'

const destinations = [
  { path: 'outing', Icon: Footprints }, { path: 'garden', Icon: Leaf },
  { path: 'kitchen', Icon: CookingPot }, { path: 'work', Icon: Lamp },
  { path: 'album', Icon: Camera }, { path: 'collection', Icon: BookMarked },
]

export function LifeNav({ mobile = false, onNavigate, commands }: { mobile?: boolean; onNavigate?: () => void; commands: () => void }) {
  const { language } = useLanguage()
  const labels = useV2().common2.nav
  return <nav className={mobile ? 'life-nav life-nav--mobile' : 'life-nav life-nav--desktop'} aria-label={labels[6]}>
    <div>{destinations.map(({path, Icon}, i) =>
      <NavLink key={path} to={'/'+path} onClick={onNavigate}><Icon size={15} aria-hidden="true"/><span>{labels[i]}</span></NavLink>)}
      <button type="button" className="quick-open" aria-keyshortcuts="Control+k Meta+k" aria-haspopup="dialog" onClick={commands}>
        <Command size={15} aria-hidden="true"/>{language === 'zh' ? '快捷指令' : 'Commands'}<kbd>Ctrl K</kbd>
      </button>
    </div>
  </nav>
}

const seasons = ['spring','summer','autumn','winter']
const weathers = ['sun','cloud','rain','snow','petals']
const periods = ['morning','afternoon','evening','late']

export function timeLines(pack: ReturnType<typeof useV2>, a: Atmosphere) {
  // Interleave the current topics so a few taps reveal all three.
  const topics = [pack.time[a.period], pack.season[a.season]]
  if (a.weather !== 'cloud') topics.push(pack.weather[a.weather])
  return Array.from({length:10}, (_,i)=>topics.flatMap(topic=> topic[i] ? [topic[i]] : [])).flat()
}

export function Almanac({game}: {game:GameControls}) {
  const a = game.character?.atmosphere
  const pack = useV2()
  const { language } = useLanguage()
  const [notice, setNotice] = useState<string>()
  const seen = useRef('')
  useEffect(() => {
    if (!a?.season_new || seen.current === a.season_token) return
    seen.current = a.season_token
    setNotice(a.season_token)
    void post('/calendar/season', {token:a.season_token}, language).catch(() => { seen.current = '' })
  }, [a, language])
  if (!a) return null
  const c = pack.common2
  const Icon = ({sun:Sun,cloud:Cloud,rain:CloudRain,snow:Snowflake,petals:Flower2})[a.weather]
  const Hour = a.period === 'late' ? Moon : Sunrise
  return <div className="almanac">
    <SkyLabels key={a.day} game={game} a={a} weather={<><Icon/>{c.weatherNames[weathers.indexOf(a.weather)]}</>}>
      <span><Hour/>{c.periodNames[periods.indexOf(a.period)]}</span>
    </SkyLabels>
    <Link className="collection-meter" to="/collection"><BookMarked size={16}/>{c.collection[1]} <progress aria-label={c.collection[1]} max={a.total} value={a.collected}/><strong>{Math.round(100*a.collected/a.total)}%</strong></Link>
    {a.keepsakes?.scene && <SecretScene key={a.day+a.keepsakes.scene} scene={a.keepsakes.scene} day={a.day} scope={game.saveScope}/>}
    {notice === a.season_token && <aside className="season-card" role="status"><Flower2/><div><strong>{c.seasonCard[0]} · {c.seasonNames[seasons.indexOf(a.season)]}</strong><p>{pack.season[a.season][0]}</p></div><button type="button" aria-label={c.seasonCard[1]} title={c.seasonCard[1]} onClick={()=>setNotice(undefined)}><X size={17}/></button></aside>}
    {a.anniversaries.map(key=><p key={key} className="anniversary-card"><Sparkles size={16}/>{pack.anniversary[['meet','bond50','bond80'].indexOf(key)]} · +50 🪙</p>)}
  </div>
}
