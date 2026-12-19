import { CabinetPage, CurioLink } from './CurioCabinet'
import { useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Coins, Gift, LockKeyhole } from 'lucide-react'
import { ItemArt } from './art/ItemArt'
import { CollectionStamp } from './art/CollectionStamp'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { outfitArt, useLocalizedData } from './expansion'
import type { Character, OutfitId } from './api'
import type { GameControls } from './App'
import { Wisp } from './GhostCorner'
import { useSound } from './Sound'
import { categories, featured, guide, ready, stampText, type Group, type Stamp } from './collectionStamps'
import './collection.css'

type Entry = { key: string; name: string; unlocked_at: string | null }
type Catalog = {
  total: number
  collected: number
  groups: Record<Group, Entry[]>
  milestones: Record<Group, Stamp[]>
}
type Claim = { character: Character; collection: Catalog; granted: number }

function Artwork({ group, item }: { group: Group; item: Entry }) {
  if (group === 'outfit') return <img src={outfitArt[item.key as OutfitId]} alt="" loading="lazy"/>
  if (group === 'ghost') return <Wisp level={Number(item.key)}/>
  return <ItemArt code={item.key}/>
}

function StampBook({ group, data, game, update, target, select }: {
  group: Group; data: Catalog; game: GameControls; update: (catalog: Catalog) => void
  target?: number; select: (target: number) => void
}) {
  const { language, number, date } = useLanguage()
  const { play } = useSound()
  const t = stampText[language]
  const stamps = data.milestones[group]
  const count = data.groups[group].filter(entry => entry.unlocked_at).length
  const current = stamps.find(stamp => stamp.target === target) ?? featured(stamps)

  async function claim() {
    select(current.target)
    const next = await game.mutateWithResult<Claim>('/collection/claim', { group, target: current.target }, 'inline')
    if (next) {
      update(next.collection)
      if (next.granted) play('award')
    }
  }

  return <section className="stamp-book surface" aria-label={t.stamps}>
    <div className="stamp-selection">
      {stamps.map((stamp, tier) => <button type="button" key={stamp.target}
        aria-pressed={current === stamp} className={stamp.earned_at ? 'earned' : ''}
        onClick={() => select(stamp.target)}>
        <CollectionStamp group={group} tier={tier}/>
        <strong>{stamp.name}</strong>
        <small>{stamp.claimed_on ? <><Check size={14} aria-hidden/>{t.claimed}</>
          : ready(stamp) ? <><Gift size={14} aria-hidden/>{t.ready}</>
            : <><LockKeyhole aria-hidden size={13}/><span className="sr-only">{t.locked}</span>
              {number(count)}/{number(stamp.target)}</>}</small>
      </button>)}
    </div>
    <div className="stamp-copy" aria-live="polite" aria-atomic="true">
      <h2><span>{t.stamps}</span>{current.name}</h2>
      {current.earned_at ? <>
        <q>{current.line}</q>
        <div className="stamp-actions">
          <small>{t.earned} {date(current.earned_at)}</small>
          <button type="button" className={current.claimed_on ? 'collection-claimed' : 'collection-claim primary-button'}
            aria-disabled={!!game.pending || !!current.claimed_on}
            onClick={game.pending || current.claimed_on ? undefined : claim}>
            {current.claimed_on
              ? <><Check size={16} aria-hidden/>{t.claimed} +{number(current.coins)} {t.gift}</>
              : <><Coins size={17} aria-hidden/>{t.claim} {number(current.coins)} {t.gift}</>}
          </button>
        </div>
      </> : <>
        <p>{t.hints[group]}</p>
        <div className="stamp-actions">
          <small>{t.more.replace('{n}', number(current.target - count))} · +{number(current.coins)} {t.gift}</small>
          <Link to={guide[group]}>{t.actions[group]} <ArrowRight size={15} aria-hidden/></Link>
        </div>
      </>}
    </div>
  </section>
}

export function CollectionPage({ game }: { game: GameControls }) {
  const { language, date, copy, number } = useLanguage()
  const t = useV2().common2
  const labels = stampText[language]
  const [group, setGroup] = useState<Group>('outfit')
  const [target, select] = useState<number>()
  const [open, setOpen] = useState<string>()
  const { data, error, refresh, replace } = useLocalizedData<Catalog>(
    '/collection/status', game.character?.atmosphere?.collected,
  )
  const { hash } = useLocation()
  if (hash === '#curios') return <CabinetPage game={game} album/>
  return <section className="collection-page">
    <div className="room-heading">
      <h1>{t.collection[0]}</h1><CurioLink album/>
      {data && <span className="collection-count">
        <progress aria-label={t.collection[1]} value={data.collected} max={data.total}/>
        {number(data.collected)} / {number(data.total)}
      </span>}
    </div>
    {!data && !error && <p role="status">{labels.loading}</p>}
    {error && <button type="button" onClick={refresh}>{error} · {copy.common.retry}</button>}
    {data && <>
      <div className="scrap-tabs">
        {categories.map((key, index) => <button key={key} type="button"
          aria-pressed={group === key} onClick={() => { setGroup(key); setOpen(undefined); select(undefined) }}>
          {t.categories[index]}
          <small>{number(data.groups[key].filter(item => item.unlocked_at).length)}/{number(data.groups[key].length)}</small>
          {data.milestones[key].some(ready) && <><Gift size={16} aria-hidden/><span className="sr-only">{labels.ready}</span></>}
        </button>)}
      </div>
      <StampBook group={group} data={data} game={game} update={replace} target={target} select={select}/>
      <div className="scrap-grid" role="group" aria-label={labels.entries}>
        {data.groups[group].map(item => <button key={item.key} type="button"
          aria-expanded={item.unlocked_at ? open === item.key : undefined}
          disabled={!item.unlocked_at} onClick={() => setOpen(open === item.key ? undefined : item.key)}
          className={'scrap-card ' + (!item.unlocked_at ? 'undiscovered' : '')}>
          <span className="scrap-image"><Artwork group={group} item={item}/></span>
          <strong>{item.unlocked_at ? item.name : t.collection[2]}</strong>
          {open === item.key && item.unlocked_at &&
            <small>{t.collection[3]} · {date(item.unlocked_at)}</small>}
        </button>)}
      </div>
    </>}
  </section>
}
