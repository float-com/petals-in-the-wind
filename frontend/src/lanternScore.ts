export type Pitch = { at: number; lane: number; pitch: number }
export type Song = { notes: Pitch[]; bpm: number }
export const pentatonic = [392, 440, 523.251, 587.33, 659.255, 783.991, 880, 1046.502]

// Align heard notes, animation frames and event.timeStamp on the same performance timeline.
// AudioContext.currentTime is the render head, which can run ahead of the loudspeaker.
export function outputTime(ctx: AudioContext, started: number, now: number) {
  const tick = ctx.getOutputTimestamp?.()
  if (tick?.contextTime !== undefined && tick.performanceTime !== undefined && tick.contextTime > 0 && Math.abs(now - tick.performanceTime) < 500) {
    return tick.contextTime + (started - tick.performanceTime) / 1000
  }
  return ctx.currentTime + (started - now) / 1000 - (ctx.baseLatency || 0) - (ctx.outputLatency || 0)
}

export function scheduleSong(ctx: AudioContext, destination: GainNode, song: Song, started: number) {
  const base = outputTime(ctx, started, performance.now())
  const safe = ctx.currentTime + .007
  const end = base + song.notes[song.notes.length - 1].at / 1000 + .57
  if (end <= safe) return () => {}
  // A fixed set of oscillators plays every note. Automate envelopes on the
  // audio thread, including the four-beat count-in, with no JavaScript timers.
  const voices = new Map<number, { tone: OscillatorNode; amp: GainNode }>()
  function pluck(id: number, at: number, hz: number, level: number, duration: number) {
    if (at < safe) return
    let voice = voices.get(id)
    if (!voice) {
      const tone = ctx.createOscillator()
      const amp = ctx.createGain()
      tone.type = id < 2 ? 'triangle' : 'sine'
      amp.gain.value = 0
      tone.connect(amp).connect(destination)
      tone.onended = () => { amp.disconnect(); tone.disconnect() }
      tone.start(at)
      tone.stop(end)
      voice = { tone, amp }
      voices.set(id, voice)
    }
    const { tone, amp } = voice
    tone.frequency.setValueAtTime(hz, at)
    const gain = amp.gain
    gain.setValueAtTime(0, at)
    gain.linearRampToValueAtTime(level, at + .004)
    gain.exponentialRampToValueAtTime(.0001, at + duration)
    gain.setValueAtTime(0, at + duration + .001)
  }
  const beat = 60 / song.bpm
  for (let n = 0; n < 36; n++) {
    const time = base + n * beat
    const accent = n % 4 === 0
    pluck(4, time, accent ? 1046.502 : 783.991, n < 4 ? .15 : .043, .066)
    if (n >= 4 && n % 2 === 0) pluck(5, time, accent ? 130.813 : 196, .12, .48)
  }
  for (const [i, note] of song.notes.entries()) {
    const time = base + note.at / 1000
    const hz = pentatonic[note.pitch]
    pluck(i % 2, time, hz, .21, .4)
    pluck(2 + i % 2, time, hz * 2.003, .069, .155)
  }
  return () => {
    for (const { tone, amp } of voices.values()) {
      amp.disconnect()
      tone.disconnect()
      tone.stop()
    }
    voices.clear()
  }
}
