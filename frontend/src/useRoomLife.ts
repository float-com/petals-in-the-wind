import { useEffect, useRef, useState } from 'react'
import type { useRoomWalk } from './RoomMovement'
import type { Arrival, LifeStatus, Reply } from './companion'
import type { Language } from './copy'
import { eligibleTales, scriptFor } from './cottageTales'
import { furnitureLine } from './furnitureLines'
import { duetAt, duetScript, pairedPieces, type Duet } from './furnitureDuets'
import { activityScript, furnitureScript, type Furnishing, chooseActivity, greetingScript, rememberActivity, replyCue, stationActivity, type Cue, type RoomContext } from './lifeScene'
import { invitations } from './roomInvites'
import { lifeLines } from './lifeLines'
import { saveStorageKey } from './saveStorage'
import { teaOpening, type TeaChoice } from './firstTea'

export const sceneCopy = {
  zh: {
    title: '雨夜归人', preview: '预览雨夜', prologue: '往生堂 · 夜雨', close: '回到房间',
    home: '回来陪你啦', busy: '今天有点忙', replay: '再看一遍', skip: '下一幕',
    retry: '没能记下，重试一下', saving: '稍等一下……',
    hint: '这段预览不会改变你的存档。', ended: '窗外还在下雨。', ghost: '阿飘',
    rainWelcome: '唔……你回来啦。', rainListen: '刚还在数雨点呢，数着数着就睡着了。',
    rainCake: '桌上的梅花糕给你留着呢。{ghost}就偷偷咬了一小口……',
    rainChair: '靠窗那边能听见雨声，要不要一起坐会儿？',
    early: '今天比昨天来得早呀，我还没来得及藏好惊喜呢。',
    late: '今天比昨天晚了些。正好，给你留的茶也不烫了。',
    hour: '今天比昨天晚了半个时辰哦。',
    away: '远处传来熟悉的脚步声。', hello: '她听见你回来了。', rain: '陪她听一会儿雨。', friend: '老朋友',
  },
  en: {
    title: 'Home in the Rain', preview: 'Rainy night', prologue: 'Wangsheng · Rain', close: 'Back to the room',
    home: 'I’m here with you', busy: 'It’s been a busy day', replay: 'Watch again', skip: 'Next scene',
    retry: 'Couldn’t save. Try again', saving: 'One moment…',
    hint: 'A preview only. Your save stays as it is.', ended: 'The rain lingers outside.', ghost: 'Wisp',
    rainWelcome: 'Mmm… You’re home.', rainListen: 'I was counting raindrops. Somewhere along the way I fell asleep.',
    rainCake: 'I saved you a plum cake on the table. {ghost} only took one teeny bite…',
    rainChair: 'You can hear the rain by the window. Sit with me for a bit?',
    early: 'Earlier than yesterday! I haven’t hidden your surprise yet.',
    late: 'A little later than yesterday. Your tea’s just cool enough to sip.',
    hour: 'You’re an hour later than yesterday, you know.',
    away: 'Familiar footsteps at the door.', hello: 'She hears you come home.', rain: 'Stay and listen to the rain.', friend: 'friend',
  },
}

type Frame = { cue: Cue; variant: number; serial: number }
export type AnswerState = { choice: Reply; failed: boolean }
type Options = {
  context?: RoomContext
  arrival?: Arrival
  activeVisit?: { readonly current: string }
  walk: ReturnType<typeof useRoomWalk>
  blocked: boolean
  preview?: boolean
  saveScope?: string | null
  respond?: (answer: Reply) => Promise<boolean>
  finishTea?: () => void
}

