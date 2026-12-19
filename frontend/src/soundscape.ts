import { createVoiceQueue, type Speaking } from './voiceQueue.ts'
import { pentatonic, scheduleSong, type Song } from './lanternScore.ts'
import type { Atmosphere } from './api'
import { saveStorageKey } from './saveStorage.ts'

export const soundText = {
  en: {
    switch: 'Sound', volume: 'Volume', on: 'Turn sound on', off: 'Turn sound off',
    hint: 'Cups, chimes and weather at the window. Changes take effect immediately in this browser for this save.',
    reduced: 'Reduced motion keeps effects brief and turns off weather sounds.',
    unavailable: 'This browser could not play sound.',
  },
  zh: {
    switch: '声音', volume: '音量', on: '开启声音', off: '关闭声音',
    hint: '听杯盏轻碰、风铃和窗外的雨雪。调整后立即生效，按存档保存在此浏览器。',
    reduced: '已启用减弱动态，音效会更短，窗外的雨雪声暂停。',
    unavailable: '当前浏览器无法播放声音。',
  },
}

export type SoundSettings = { enabled: boolean; volume: number }
export type Effect = 'tea' | 'pet' | 'page' | 'shutter' | 'hit' | 'award' | 'bell' | 'music'
type Weather = 'rain' | 'snow' | null
type Sky = Pick<Atmosphere, 'weather' | 'period'>

export function readSound(scope: string | null): SoundSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(saveStorageKey('sound', scope)) || 'null')
    if (typeof saved?.enabled === 'boolean' && Number.isInteger(saved.volume) && saved.volume >= 0 && saved.volume <= 100) {
      return { enabled: saved.enabled, volume: saved.volume }
    }
  } catch { /* A private browsing session can still use the controls. */ }
  return { enabled: false, volume: 35 }
}

export function storeSound(scope: string | null, settings: SoundSettings) {
  try { localStorage.setItem(saveStorageKey('sound', scope), JSON.stringify(settings)) } catch { /* session only */ }
}

export function weatherSound(sky?: Sky): Weather {
  if (sky?.weather === 'snow') return 'snow'
  if (sky?.weather === 'rain' && (sky.period === 'evening' || sky.period === 'late')) return 'rain'
  return null
}

