import { useEffect, useRef, useState } from 'react'
import type { useRoomWalk } from './RoomMovement'
import type { Arrival, LifeStatus, Reply } from './companion'
import type { Language } from './copy'
import { chooseActivity, greetingScript, replyCue, type Cue, type RoomContext } from './lifeScene'
import { lifeLines } from './lifeLines'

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
  respond?: (answer: Reply) => Promise<boolean>
}

function speech(frame: Frame, language: Language, status: LifeStatus, ghost: string) {
  const { cue, variant } = frame
  const copy = sceneCopy[language]
  const token = cue.group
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

export function useRoomLife(options: Options) {
  const live = useRef(options)
  live.current = options
  const [frame, setFrame] = useState<Frame>()
  const [ended, setEnded] = useState(false)
  const [answerState, setAnswerState] = useState<AnswerState>()
  const program = useRef({
    steps: [] as Cue[], serial: 0, last: '', deadline: Date.now() + 20_000,
    active: false, replying: false, consumed: '', camera: false, pendingAt: 0,
    previous: new Map<string, number>(),
  })
  const state = program.current

  function interrupt() {
    state.replying = false
    setAnswerState(undefined)
    // An in-flight welcome must not steal control after a tap or key press.
    state.consumed = live.current.activeVisit?.current || live.current.arrival?.visit || state.consumed
    if (state.active) {
      live.current.walk.stop()
      setFrame(undefined)
    }
    state.active = false
    state.steps = []
    state.deadline = Date.now() + 20_000
  }

  function next(now = Date.now()) {
    const cue = state.steps.shift()
    if (!cue) {
      state.active = false
      if (live.current.preview) setEnded(true)
      else setFrame(undefined)
      state.deadline = now + 20_000 + Math.random() * 40_000
      return
    }
    let variant = 0
    if (cue.group && lifeLines[cue.group]) {
      const count = lifeLines[cue.group].length
      variant = Math.floor(Math.random() * count)
      if (variant === state.previous.get(cue.group)) variant = (variant + 1) % count
      state.previous.set(cue.group, variant)
    }
    const duration = cue.point ? live.current.walk.walkTo(cue.point.x, cue.point.y, undefined, cue.initial ? 'initial' : 'auto') : 0
    state.deadline = now + duration + cue.ms
    state.active = true
    setFrame({ cue, variant, serial: ++state.serial })
  }

  function start(steps: Cue[]) {
    state.steps = steps
    setEnded(false)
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
      if (document.hidden && !live.current.preview) interrupt()
    }
    function onPhoto(event: Event) { state.camera = (event as CustomEvent<boolean>).detail }
    // One clock owns each sequence. The room's per-second status renders cannot restart it.
    function tick() {
      const { context: ctx, blocked, preview, arrival } = live.current
      const now = Date.now()
      const paused = document.hidden || state.camera || blocked ||
        (!preview && !!document.querySelector('dialog[open], [aria-modal="true"]'))
      if (paused) {
        if (!state.pendingAt) state.pendingAt = now
        return
      }
      if (state.pendingAt) {
        state.deadline += now - state.pendingAt
        state.pendingAt = 0
      }
      if (!ctx) return
      if (state.replying) {
        if (state.consumed !== arrival?.visit) interrupt()
        return
      }
      if (!preview && arrival && state.consumed !== arrival.visit) {
        state.consumed = arrival.visit
        if (ctx.status.greetings) return start(greetingScript(ctx, arrival.greeting))
      }
      if (now < state.deadline) return
      if (state.active) return next(now)
      if (preview || !ctx.status.autonomy) return
      const activity = chooseActivity(ctx, state.last)
      state.last = activity.name
      start([activity.cue])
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
    frame, ended, answer, answerState, interrupt, replay, next: () => next(),
    text: (lang: Language, ghost: string) => frame && options.context
      ? speech(frame, lang, options.context.status, ghost) : '',
  }
}