function speech(frame: Frame, language: Language, status: LifeStatus, ghost: string) {
  const { cue, variant } = frame
  const copy = sceneCopy[language]
  const token = cue.group
  if (cue.line) return cue.line[language === 'zh' ? 0 : 1].replaceAll('{ghost}', () => ghost || copy.ghost)
  if (!token) return ''
  let text: string
  if (token === 'time') {
    const minutes = cue.delta ?? 0
    text = minutes < 0 ? copy.early : Math.abs(minutes - 60) <= 5 ? copy.hour : copy.late
  } else if (token === 'rainWelcome' || token === 'rainListen' || token === 'rainCake' || token === 'rainChair') {
    text = copy[token]
  } else {
    const lines = lifeLines[token]
    if (!lines?.length) return ''
    text = lines[variant % lines.length][language === 'zh' ? 0 : 1]
  }
  const { memory } = cue
  const item = memory && status.memories.find(m => m.kind === memory.kind && m.key === memory.key)
  const nickname = status.stage >= 3 && status.nickname ? status.nickname : copy.friend
  return text.replace(/\{(nickname|ghost|item)\}/g, (_, key: string) =>
    key === 'nickname' ? nickname : key === 'ghost' ? ghost || copy.ghost : item?.label ?? memory?.label ?? '')
}

const logKey = 'cottage.tales'
type Log = { day: string; seen: string[]; last: number }
function readLog(day: string, scope: string | null | undefined): Log {
  try {
    const value = JSON.parse(localStorage.getItem(saveStorageKey(logKey, scope)) ?? 'null')
    if (value && Array.isArray(value.seen) && Number.isFinite(value.last)) {
      return { day, seen: value.day === day ? value.seen : [], last: value.last }
    }
  } catch { /* Storage may be unavailable in a private browser. */ }
  return { day, seen: [], last: 0 }
}

const storyDelay = () => 30_000 + Math.random() * 16_000

