import type { Emotion } from './chatEngine'
import { saveStorageKey } from './saveStorage.ts'

export type VoiceMode = 'off' | 'chime' | 'server'
export type Speaking = 'idle' | 'waiting' | 'server' | 'chime' | 'fallback'
type Line = {
  text: string
  emotion: Emotion
  load?: (signal: AbortSignal) => Promise<ArrayBuffer>
}

export function voiceChoice(scope: string | null, choice?: VoiceMode): VoiceMode {
  const key = saveStorageKey('chat-voice', scope)
  try {
    // Sharing replies with a voice service always requires an opt-in for this tab.
    if (choice) sessionStorage.setItem(key, choice)
    const stored = sessionStorage.getItem(key)
    return stored === 'chime' || stored === 'server' ? stored : 'off'
  } catch { return choice ?? 'off' }
}

const motifs: Record<Emotion, number[]> = {
  calm: [0, 2, 4, 2, 0], happy: [0, 4, 7, 9, 7, 12], warm: [4, 7, 9, 4, 2],
  sleepy: [2, 0, -3, -5], shy: [4, 9, 7, 2, 4],
}

// Voice-like inflections built from a rising fundamental, a breathy overtone
// and a short glassy attack. A single buffer keeps every syllable interruptible.
export function chime(ctx: BaseAudioContext, line: Line, reduced: boolean): AudioBuffer {
  const tune = motifs[line.emotion]
  const chars = Array.from(line.text.trim() || '♪')
  const step = line.emotion === 'sleepy' ? .205 : line.emotion === 'happy' ? .115 : .15
  const count = reduced ? 2 : Math.min(10, Math.max(3, Math.ceil(chars.length / 5) + 2))
  const rate = ctx.sampleRate
  const duration = reduced ? .16 : .255
  const buffer = ctx.createBuffer(1, Math.ceil(((count - 1) * step + duration) * rate), rate)
  const out = buffer.getChannelData(0)
  const tau = 2 * Math.PI
  for (let note = 0; note < count; note++) {
    const code = chars[Math.floor(note * chars.length / count)].codePointAt(0)!
    const rise = /[？?]$/.test(line.text) && note === count - 1
    const hz = 440 * 2 ** ((tune[note % tune.length] + (rise ? 5 : 0)) / 12)
    const start = Math.floor(note * step * rate)
    let phase = 0
    for (let i = 0; i < Math.floor(duration * rate); i++) {
      const t = i / rate
      const fall = Math.min(1, (duration - t) / .055)
      const envelope = Math.min(1, t / .012) * fall * Math.exp(-t * 10)
      phase += tau * hz / rate * (1 - .09 * Math.exp(-t * 75) + .01 * Math.sin(t * 39 + code))
      const overtone = .23 * Math.sin(phase * 2) + .17 * Math.sin(phase * 3.01) * Math.exp(-t * 23)
      out[start + i] += (Math.sin(phase) + overtone) * envelope * (reduced ? .075 : .145)
    }
  }
  return buffer
}

type Device = { ctx: AudioContext; master: GainNode; reduced: boolean }
export function createVoiceQueue(device: () => Device | undefined, duck: (active: boolean) => void,
                                 notify: (state: Speaking) => void) {
  const waiting: Line[] = []
  let current: AbortController | undefined
  let source: AudioBufferSourceNode | undefined
  function stop() {
    waiting.length = 0
    current?.abort()
    current = undefined
    if (source) {
      source.onended = null
      try { source.stop() } catch { /* Device could close before start. */ }
      source.disconnect()
      source = undefined
    }
    duck(false)
    notify('idle')
  }
  async function next() {
    if (current) return
    const line = waiting.shift()
    const audio = device()
    if (!line || !audio) { stop(); return }
    const { ctx, master, reduced } = audio
    const control = new AbortController()
    current = control
    try {
      let sound: AudioBuffer | undefined
      if (line.load) {
        notify('waiting')
        try {
          const bytes = await line.load(control.signal)
          if (control.signal.aborted) return
          sound = await ctx.decodeAudioData(bytes)
          if (!Number.isFinite(sound.duration) || sound.duration <= 0 || sound.duration > 40) sound = undefined
        } catch { /* A failed service leaves the local chime available. */ }
      }
      if (control.signal.aborted) return
      if (ctx !== device()?.ctx) { stop(); return }
      const player = ctx.createBufferSource()
      source = player
      player.buffer = sound ?? chime(ctx, line, reduced)
      player.connect(master)
      player.onended = () => {
        player.disconnect()
        if (current !== control) return
        source = undefined
        current = undefined
        duck(false)
        void next()
      }
      duck(true)
      notify(sound ? 'server' : line.load ? 'fallback' : 'chime')
      player.start(ctx.currentTime + .035)
    } catch {
      if (current === control) stop()
    }
  }
  function speak(line: Line) {
    if (!device()) return
    if (waiting.length >= 2) waiting.shift()
    waiting.push(line)
    void next()
  }
  return { speak, stop }
}
