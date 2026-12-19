import { useEffect, useRef, useState } from 'react'
import { Music2 } from 'lucide-react'
import { post } from './api'
import { arcadeCopy } from './gamesQuestsCopy'
import { useLanguage } from './i18n'
import { judge, keys, statusAt, type Difficulty, type Grade, type RhythmRound, type SongResult } from './lanternPlay'
import { SoundControls, useSound } from './Sound'
import './lantern.css'

const words = {
  en: {
    calm: 'Still courtyard', flurry: 'Petal flurry', notes: 'notes', line: 'Tap a lantern when the petal reaches the gold line.',
    still: 'Watch the stationary petals. Tap as the lantern lights up.',
    hint: 'Four beats to count in. Returning within two minutes resumes the same song. The clock keeps running.',
    ready: 'Listen for the beat', full: 'Full combo!', combo: 'Combo', perfect: 'Perfect', good: 'Good', miss: 'Miss',
    dropped: 'Some taps were not confirmed in time. The final score uses confirmed taps.',
    song: 'After the Rain', waiting: 'Checking your last notes…', lane: 'Lantern',
  },
  zh: {
    calm: '闲庭', flurry: '飞花', notes: '音符', line: '花瓣到达金线时，点亮对应的灯笼。',
    still: '花瓣静止预告，灯笼亮起时轻点。',
    hint: '四拍后开始。两分钟内重进会接续原曲，离开时仍计时。',
    ready: '听四拍', full: '全连！', combo: '连击', perfect: '完美', good: '不错', miss: '错过',
    dropped: '有按键未能及时确认，最终成绩以已确认的按键为准。',
    song: '雨歇檐下', waiting: '正在核对最后几个音符…', lane: '灯笼',
  },
}

export function LanternArt() {
  return <svg aria-hidden="true" className="lantern-art" viewBox="0 0 128 120" fill="none" stroke="#774237" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path fill="#fad8ac" stroke="none" d="M12 80Q-7 62 13 36Q27 9 64 17T114 64Q121 100 86 102T12 80"/>
    <path d="M9 21Q62 11 83 9L115 2M23 18L14 7M88 8L108 14M54 14V28" />
    <path d="M39 26Q16 29 19 55T42 82H66Q91 79 89 51T66 26Z" fill="#d5534e"/>
    <path d="M48 26C30 37 29 69 45 81M61 26C75 36 77 69 62 80" stroke="#a53e40" strokeWidth="2"/>
    <path d="M39 24Q54 20 69 24L67 29Q54 27 41 29ZM39 79Q52 82 68 79L67 85Q54 87 40 85ZM54 87V92M51 96L47 110Q53 114 60 111L57 96Z" fill="#ffd984"/>
    <circle cx="54" cy="94" r="4" fill="#bd4940"/>
    <path d="M53 101V111M22 43Q48 38 86 43M22 65Q50 70 86 65" stroke="#ffb26a" strokeWidth="2"/>
    <path d="M54 43Q47 34 42 42Q39 45 43 50C30 54 39 66 46 61Q46 71 54 70Q62 69 61 61C74 65 75 52 65 50C69 41 60 36 54 43" fill="#ffebae" stroke="#b6493e" strokeWidth="1.6"/>
    <circle cx="54" cy="54" r="4" fill="#e26d45" stroke="none"/>
    <path d="M96 25Q108 12 116 22Q107 23 107 28Q100 31 96 25ZM91 77Q99 66 107 72Q108 80 100 82Q96 88 91 77ZM12 92Q14 82 26 88Q28 94 20 96Q17 100 12 92Z" fill="#ed9094" strokeWidth="1.8"/>
    <path d="M94 51Q104 51 104 39Q104 51 114 51Q104 51 104 63Q104 51 94 51Z" fill="#fff5ae" strokeWidth="1.8"/>
  </svg>
}

export function LanternIntro({ start, busy, leave }: {
  start: (level: Difficulty) => void; busy: boolean; leave: () => void
}) {
  const { language } = useLanguage()
  const { reduced } = useSound()
  const t = words[language]
  return <div className="lantern-intro">
    <LanternArt/>
    <div>
      <h3><Music2 size={17} aria-hidden="true"/>{t.song}</h3>
      <p>{reduced ? t.still : t.line} <b>D · F · J · K</b></p>
      <p>{t.hint}</p>
      <SoundControls compact/>
      <div className="lantern-modes">
        {(['calm', 'flurry'] as const).map((id, i) => <button type="button" key={id} disabled={busy}
          className="secondary-button" data-level={id} onClick={() => start(id)}>
          {t[id]}<small>{i ? 120 : 96} BPM · {i ? 48 : 32} {t.notes}</small>
        </button>)}
      </div>
      <button type="button" className="arcade-back" disabled={busy} onClick={leave}>{arcadeCopy[language].backToGames}</button>
    </div>
  </div>
}

const tiers = ['perfect', 'good', 'miss'] as const
export function LanternResult({ grades }: { grades: SongResult }) {
  const { language, number } = useLanguage()
  const t = words[language]
  return <div className="lantern-result">
    <strong>{t[grades.difficulty]} {grades.miss === 0 && t.full}</strong>
    {tiers.map(id => <span key={id} data-grade={id}>{t[id]} <b>{number(grades[id])}</b></span>)}
  </div>
}

