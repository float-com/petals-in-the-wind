import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BookOpen, CupSoda, Flower2, Lamp, ShoppingBag, Sparkles, Sprout, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import type { Character } from './api'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import './gardenwork.css'

type Props = { game: GameControls }
type Recipe = 'plum_cake' | 'plum_tea' | 'tanghulu'
type Shift = 'welcome' | 'books' | 'patrol'
interface Garden {
  plots: { stage: 'empty' | 'seed' | 'sprout' | 'bud' | 'ripe' | 'dry'; seconds: number; step?: number }[]
  bag: Record<string, number>
  recipes: Record<Recipe, Record<string, number>>
  cooking: {recipe: Recipe; seconds: number} | null
  character: Character
}
interface Shifts {
  order: { id: number; type: Shift; seconds: number; claimed: boolean; message: string | null } | null
}

function clock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds))
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':')
}

function useClock<T>(path: string, game: GameControls) {
  const view = useLocalizedData<T>(path, game.character?.game_date)
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = Date.now()
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed((Date.now() - start) / 1000), 250)
    window.addEventListener('focus', view.refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', view.refresh)
    }
  }, [view.data, view.refresh])
  async function act(endpoint: string, body: unknown) {
    await game.mutateWithResult(endpoint, body)
    view.refresh()
  }
  return { ...view, elapsed, act }
}

function Frame({ page, retry, error, children }: {
  page: 'work' | 'garden' | 'kitchen'; retry: () => void; error: string; children?: ReactNode
}) {
  const t = useV2().gardenUI
  return <section className="gw">
    <div className="room-heading">
      <div><h1>{t[page]}</h1><p>{t[`${page}Tip`]}</p></div>
      {page !== 'work' && <div className="gw-links">
        <Link to="/shop" className="secondary-button"><ShoppingBag size={16}/>{t.buy}</Link>
        {page === 'garden' ? <Link className="secondary-button" to="/kitchen">{t.kitchen}</Link>
          : <><Link className="secondary-button" to="/garden">{t.garden}</Link><Link className="secondary-button" to="/#snacks">{t.feed}</Link></>}
      </div>}
    </div>
    {error && <p role="alert">{error} <button className="secondary-button" onClick={retry}>{t.retry}</button></p>}
    {children || (!error && <p role="status">{t.loading}</p>)}
  </section>
}

function Stock({ data, items }: { data: Garden; items: string[] }) {
  const labels: Record<string, string> = useV2().gardenUI
  const { number } = useLanguage()
  return <div className="gw-stock">{items.map(code => <span key={code}>{labels[code]} × {number(data.bag[code] || 0)}</span>)}</div>
}

export function GardenPage({game}: Props) {
  const t = useV2().gardenUI
  const { data, elapsed, act, error, refresh } = useClock<Garden>('/garden/status',game)
  const expired = data?.plots.some(plot => plot.seconds > 0 && elapsed >= plot.seconds)
  useEffect(() => { if (expired) refresh() }, [expired,refresh])
  return <Frame page="garden" error={error} retry={refresh}>
    {data && <>
      <Stock data={data} items={['seed','plum']} />
      <div className="feature-grid">{data.plots.map(({stage,step,seconds}, index) => {
        const plot = index + 1
        const ready = stage === 'ripe' || stage === 'dry'
        const empty = stage === 'empty'
        return <article key={plot} className="surface gw-card">
          <div className={'gw-plot gw-' + stage}><Sprout size={44}/>{!empty && stage !== 'seed' && <Flower2 size={24+(step || 0)*6}/>}</div>
          <h2>{t.plot} {plot} · {t[stage]}</h2>
          {seconds > 0 && <p>{ready ? t.dry : (step || 0) + ' / 3'} · {clock(seconds - elapsed)}</p>}
          {empty && !data.bag.seed ? <Link to="/shop" className="primary-button">{t.buy} · {t.seed}</Link> :
            <button className="primary-button" disabled={!!game.pending || (!ready && !empty)}
              onClick={() => void act(ready ? '/garden/harvest' : '/garden/plant', {plot})}>
              {ready ? t.harvest + (stage === 'dry' ? ' × 1' : ' × 3') : empty ? t.plant : t.busy}
            </button>}
        </article>
      })}</div>
    </>}
  </Frame>
}

