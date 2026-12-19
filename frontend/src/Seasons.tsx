import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CalendarHeart, ChevronRight, Gift, Sparkles, X } from 'lucide-react'
import dates from '../../backend/app/data/season_calendar.json'
import type { GameControls } from './App'
import type { Furniture } from './expansion'
import { errorMessage, post, type Atmosphere, type Character } from './api'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { saveStorageKey } from './saveStorage'
import { SeasonArt } from './art/SeasonArt'
import { forecasts, fortunes, ornamentNames, scenes, seasonText as t } from './seasonText'
import './seasons.css'

type Season = Atmosphere['season']
type Panel = 'book' | 'forecast' | 'fortune'
type Action = Exclude<Panel, 'book'> | 'ornament' | 'gift'
const weatherKeys = ['sun','cloud','rain','snow','petals']
const seasonKeys: Season[] = ['spring','summer','autumn','winter']
const event = 'hutao:draw-lantern'

export function drawLantern() {
  window.dispatchEvent(new Event(event))
}

export function SeasonOrnament({ game, furniture, reserved }: { game: GameControls; furniture: Furniture[]; reserved?: string }) {
  const season = game.character?.atmosphere.keepsakes?.ornament
  if (!season) return null
  const table = furniture.find(f => f.code === 'wooden_table' && f.code !== reserved)
    ?? furniture.find(f => f.code === 'tea_table')
  const shift = table?.code === 'wooden_table' ? 4.8 : 3.7
  const style = table ? {
    left: (table.x + (table.flipped ? -shift : shift)) + '%',
    top: table.y + '%',
    zIndex: Math.round(table.y * 10) + 21,
  } : undefined
  return <div className="season-ornament" data-base={table?.code ?? 'shelf'} style={style} aria-hidden="true">
    <SeasonArt season={season}/>
  </div>
}

export function SecretScene({ scene, day, scope }: { scene: string; day: string; scope: string | null }) {
  const { language, copy } = useLanguage()
  const key = saveStorageKey('season.' + scene, scope)
  const lines = scenes[scene]
  const [line, setLine] = useState(() => {
    try { return localStorage.getItem(key) === day ? -1 : 0 } catch { return 0 }
  })
  function close() {
    setLine(-1)
    try { localStorage.setItem(key, day) } catch { /* session only */ }
  }
  if (!lines || line < 0) return null
  return <aside className="season-secret">
    <div aria-live="polite"><strong>{t.encounter[language]}</strong><p>{lines[line][language]}</p></div>
    {line < lines.length - 1 && <button onClick={() => setLine(line + 1)}>{t.next[language]}<ChevronRight size={15}/></button>}
    <button aria-label={copy.common.dismiss} onClick={close}><X size={17}/></button>
  </aside>
}