export function LanternGame({ round, started, pending, onFinish }: {
  round: RhythmRound; started: number; pending: boolean; onFinish: () => void
}) {
  const { language } = useLanguage()
  const t = words[language]
  const { mixer, reduced } = useSound()
  const { chart, duration_seconds, round_id } = round
  const grades = useRef({ ...chart.grades })
  const sending = useRef(new Set<Promise<void>>())
  const petals = useRef<Array<SVGSVGElement | null>>([])
  const lamps = useRef<Array<HTMLButtonElement | null>>([])
  const bar = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState(() => statusAt(chart, grades.current, round.elapsed_ms))
  const [count, setCount] = useState(0)
  const [over, setOver] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [dropped, setDropped] = useState(false)
  const finish = useRef(onFinish)
  finish.current = onFinish

  useEffect(() => mixer.perform(chart, started), [mixer, chart, started])
  useEffect(() => {
    if (confirmed && !pending) finish.current()
  }, [confirmed, pending])

  useEffect(() => {
    let frame = 0
    let previous = ''
    let mounted = true
    const beat = 60_000 / chart.bpm
    const duration = duration_seconds * 1000
    function paint() {
      const elapsed = performance.now() - started
      const countdown = Math.max(0, Math.ceil((chart.notes[0].at - elapsed) / beat))
      const next = statusAt(chart, grades.current, elapsed)
      const label = [countdown, next.done, next.combo, next.grade].join('.')
      if (label !== previous) {
        previous = label
        setStatus(next)
        setCount(countdown)
      }
      let lit = 0
      for (const [i, note] of chart.notes.entries()) {
        const petal = petals.current[i]
        if (!petal) continue
        const left = note.at - elapsed
        const show = !grades.current[i] && left >= -chart.good_ms && left <= (reduced ? beat * .72 : beat * 2.5)
        if (show && Math.abs(left) <= chart.good_ms) lit |= (1 << note.lane)
        if (!show) {
          if (!petal.hasAttribute('hidden')) petal.setAttribute('hidden', '')
          continue
        }
        if (petal.hasAttribute('hidden')) petal.removeAttribute('hidden')
        petal.style.top = reduced ? '69%' : (88 - left * 86 / (beat * 2.5)) + '%'
      }
      lamps.current.forEach((lamp, lane) => lamp?.classList.toggle('lit', !!(lit & (1 << lane))))
      if (bar.current) bar.current.style.width = Math.min(100, (reduced ? next.done / chart.notes.length : elapsed / duration) * 100) + '%'
      if (elapsed < duration + 75) frame = requestAnimationFrame(paint)
      else {
        setOver(true)
        void Promise.allSettled(sending.current).then(() => { if (mounted) setConfirmed(true) })
      }
    }
    paint()
    return () => { mounted = false; cancelAnimationFrame(frame) }
  }, [chart, started, duration_seconds, reduced])

  function tap(lane: number, time: number) {
    if (over || document.hidden || document.querySelector('dialog[open]')) return
    const now = performance.now()
    const offset_ms = Math.round((time > 0 && Math.abs(time - now) < 600 ? time : now) - started)
    const result = judge(chart, grades.current, lane, offset_ms)
    if (!result) return
    const { index, grade } = result
    grades.current[index] = grade
    const payload = { round_id, index, lane, offset_ms }
    const receipt = post<{ grade: Grade }>('/games/rhythm/tap', payload, language)
      .then(data => { grades.current[index] = data.grade })
      .catch(() => { grades.current[index] = 'miss'; setDropped(true) })
      .finally(() => sending.current.delete(receipt))
    sending.current.add(receipt)
  }
  const currentTap = useRef(tap)
  currentTap.current = tap
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
          (event.target as Element)?.closest?.('input, textarea, select, [contenteditable]')) return
      const lane = keys.indexOf(event.key.toUpperCase())
      if (lane >= 0) currentTap.current(lane, event.timeStamp)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])

  return <div className="lantern-band">
    <div className="lantern-side" aria-hidden="true"><LanternArt/><LanternArt/></div>
    <div className="lantern-stage">
      <div className="lantern-status">
        <span>{t[chart.difficulty]} · {chart.bpm} BPM</span>
        <strong data-grade={status.grade}>{over ? t.waiting : count ? t.ready + ' · ' + count : status.grade ? t[status.grade] : t.song}</strong>
        <span>{t.combo} × {status.combo}</span>
      </div>
      <div className="lantern-time"><div ref={bar}/></div>
      <div className="lantern-keys">
        {keys.map((key, lane) => <button type="button" key={key} aria-label={t.lane + ' ' + key}
          ref={el => { lamps.current[lane] = el }}
          onPointerDown={e => { if (e.button === 0) tap(lane, e.timeStamp) }}
          onClick={e => { if (!e.detail) tap(lane, e.timeStamp) }}>
          <span className="lantern-lane">
            {chart.notes.map((note, i) => note.lane === lane && <svg key={i} viewBox="0 0 40 40" aria-hidden="true"
              ref={el => { petals.current[i] = el }}>
              <path d="M9 32Q-1 17 13 6Q18 2 22 9Q28 2 33 11Q37 21 9 32Z" fill="#ffb6a2" stroke="#89463e" strokeWidth="2"/>
              <path d="M9 32Q17 16 26 14" fill="none" stroke="#fff2bf" strokeWidth="2"/>
            </svg>)}
          </span>
          <b>{key}</b>
        </button>)}
      </div>
    </div>
    <p>{dropped ? t.dropped : reduced ? t.still : t.line}</p>
  </div>
}
