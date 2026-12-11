import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Camera, Footprints, Leaf, CookingPot, Lamp, BookMarked, Flower2, Ghost, Candy, Milk, Cookie, CupSoda, Hand, Snowflake, Trees, Sun, CloudRain, Cloud, Moon, Sunrise, Sparkles, X } from 'lucide-react'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { outfitArt, useLocalizedData } from './expansion'
import { post, type Atmosphere, type OutfitId } from './api'
import type { GameControls } from './App'
import { Wisp } from './Trips'
import './life.css'

const destinations = [
  { path: 'outing', Icon: Footprints }, { path: 'garden', Icon: Leaf },
  { path: 'kitchen', Icon: CookingPot }, { path: 'work', Icon: Lamp },
  { path: 'album', Icon: Camera }, { path: 'collection', Icon: BookMarked },
]

export function LifeNav() {
  const labels = useV2().common2.nav
  return <nav className="life-nav" aria-label={labels[6]}><div>{destinations.map(({path, Icon}, i) =>
    <NavLink key={path} to={'/'+path}><Icon size={15}/>{labels[i]}</NavLink>)}</div></nav>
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
    <div className="almanac-labels"><span><Hour/>{c.periodNames[periods.indexOf(a.period)]}</span><span><Icon/>{c.weatherNames[weathers.indexOf(a.weather)]}</span><span>{c.seasonNames[seasons.indexOf(a.season)]}</span></div>
    <Link className="collection-meter" to="/collection"><BookMarked size={16}/>{c.collection[1]} <progress max={a.total} value={a.collected}/><strong>{Math.round(100*a.collected/a.total)}%</strong></Link>
    {notice === a.season_token && <aside className="season-card" role="status"><Flower2/><div><strong>{c.seasonCard[0]} · {c.seasonNames[seasons.indexOf(a.season)]}</strong><p>{pack.season[a.season][0]}</p></div><button type="button" aria-label={c.seasonCard[1]} title={c.seasonCard[1]} onClick={()=>setNotice(undefined)}><X size={17}/></button></aside>}
    {a.anniversaries.map(key=><p key={key} className="anniversary-card"><Sparkles size={16}/>{pack.anniversary[['meet','bond50','bond80'].indexOf(key)]} · +50 🪙</p>)}
  </div>
}

export function WeatherLayer({a}: {a?:Atmosphere}) {
  if (!a) return null
  return <div aria-hidden="true" data-weather={a.weather} className={'weather-layer weather-'+a.weather+' season-'+a.season+' period-'+a.period}>
    {Array.from({length:30}, (_,i)=><i key={i} className={i%2?'sky-piece':'season-piece'} style={{'--x':((i*37+5)%103)+'%','--delay':(-i*1.71)+'s','--speed':(3+i%7)+'s'} as CSSProperties}/>)}
  </div>
}

type Entry = {key:string;name:string;unlocked_at:string|null}
type Group = 'outfit'|'food'|'ghost'|'encounter'
type Catalog = {total:number;collected:number;groups:Record<Group,Entry[]>}
const categories:Group[]=['outfit','food','ghost','encounter']
const icons = {plum_cake:Cookie,tanghulu:Candy,milk_tea:Milk,plum_tea:CupSoda,granny:Candy,lost:Ghost,petal:Flower2,friend:Hand,spring:Flower2,summer:Sun,autumn:Trees,winter:Snowflake}

function Artwork({group,item}: {group:Group;item:Entry}) {
  if(group==='outfit') return <img src={outfitArt[item.key as OutfitId]} alt=""/>
  if(group==='ghost') return <Wisp level={Number(item.key)}/>
  const key = item.key.replace('homemade_','')
  const Icon = icons[key as keyof typeof icons] ?? Flower2
  return <Icon size={66} strokeWidth={1.4}/>
}

export function CollectionPage({game}: {game:GameControls}) {
  const {date, copy,number}=useLanguage()
  const t=useV2().common2
  const [group,setGroup]=useState<Group>('outfit')
  const [open,setOpen]=useState<string>()
  const {data,error,refresh}=useLocalizedData<Catalog>('/collection/status',game.character?.atmosphere?.collected)
  const detail=data?.groups[group].find(item=>item.key===open)
  return <section><div className="room-heading"><h1>{t.collection[0]}</h1>{data && <span>{number(data.collected)} / {number(data.total)}</span>}</div>
    {error && <button type="button" onClick={refresh}>{error} · {copy.common.retry}</button>}
    {data && <><div className="scrap-tabs">{categories.map((k,i)=><button key={k} type="button" aria-pressed={group===k} onClick={()=>{setGroup(k);setOpen(undefined)}}>{t.categories[i]} <small>{data.groups[k].filter(item=>item.unlocked_at).length}/{data.groups[k].length}</small></button>)}</div>
    <div className="scrap-grid">{data.groups[group].map(item=><button key={item.key} disabled={!item.unlocked_at} onClick={()=>setOpen(item.key)} className={'scrap-card '+(!item.unlocked_at?'undiscovered':'')}><div className="scrap-image"><Artwork group={group} item={item}/></div><strong>{item.unlocked_at?item.name:t.collection[2]}</strong></button>)}</div></>}
    {detail?.unlocked_at && <div className="scrap-detail surface" role="region"><div className="scrap-image"><Artwork group={group} item={detail}/></div><div><h2>{detail.name}</h2><p>{t.collection[3]} · {date(detail.unlocked_at)}</p></div><button type="button" aria-label={copy.common.dismiss} onClick={()=>setOpen(undefined)}><X/></button></div>}
  </section>
}