export function SkyLabels({ game, a, weather, children }: {
  game: GameControls; a: Atmosphere; weather: ReactNode; children: ReactNode
}) {
  const { language: lang, copy } = useLanguage()
  const { common2: names } = useV2()
  const [mode, setMode] = useState<Panel>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<{ error: unknown; action: Action; ornament?: string }>()
  const dialog = useRef<HTMLDialogElement>(null)
  const saved = a.keepsakes
  const day = a.day.slice(5)
  const due = saved?.gift && !saved.claimed
  const days = useMemo(() =>
    Object.entries(dates).sort(([x],[y]) => Number(x < day) - Number(y < day)), [day])
  const result = saved?.fortune != null ? fortunes[saved.fortune] : undefined

  async function save(action: Action, ornament?: string) {
    if (busy || game.pending || !game.isActive()) return
    setBusy(true)
    setFailed(undefined)
    try {
      const value = await post<Character>('/calendar/' + action, { day: a.day, ornament }, lang)
      if (game.isActive()) game.accept(value, lang)
    } catch (error) {
      setFailed({ error, action, ornament })
    } finally {
      setBusy(false)
    }
  }

  function open(panel: Panel) {
    if (busy || game.pending) return
    setFailed(undefined)
    setMode(panel)
    dialog.current?.showModal()
    if (panel === 'forecast' && !saved?.forecast) void save(panel)
    if (panel === 'fortune' && !result) void save(panel)
  }

  const openLatest = useRef(open)
  openLatest.current = open
  useEffect(() => {
    const draw = () => openLatest.current('fortune')
    window.addEventListener(event, draw)
    return () => window.removeEventListener(event, draw)
  }, [])

  return <>
    <div className="almanac-labels">
      {children}
      <button type="button" title={t.forecast[lang]} aria-label={t.forecast[lang] + ' · ' + names.weatherNames[weatherKeys.indexOf(a.weather)]}
        disabled={busy || !!game.pending} onClick={() => open('forecast')}>{weather}<Sparkles/></button>
      <button type="button" aria-label={t.book[lang]} title={t.book[lang]} disabled={busy || !!game.pending} onClick={() => open('book')}>
        {due ? <Gift/> : <CalendarHeart/>}{names.seasonNames[seasonKeys.indexOf(a.season)]}
      </button>
    </div>
    {!!due && <button className="season-gift" onClick={() => open('book')}><Gift size={16}/>{t.due[lang]}</button>}
    <dialog className="season-dialog" ref={dialog} aria-labelledby="season-title" onClose={() => setMode(undefined)}>
      <header>
        <h2 id="season-title">{mode && t[mode][lang]}</h2>
        <button autoFocus onClick={() => dialog.current?.close()} aria-label={copy.common.dismiss}><X size={20}/></button>
      </header>
      {busy && <p role="status">{t.waiting[lang]}</p>}
      {failed && <p className="inline-error" role="alert">{errorMessage(failed.error, lang)}{' '}
        <button onClick={() => void save(failed.action, failed.ornament)}>{copy.common.retry}</button></p>}
      {mode === 'forecast' && saved?.forecast && <div className="season-slip">
        <strong>{names.weatherNames[weatherKeys.indexOf(saved.forecast)]}</strong>
        <p>{forecasts[saved.forecast][lang]}</p>
      </div>}
      {mode === 'fortune' && result && <div className="season-slip">
        <strong>{result[0][lang]}</strong>
        <p><b>{t.lucky[lang]}</b> · {result[1][lang]}</p>
        <p><b>{t.avoid[lang]}</b> · {result[2][lang]}</p>
      </div>}
      {mode === 'book' && saved && <>
        {saved.gift > 0 && <button className="primary-button" disabled={busy || saved.claimed}
          onClick={() => void save('gift')}>
          <Gift size={18}/>{days[0][1][lang === 'zh' ? 1 : 0]} · {saved.claimed ? t.claimed[lang] : t.gift[lang]} +{saved.gift}
        </button>}
        <p>{t.collect[lang]}</p>
        <div className="season-items">{seasonKeys.map(key => {
          const unlocked = saved.unlocked.includes(key)
          const on = saved.ornament === key
          return <button key={key} disabled={!unlocked || busy} aria-pressed={on} onClick={() => void save('ornament', on ? '' : key)}>
            <SeasonArt season={key}/><b>{ornamentNames[key][lang]}</b>
            <small>{(!unlocked ? t.locked : on ? t.on : t.off)[lang]}</small>
          </button>
        })}</div>
        {result ? <button className="secondary-button" onClick={() => setMode('fortune')}>{t.fortune[lang]} · {result[0][lang]}</button> : <p>{t.how[lang]}</p>}
        <p>{t.dates[lang]}</p>
        <ol className="season-days">{days.map(([key, words]) =>
          <li key={key} aria-current={key === day ? 'date' : undefined}>
            <time>{key.replace('-', '/')}</time>
            {words[lang === 'zh' ? 1 : 0]}{key === day && ' · ' + t.today[lang]}
          </li>)}</ol>
      </>}
    </dialog>
  </>
}