const recipes = ['plum_cake','plum_tea','tanghulu'] as const

export function KitchenPage({game}: Props) {
  const t: Record<string,string> = useV2().gardenUI
  const { language } = useLanguage()
  const { data, elapsed, act, error, refresh } = useClock<Garden>('/garden/status',game)
  const job = data?.cooking
  const left = job ? Math.max(0, job.seconds - elapsed) : 0
  const previous = useRef<Recipe>()
  const [ready,setReady] = useState<Recipe>()
  useEffect(() => {
    if (!data) return
    if (previous.current && !data.cooking) {
      setReady(previous.current)
      game.accept(data.character,language)
    }
    previous.current = data.cooking?.recipe
  }, [data,game.accept,language])
  useEffect(() => { if (job && left === 0) refresh() }, [job,left,refresh])
  return <Frame page="kitchen" retry={refresh} error={error}>
    {data && <>
      <Stock data={data} items={['plum','sugar','water','hawthorn']} />
      {ready && !job && <p className="gw-success" role="status"><Sparkles size={18}/>{t[ready]} · {t.finished}</p>}
      <div className="feature-grid">{recipes.map((recipe,i) => {
        const ingredients = Object.entries(data.recipes[recipe])
        const enough = ingredients.every(([code,count]) => (data.bag[code] || 0) >= count)
        return <article key={recipe} className="surface gw-card">
          <div className="gw-plate" aria-hidden="true">{['🥮','🍵','🍡'][i]}</div>
          <h2>{t[recipe]}</h2>
          <p>{ingredients.map(([code,count]) => t[code] + ' × ' + count).join(' + ')}</p>
          <p>{t[recipe+'Info']}</p>
          <small>{t.store} × {data.bag['homemade_'+recipe] || 0}</small>
          {job?.recipe === recipe && <progress max={10} value={10-left} aria-label={t.cook}/>}
          <button disabled={!!job || !!game.pending || !enough} className="primary-button"
            onClick={() => {setReady(undefined); void act('/kitchen/cook',{recipe})}}>
            {job?.recipe === recipe ? clock(left) : enough ? t.cook : t.need}
          </button>
        </article>
      })}</div>
    </>}
  </Frame>
}

const jobs = {welcome:Users,books:BookOpen,patrol:Lamp}

export function WorkPage({game}: Props) {
  const t = useV2().gardenUI
  const { data, elapsed, act, error, refresh } = useClock<Shifts>('/work/today',game)
  const order = data?.order
  const left = (order?.seconds || 0) - elapsed
  return <Frame page="work" retry={refresh} error={error}>
    {data && <>
      {order?.message && <p className="gw-success"><CupSoda size={20}/>{order.message}</p>}
      <div className="feature-grid">{(Object.keys(jobs) as Shift[]).sort((a,b) => Number(b === order?.type)-Number(a === order?.type)).map(type => {
        const Icon = jobs[type]
        const active = order?.type === type && !order.claimed
        return <article key={type} className="surface gw-card">
          <span className="feature-icon"><Icon/></span>
          <h2>{t[type]}</h2><p>{t[`${type}Info`]}</p>
          <button className="primary-button" disabled={!!game.pending || (!!order && (!active || left>0))}
            onClick={() => void (active ? act('/work/claim',{id:order.id}) : act('/work/start',{type}))}>
            {active ? left>0 ? clock(left) : t.claim : order?.claimed ? t.done : order ? t.busy : t.start}
          </button>
        </article>
      })}</div>
    </>}
  </Frame>
}