export function useRoomLife(options: Options) {
  const [teaPaused, setTeaPaused] = useState(false)
  const live = useRef({ ...options, teaPaused })
  live.current = { ...options, teaPaused }
  const [frame, setFrame] = useState<Frame>()
  const frameRef = useRef<Cue>()
  const [ended, setEnded] = useState(false)
  const [answerState, setAnswerState] = useState<AnswerState>()
  const program = useRef({
    steps: [] as Cue[], serial: 0, recent: [] as string[], deadline: Date.now() + 3000 + Math.random() * 5000,
    inviteAt: Date.now() + 55_000 + Math.random() * 33_000, inviteIndex: Math.floor(Math.random() * invitations.length),
    storyAt: 0, tale: '', log: undefined as Log | undefined, away: 0,
    source: '' as '' | 'greeting' | 'routine' | 'manual' | 'tale' | 'tea',
    active: false, replying: false, consumed: '', camera: false, pendingAt: 0,
    previous: new Map<string, number>(),
  })
  const state = program.current

  function interrupt() {
    state.replying = false
    setTeaPaused(false)
    setAnswerState(undefined)
    // An in-flight welcome must not steal control after a tap or key press.
    state.consumed = live.current.activeVisit?.current || live.current.arrival?.visit || state.consumed
    if (state.active) {
      live.current.walk.stop()
      setFrame(undefined)
    }
    state.active = false
    state.steps = []
    frameRef.current = undefined
    state.source = ''
    if (state.tale) state.storyAt = Date.now() + storyDelay()
    state.tale = ''
    state.pendingAt = 0
    state.deadline = Date.now() + 10_000
  }

  function next(now = Date.now()) {
    state.pendingAt = 0
    const cue = state.steps.shift()
    if (!cue) {
      state.active = false
      frameRef.current = undefined
      if (live.current.preview) setEnded(true)
      else setFrame(undefined)
      if (state.source === 'greeting') state.storyAt = now + storyDelay()
      if (state.tale && state.log) {
        const log = state.log
        log.last = now
        log.seen.push(state.tale)
        try { localStorage.setItem(saveStorageKey(logKey, live.current.saveScope), JSON.stringify(log)) } catch { /* In-memory for this visit. */ }
        state.tale = ''
        state.storyAt = now + 180_000
      }
      state.deadline = now + (state.source === 'manual' ? 10_000 : 2000 + Math.random() * 4000)
      if (state.source === 'tea') {
        setTeaPaused(false)
        state.consumed = live.current.activeVisit?.current || state.consumed
        state.storyAt = now + storyDelay()
        live.current.finishTea?.()
      }
      state.source = ''
      return
    }
    let variant = 0
    if (cue.group && lifeLines[cue.group]) {
      const count = lifeLines[cue.group].length
      variant = Math.floor(Math.random() * count)
      if (variant === state.previous.get(cue.group)) variant = (variant + 1) % count
      state.previous.set(cue.group, variant)
    }
    // Steps at the same station share the approach point. Re-routing from the
    // visually docked seat would turn a seated reader back into a walker.
    const atStation = cue.furniture && frameRef.current?.furniture === cue.furniture
    frameRef.current = cue
    const duration = !atStation && cue.point ? live.current.walk.walkTo(cue.point.x, cue.point.y, undefined, cue.initial ? 'initial' : 'auto') : 0
    state.deadline = now + duration + cue.ms
    state.active = true
    setFrame({ cue, variant, serial: ++state.serial })
  }

  function start(steps: Cue[], source: typeof state.source = 'greeting') {
    state.source = source
    state.steps = steps
    setEnded(false)
    next()
  }

  function rememberScene(activity: string, steps: Cue[]) {
    const duet = steps[0]?.duet
    if (duet) state.recent = rememberActivity(state.recent, stationActivity[pairedPieces[duet][1]])
    state.recent = rememberActivity(state.recent, activity)
  }

  function performFurniture(steps: Cue[]) {
    const first = steps[0]?.furniture
    if (!first || live.current.preview || state.source === 'tea') return
    interrupt()
    live.current.walk.stop()
    rememberScene(stationActivity[first], steps)
    start(steps, 'manual')
  }

  function playDuet(duet: Duet) {
    const ctx = live.current.context
    if (ctx) performFurniture(duetScript(duet, ctx))
  }

  function interactWith(item: Furnishing) {
    const ctx = live.current.context
    if (!ctx) return
    const duet = duetAt(item.code, ctx, true)
    const steps = duet ? duetScript(duet, ctx) : furnitureScript(item, ctx, true)
    if (duet && steps.length) {
      steps.push({ ...steps[steps.length - 1], action: 'glance', carry: false, ms: 3700,
        line: furnitureLine(item.code, ctx.atmosphere.period, ctx.stats.mood) })
    }
    performFurniture(steps)
  }

  function startTea() {
    const { context, blocked, preview } = live.current
    if (!context || blocked || preview || state.source === 'tea') return
    interrupt()
    live.current.walk.stop()
    state.recent = rememberActivity(state.recent, 'tea')
    start(teaOpening(context.furniture.find(item => item.code === 'tea_table')), 'tea')
  }

  function advanceTea(choice?: TeaChoice) {
    const tea = frameRef.current?.tea
    if (!tea || state.serial !== frame?.serial || live.current.walk.walking || live.current.blocked) return
    if (tea.answers) {
      const answer = tea.answers.find(item => item.id === choice)
      if (!answer) return
      state.steps = answer.reply()
    } else if (choice) return
    next()
  }

  async function answer(choice: Reply) {
    if (!frame?.cue.ask || !state.active || state.serial !== frame.serial) return
    if (!live.current.preview) {
      if (state.replying && !answerState?.failed) return
      state.replying = true
      setAnswerState({ choice, failed: false })
      const saved = await live.current.respond?.(choice).catch(() => false)
      if (!state.active || state.serial !== frame.serial) return
      if (!saved) {
        setAnswerState({ choice, failed: true })
        return
      }
      state.replying = false
      setAnswerState(undefined)
    }
    state.steps.unshift({ ...replyCue(choice), savedCake: frame.cue.savedCake })
    next()
  }

  function replay() {
    const ctx = live.current.context
    if (ctx && live.current.preview) {
      start(greetingScript(ctx, { kind: 'scene', minutes_away: 720, delta_minutes: 60 }))
    }
  }

  useEffect(() => {
    if (options.preview) replay()
    function onVisibility() {
      if (!document.hidden || live.current.preview) return
      if (state.source === 'tea') state.pendingAt ||= Date.now()
      else interrupt()
    }
    function onPhoto(event: Event) { state.camera = (event as CustomEvent<boolean>).detail }
    // One clock owns each sequence. The room's per-second status renders cannot restart it.
    function tick() {
      const { context: ctx, blocked, preview, arrival } = live.current
      const now = Date.now()
      const paused = document.hidden || state.camera || blocked || live.current.teaPaused ||
        (state.source === 'tea' && !!document.querySelector('.mobile-menu-toggle[aria-expanded="true"]')?.getClientRects().length) ||
        (!preview && !!document.querySelector('dialog[open], [aria-modal="true"]'))
      if (paused) {
        if (!state.pendingAt) state.pendingAt = now
        return
      }
      if (state.pendingAt) {
        state.deadline += now - state.pendingAt
        if (state.storyAt) state.storyAt += now - state.pendingAt
        state.inviteAt += now - state.pendingAt
        state.pendingAt = 0
      }
      if (!ctx) return
      if (state.replying) {
        if (state.consumed !== arrival?.visit) interrupt()
        return
      }
      if (!preview && state.source !== 'tea' && arrival && state.consumed !== arrival.visit) {
        state.consumed = arrival.visit
        state.away = arrival.greeting.minutes_away ?? 0
        if (ctx.status.greetings) return start(greetingScript(ctx, arrival.greeting))
      }
      if (!preview && !state.storyAt) state.storyAt = now + storyDelay()
      if (!ctx.status.autonomy && ['routine', 'tale'].includes(state.source)) return interrupt()
      if (now < state.deadline || live.current.walk.walking || frameRef.current?.tea?.answers) return
      if (state.active) return next(now)
      if (preview || !ctx.status.autonomy) return
      if (state.log?.day !== ctx.atmosphere.day) state.log = readLog(ctx.atmosphere.day, live.current.saveScope)
      // Completed tales are local to this browser and follow the in-game day.
      if (now >= state.storyAt && now - state.log.last >= 180_000) {
        const pool = eligibleTales(ctx, state.away, state.log.seen)
        if (pool.length) {
          const tale = pool.find(item => item.id === 'rest-eyes') ?? pool[Math.floor(Math.random() * pool.length)]
          state.tale = tale.id
          start(scriptFor(tale, ctx), 'tale')
          return
        }
        state.storyAt = now + storyDelay()
      }
      if (!ctx.status.first_tea_pending && now >= state.inviteAt) {
        const invitation = invitations[state.inviteIndex++ % invitations.length]
        state.inviteAt = now + 150_000 + Math.random() * 110_000
        start([{ invitation, ms: 12_000, action: 'welcome', point: { x: 50, y: 89 }, wisp: 'peek' }], 'routine')
        return
      }
      const activity = chooseActivity(ctx, state.recent)
      const steps = activityScript(ctx, activity)
      const untilStory = state.storyAt - now
      if (untilStory > 0 && untilStory < steps.reduce((t, c) => t + c.ms, 0) - 6000 &&
          state.storyAt - state.log.last >= 180_000 && eligibleTales(ctx, state.away, state.log.seen).length) {
        start([{ ms: Math.max(1100, Math.min(4200, untilStory)), action: 'glance', wisp: 'follow' }], 'routine')
      } else {
        rememberScene(activity.name, steps)
        start(steps, 'routine')
      }
    }
    const timer = window.setInterval(tick, 150)
    window.addEventListener('hutao:camera', onPhoto)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('hutao:camera', onPhoto)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return {
    frame, ended, answer, answerState, interrupt, replay, interactWith, playDuet, startTea, advanceTea, teaPaused, setTeaPaused,
    source: state.source, next: () => next(),
    text: (lang: Language, ghost: string) => frame && options.context
      ? speech(frame, lang, options.context.status, ghost) : '',
  }
}
