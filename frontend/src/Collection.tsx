import { useState } from 'react'
import { Flower2, Ghost, Candy, Milk, Cookie, CupSoda, Hand, Snowflake, Trees, Sun, X } from 'lucide-react'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { outfitArt, useLocalizedData } from './expansion'
import type { OutfitId } from './api'
import type { GameControls } from './App'
import { Wisp } from './GhostCorner'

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