// One mixer per signed-in game. No audio device or noise buffer is allocated
// until an opted-in player interacts with the page.
export function createSoundscape(initial: SoundSettings, unavailable: () => void, onVoice: (state: Speaking) => void = () => {}) {
  let settings = initial
  let reduced = false
  let hidden = false
  let outside: Weather = null
  let context: AudioContext | undefined
  let master: GainNode
  let noise: AudioBuffer | undefined
  let ambience: AudioBufferSourceNode | undefined
  let air: GainNode | undefined
  let speaking = false

  function airLevel() {
    return (outside === 'snow' ? .115 : .085) * (speaking ? .22 : 1)
  }
  const speech = createVoiceQueue(
    () => context && settings.enabled && settings.volume && !hidden ? { ctx: context, master, reduced } : undefined,
    active => {
      if (speaking === active) return
      speaking = active
      if (context && air) air.gain.setTargetAtTime(airLevel(), context.currentTime, active ? .04 : .26)
    }, onVoice,
  )
  const voices = new Set<AudioScheduledSourceNode>()

  const envelopes: GainNode[] = []
  let score: { song: Song; started: number } | undefined
  let cancel: (() => void) | undefined

  function syncSong() {
    if (hidden || !context || context.state !== 'running' || !settings.volume || !settings.enabled) {
      cancel?.()
      cancel = undefined
    } else if (score && !cancel) {
      try { cancel = scheduleSong(context, master, score.song, score.started) }
      catch { unavailable() }
    }
  }

  function perform(song: Song, started: number) {
    cancel?.()
    cancel = undefined
    const current = { song, started }
    score = current
    syncSong()
    return () => {
      if (score !== current) return
      score = undefined
      cancel?.()
      cancel = undefined
    }
  }

  function stop() {
    speech.stop()
    cancel?.()
    cancel = undefined
    for (const voice of voices) voice.stop()
    voices.clear()
    ambience?.stop()
    ambience = undefined
    air = undefined
  }

  function close() {
    stop()
    envelopes.length = 0
    if (context) context.onstatechange = null
    void context?.close().catch(() => {})
    context = undefined
    noise = undefined
  }

  // Filter a shared loop of locally generated white noise. A lower cutoff
  // makes snow sound muffled compared with rain striking the shutters.
  function hiss(ctx: AudioContext, cutoff: number, type: BiquadFilterType) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = cutoff
    source.connect(filter)
    return { source, filter }
  }

  function refreshWeather() {
    ambience?.stop()
    ambience = undefined
    air = undefined
    if (!outside || !context || hidden || reduced || !settings.enabled || !settings.volume) return
    const snow = outside === 'snow'
    const { source, filter } = hiss(context, snow ? 680 : 3200, 'lowpass')
    const breeze = context.createGain()
    breeze.gain.value = 0
    air = breeze
    breeze.gain.setTargetAtTime(airLevel(), context.currentTime, .35)
    filter.connect(breeze).connect(master)
    source.loop = true
    source.start()
    ambience = source
  }

  function activate(event: Event) {
    if (!event.isTrusted || hidden || !settings.enabled || !settings.volume) return
    try {
      if (!context) {
        context = new AudioContext()
        context.onstatechange = syncSong
        master = context.createGain()
        master.gain.value = settings.volume / 100
        master.connect(context.destination)
        refreshWeather()
      }
      if (context.state !== 'running') void context.resume().then(syncSong, unavailable)
      else syncSong()
    } catch {
      close()
      unavailable()
    }
  }

  function configure(next: SoundSettings) {
    settings = next
    if (!settings.enabled || !settings.volume) close()
    else if (context) {
      master.gain.setTargetAtTime(settings.volume / 100, context.currentTime, .015)
    }
  }

  function visibility(isHidden: boolean) {
    if (hidden === isHidden) return
    hidden = isHidden
    if (!context) return
    if (hidden) {
      // Don't replay queued clicks or an old chord when the tab returns.
      stop()
      void context.suspend().catch(() => {})
    } else {
      void context.resume().then(syncSong, () => {}) // A later gesture can resume a blocked device.
      refreshWeather()
    }
  }

  function play(effect: Effect, step = 1) {
    if (!context || hidden || !settings.enabled || !settings.volume) return
    const ctx = context
    function voice(frequency: number, delay: number, duration: number, level: number, rustle = false) {
      if (reduced && delay > 0) return
      const start = ctx.currentTime + delay
      const end = start + (reduced ? Math.min(duration, .16) : duration)
      const envelope = envelopes.pop() ?? ctx.createGain()
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(level * (reduced ? .55 : 1), start + (effect === 'page' ? .045 : .004))
      envelope.gain.exponentialRampToValueAtTime(.0001, end)
      envelope.connect(master)
      let note: AudioScheduledSourceNode
      if (rustle) {
        const { source, filter } = hiss(ctx, frequency, 'bandpass')
        filter.frequency.exponentialRampToValueAtTime(frequency / 2, end)
        filter.connect(envelope)
        note = source
      } else {
        const tone = ctx.createOscillator()
        tone.frequency.value = frequency
        tone.connect(envelope)
        note = tone
      }
      voices.add(note)
      note.onended = () => {
        voices.delete(note)
        note.disconnect()
        envelope.disconnect()
        if (ctx === context && envelopes.length < 8) {
          envelope.gain.cancelScheduledValues(0)
          envelopes.push(envelope)
        }
      }
      note.start(start)
      note.stop(end)
    }
    switch (effect) {
      case 'music':
        // Plucked D major pentatonic phrase, through the existing master and mute controls.
        if (voices.size > 18) break
        for (const [i, hz] of [587.33, 739.99, 880, 1174.66, 987.77, 880, 739.99, 587.33].entries()) {
          const at = i * .315 + (i > 3 ? .12 : 0)
          voice(hz, at, .93, .07)
          if (!reduced) voice(hz * 2.003, at + .007, .36, .012)
        }
        break
      case 'bell':
        voice(1174.7, 0, 1.35, .095)
        voice(2368, .005, .83, .039)
        voice(3498, .014, .43, .017)
        break
      case 'tea':
        voice(1318.5, 0, .24, .09)
        voice(1975.5, .014, .13, .04)
        voice(1174.7, .105, .34, .07)
        break
      case 'pet':
        voice(880, 0, .7, .09)
        voice(1318.5, .092, .5, .05)
        voice(1760, .21, .62, .04)
        break
      case 'page':
        voice(4000, 0, .34, .23, true)
        voice(1800, .09, .2, .18, true)
        break
      case 'shutter':
        voice(2900, 0, .055, .42, true)
        voice(230, .013, .055, .1)
        voice(1500, .078, .09, .35, true)
        break
      case 'hit':
        voice(pentatonic[(Math.max(1, Math.round(step)) - 1) % pentatonic.length], 0, .29, .135)
        break
      case 'award':
        for (const [i, hz] of [523.25, 659.25, 784, 1046.5].entries()) voice(hz, i * .075, .85, .085)
    }
  }

  return {
    activate, visibility, configure, close, play, perform, speech,
    weather(value: Weather) {
      if (outside === value) return
      outside = value
      refreshWeather()
    },
    reduce(value: boolean) {
      if (reduced === value) return
      reduced = value
      if (value) {
        stop()
        syncSong()
      }
      refreshWeather()
    },
  }
}
