import { useState } from 'react'
import { Check, Gift, House, Scissors } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bouquet, Plum, recipes, type Color, type Pair } from './art/Bouquet'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import './florist.css'

type Table = 'tea_table' | 'wooden_table'
export interface FlowerBox {
  revision: number
  snow: number
  ink: number
  found: number
  limit: number
  chances: number[]
  pair: Pair | null
  displayed_on: Table | null
  tables: Table[]
  gifted: boolean
  keepsakes: Partial<Record<Pair, string>>
}

const pairs = Object.keys(recipes) as Pair[]
const palette: Color[] = ['red', 'snow', 'ink']

export function Florist({ box, red, busy, act }: {
  box: FlowerBox; red: number; busy: boolean; act: (path: string, payload: unknown) => Promise<void>
}) {
  const { gardenUI: t, albumUI } = useV2()
  const { date, number } = useLanguage()
  const counts = { red, snow: box.snow, ink: box.ink }
  const canTie = (pair: Pair) => recipes[pair].every(c => counts[c] > 0)
  const [choice, choose] = useState<Pair>()
  const pair = box.pair ?? choice ?? pairs.find(canTie) ?? 'red_snow'
  const [memory, setMemory] = useState<Pair>()
  function useFlowers(action: 'gift' | 'store' | 'place' | 'tie', detail?: { table: Table } | { pair: Pair }) {
    setMemory(undefined)
    if (action === 'gift') choose(undefined)
    void act('/garden/bouquet', { action, ...detail, revision: box.revision })
  }
  return <section className="florist surface" aria-labelledby="florist-title">
    <div className="flower-shelf">
      <div className="flower-sketch">
        <Bouquet pair={pair}/>
        <h3>{t[pair]}</h3>
        <p>{recipes[pair].map(c => t[c]).join(' × ')}</p>
      </div>
      <div className="flower-work">
        <header><h2 id="florist-title">{t.florist}</h2><small>{t.rareToday} · {number(box.found)} / {number(box.limit)}</small></header>
        <div className="flower-counts">
          {palette.map(c => <span key={c} data-color={c}><Plum color={c}/><span>{t[c]}</span> <b>× {number(counts[c])}</b></span>)}
        </div>
        {!box.pair ? <>
          <p>{t.pairHint}</p>
          <div className="flower-pairs" role="group" aria-label={t.pairHint}>
            {pairs.map(p => <button type="button" key={p} data-pair={p} aria-pressed={p === pair}
              onClick={() => choose(p)} disabled={busy}>
              <span>{recipes[p].map(c => <Plum key={c} color={c}/>)}</span>
              {t[p]}
              <span className="sr-only">{recipes[p].map(c => t[c]).join(' + ')}</span>
            </button>)}
          </div>
          <div className="flower-buttons">
            <button type="button" className="primary-button" disabled={busy || !canTie(pair)} onClick={() => useFlowers('tie', { pair })}>
              <Scissors size={16}/>{t.tie}
            </button>
            {!canTie(pair) && <span>{t.need} · {recipes[pair].filter(c => !counts[c]).map(c => t[c]).join(' + ')}</span>}
          </div>
        </> : <>
          {box.tables.length > 0 ? <div className="flower-tables">
            <span>{t.placeHint}</span>
            {box.tables.map(table => <button type="button" key={table} data-display={table}
              aria-pressed={box.displayed_on === table} disabled={busy} onClick={() => {
                if (box.displayed_on !== table) useFlowers('place', { table })
              }}>{box.displayed_on === table && <Check size={15}/>}{t[table]}</button>)}
            {box.displayed_on && <button type="button" disabled={busy} onClick={() => useFlowers('store')}>{t.vaseAway}</button>}
          </div> : <Link className="flower-missing" to="/#decorate">{t.missingTable}</Link>}
          <div className="flower-buttons">
            <button className="primary-button" type="button" disabled={busy || box.gifted}
              onClick={() => useFlowers('gift')}><Gift size={16}/>{t.gift}</button>
            <Link to="/" className="secondary-button"><House size={16}/>{albumUI.backRoom}</Link>
          </div>
          <p>{box.gifted ? t.gifted : t.giftTip}</p>
        </>}
        <aside className="flower-odds"><p>{t.rareTip}</p>
          <p>{t.odds} · {box.chances.map(n => number(n) + '%').join(' / ')}</p>
        </aside>
      </div>
    </div>
    <div className="flower-journal">
      <h3>{t.keepsakes}</h3>
      {pairs.map(p => {
        const day = box.keepsakes[p]
        return <button key={p} disabled={!day} aria-pressed={memory === p} data-unlocked={!!day}
          onClick={() => setMemory(memory === p ? undefined : p)}>
          <Bouquet pair={p}/>
          <span>{t[p]}<small>{day ? <time dateTime={day} title={t.giftDate + " · " + date(day)}><span className="sr-only">{t.giftDate} · </span>{day}</time> : t.notYet}</small></span>
        </button>
      })}
      {memory && box.keepsakes[memory] && <blockquote>{t[`line_${memory}`]}</blockquote>}
    </div>
  </section>
}
