import { chime, voiceChoice } from '../src/voiceQueue.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createSoundscape, readSound, soundText, storeSound, weatherSound } from '../src/soundscape.ts'

function install(t, name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { value, configurable: true })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, name, previous)
    else delete globalThis[name]
  })
}

test('sound defaults to off, separates saves and rejects corrupt or unavailable storage', t => {
  const data = new Map()
  install(t, 'localStorage', { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) })
  const muted = { enabled: false, volume: 35 }
  const playing = { enabled: true, volume: 19 }
  assert.deepEqual(readSound(null), muted)
  storeSound('a', playing)
  assert.deepEqual(readSound('a'), playing)
  assert.deepEqual(readSound('b'), muted)
  assert.deepEqual(readSound(null), muted)
  for (const invalid of ['{', '{"enabled":"yes","volume":80}', '{"enabled":true,"volume":101}']) {
    data.set('hutao.save.a.sound', invalid)
    assert.deepEqual(readSound('a'), muted)
  }
  delete globalThis.localStorage
  storeSound('a', playing)
  assert.deepEqual(readSound('a'), muted)
})

test('all sound labels and hints are paired, rain follows the game clock and snow can play during the day', () => {
  assert.deepEqual(Object.keys(soundText.en), Object.keys(soundText.zh))
  for (const key of Object.keys(soundText.zh)) {
    assert.match(soundText.en[key], /[a-z]/)
    assert.match(soundText.zh[key], /\p{Script=Han}/u)
  }
  assert.equal(weatherSound(), null)
  for (const period of ['morning', 'afternoon', 'evening', 'late']) {
    assert.equal(weatherSound({ weather: 'rain', period }), ['evening', 'late'].includes(period) ? 'rain' : null)
    assert.equal(weatherSound({ weather: 'snow', period }), 'snow')
    assert.equal(weatherSound({ weather: 'sun', period }), null)
  }
})

// Record the synthesized graph and envelope timing without opening a sound device.
function audioDevice(t) {
  const devices = []
  const voices = []
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    cancelScheduledValues() {},
    setTargetAtTime(value) { this.value = value },
    linearRampToValueAtTime(value, time) { this.attack = time },
    exponentialRampToValueAtTime(value, time) { this.end = time },
  })
  const node = () => ({
    disconnect() { this.output = null },
    connect(next) { this.output = next; return next },
    start(time) { this.startTime = time ?? 0; voices.push(this) },
    stop(time) { this.stopTime = time ?? 0 },
  })
  install(t, 'AudioContext', class {
    sampleRate = 200
    currentTime = 1
    state = 'suspended'
    constructor() { devices.push(this) }
    createGain() { return { ...node(), gain: param() } }
    createOscillator() { return { ...node(), frequency: param() } }
    createBiquadFilter() { return { ...node(), frequency: param() } }
    createBufferSource() { return node() }
    createBuffer() { return { getChannelData: () => new Float32Array(400) } }
    async resume() { this.state = 'running' }
    async suspend() { this.state = 'suspended' }
    async close() { this.state = 'closed' }
  })
  return { devices, voices }
}

test('only an opted-in trusted gesture starts sound, hiding clears queued effects and closing releases the device', t => {
  const { devices, voices } = audioDevice(t)
  const mixer = createSoundscape({ enabled: false, volume: 55 }, assert.fail)
  const gesture = { isTrusted: true }
  mixer.weather('rain')
  mixer.activate(gesture)
  mixer.configure({ enabled: true, volume: 55 })
  mixer.activate({ isTrusted: false })
  mixer.play('tea')
  assert.equal(devices.length, 0)
  mixer.activate(gesture)
  mixer.activate(gesture)
  assert.equal(devices.length, 1)
  assert.equal(devices[0].state, 'running')
  assert.equal(voices.length, 1)
  const rain = voices[0]
  assert.equal(rain.loop, true)
  assert.equal(rain.output.output.output.gain.value, .55)
  mixer.configure({ enabled: true, volume: 19 })
  assert.equal(rain.output.output.output.gain.value, .19)
  mixer.weather('snow')
  const snow = voices[1]
  assert.equal(rain.stopTime, 0)
  assert.ok(snow.output.frequency.value < rain.output.frequency.value)
  assert.equal(snow.buffer, rain.buffer)
  mixer.play('award')
  assert.equal(voices.length, 6)
  mixer.visibility(true)
  assert.equal(devices[0].state, 'suspended')
  assert.ok(voices.every(note => note.stopTime === 0))
  mixer.play('shutter')
  assert.equal(voices.length, 6)
  mixer.visibility(false)
  assert.equal(voices.length, 7)
  assert.equal(voices.at(-1).loop, true)
  mixer.configure({ enabled: false, volume: 19 })
  assert.equal(devices[0].state, 'closed')
  assert.ok(voices.every(note => note.stopTime === 0))
})

test('distinct envelopes, ascending hit scale, reduced-motion single notes and silent zero volume', t => {
  const { voices } = audioDevice(t)
  const mixer = createSoundscape({ enabled: true, volume: 30 }, assert.fail)
  mixer.activate({ isTrusted: true })
  for (const effect of ['tea', 'pet', 'page', 'shutter', 'award']) {
    const before = voices.length
    mixer.play(effect)
    assert.ok(voices.length > before + 1)
    assert.ok(voices.slice(before).every(v => v.stopTime > v.startTime && v.stopTime < 2.2))
  }
  for (let hit = 1; hit <= 9; hit++) mixer.play('hit', hit)
  const scale = voices.slice(-9).map(v => v.frequency.value)
  assert.ok(scale.slice(1, 8).every((hz, i) => hz > scale[i]))
  assert.equal(scale[0], scale[8])
  mixer.reduce(true)
  const before = voices.length
  mixer.weather('rain')
  mixer.play('shutter')
  mixer.play('award')
  assert.equal(voices.length, before + 2)
  assert.ok(voices.slice(-2).every(v => v.stopTime - v.startTime <= .16))
  mixer.configure({ enabled: true, volume: 0 })
  mixer.reduce(false)
  mixer.play('pet')
  assert.equal(voices.length, before + 2)
  mixer.close()
})

test('silent scores allocate nothing, resuming schedules at most six voices for a whole song', async t => {
  const { devices, voices } = audioDevice(t)
  const mixer = createSoundscape({ enabled: true, volume: 0 }, assert.fail)
  const gesture = { isTrusted: true }
  const song = { bpm: 120, notes: Array.from({ length: 48 }, (_, i) => ({ pitch: i % 8, at: 2000 + i * 300 })) }
  const leave = mixer.perform(song, performance.now())
  mixer.activate(gesture)
  assert.equal(devices.length, 0)
  mixer.configure({ enabled: true, volume: 50 })
  mixer.activate(gesture)
  await Promise.resolve()
  assert.equal(voices.length, 6)
  mixer.activate(gesture)
  assert.equal(voices.length, 6)
  mixer.visibility(true)
  assert.ok(voices.every(v => !v.output && !v.stopTime))
  mixer.visibility(false)
  await Promise.resolve()
  assert.equal(voices.length, 12)
  leave()
  assert.ok(voices.every(v => !v.output && !v.stopTime))
  mixer.play('hit')
  const envelope = voices.at(-1).output
  voices.at(-1).onended()
  mixer.play('hit')
  assert.equal(voices.at(-1).output, envelope)
  mixer.configure({ enabled: true, volume: 0 })
  assert.equal(devices[0].state, 'closed')
})

test('denied audio hardware raises one hint and keeps the game playable in silence', t => {
  let denials = 0
  install(t, 'AudioContext', class { constructor() { throw new Error('device busy') } })
  const mixer = createSoundscape({ enabled: true, volume: 10 }, () => denials++)
  mixer.activate({ isTrusted: true })
  mixer.play('tea')
  assert.equal(denials, 1)
  mixer.close()
})

test('an elapsed chart stays silent and a naturally ending note releases both audio nodes', async t => {
  const { voices } = audioDevice(t)
  const mixer = createSoundscape({ enabled: true, volume: 20 }, assert.fail)
  mixer.activate({ isTrusted: true })
  const song = { bpm: 120, notes: [{ pitch: 1, at: 2000 }] }
  const expired = mixer.perform(song, performance.now() - 60000)
  await Promise.resolve()
  assert.equal(voices.length, 0)
  expired()
  const stop = mixer.perform(song, performance.now())
  assert.ok(voices.length)
  for (const voice of voices) {
    const amp = voice.output
    voice.onended()
    assert.equal(voice.output, null)
    assert.equal(amp.output, null)
  }
  stop()
  mixer.close()
})

test('a browser can deny background transitions and release the context without an unhandled rejection', async t => {
  const { devices } = audioDevice(t)
  const mixer = createSoundscape({ enabled: true, volume: 15 }, assert.fail)
  mixer.activate({ isTrusted: true })
  await Promise.resolve()
  const ctx = devices[0]
  ctx.suspend = ctx.resume = ctx.close = async () => { throw new Error('interrupted') }
  mixer.visibility(true)
  mixer.visibility(false)
  mixer.close()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(ctx.onstatechange, null)
})

test('stale song cleanup cannot stop a newer performance during a device state change', async t => {
  const { devices, voices } = audioDevice(t)
  const song = { bpm: 120, notes: [{ pitch: 2, at: 2000 }] }
  let failures = 0
  const mixer = createSoundscape({ enabled: true, volume: 20 }, () => failures++)
  mixer.visibility(false)
  mixer.visibility(true)
  mixer.visibility(false)
  mixer.reduce(false)
  mixer.weather(null)
  mixer.activate({ isTrusted: true })
  await Promise.resolve()
  const first = mixer.perform(song, performance.now())
  const second = mixer.perform(song, performance.now())
  first()
  assert.ok(voices.at(-1).output)
  const ctx = devices[0]
  ctx.state = 'suspended'
  ctx.onstatechange()
  assert.ok(voices.every(v => !v.output))
  ctx.state = 'running'
  ctx.createOscillator = () => { throw new Error('unavailable') }
  ctx.onstatechange()
  assert.equal(failures, 1)
  second()
  mixer.close()
})

test('voice consent is opt-in for each tab and save, chimes have bounded non-silent waveforms', t => {
  const records = new Map()
  install(t, 'sessionStorage', { getItem: key => records.get(key), setItem: (key, val) => records.set(key, val) })
  assert.equal(voiceChoice('one'), 'off')
  assert.equal(voiceChoice('one', 'server'), 'server')
  assert.equal(voiceChoice('two'), 'off')
  assert.equal(voiceChoice('one'), 'server')
  const ctx = { sampleRate: 44100, createBuffer(n, size) {
    assert.equal(n, 1)
    const data = new Float32Array(size)
    return { getChannelData: () => data }
  } }
  const lengths = new Set()
  for (const emotion of ['warm', 'happy', 'sleepy', 'shy', 'calm']) {
    const samples = chime(ctx, { text: '风起，梅落。再来一碗羹？'.repeat(10), emotion }, false).getChannelData(0)
    const short = chime(ctx, { text: 'Tea?', emotion }, true).getChannelData(0)
    const peak = samples.reduce((a, x) => Math.max(a, Math.abs(x)), 0)
    const rms = Math.sqrt(samples.reduce((a, x) => a + x * x, 0) / samples.length)
    lengths.add(samples.length)
    assert.equal(samples[0], 0)
    assert.ok(Math.abs(samples.at(-1)) < .0002)
    assert.ok(peak < .3 && rms > .01 && rms < .12)
    assert.ok(samples.length < 44100 * 2.3 && short.length < 44100 * .4)
  }
  assert.equal(lengths.size, 3)
})

test('speech ducks the weather without altering master, queues in order and restores on stop/end', async t => {
  const { devices, voices } = audioDevice(t)
  const state = []
  const mixer = createSoundscape({ enabled: true, volume: 60 }, assert.fail, s => state.push(s))
  mixer.weather('rain')
  mixer.activate({ isTrusted: true })
  devices[0].decodeAudioData = async () => ({ duration: 3 })
  const air = voices[0].output.output
  const full = air.gain.value
  const line = { text: 'Tea?', emotion: 'happy' }
  mixer.speech.speak(line)
  mixer.speech.speak({ ...line, load: async () => new ArrayBuffer(44) })
  assert.equal(voices.length, 2)
  assert.equal(air.output.gain.value, .6)
  assert.ok(air.gain.value < full * .25)
  voices[1].onended()
  assert.equal(air.gain.value, full)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(state, ['chime', 'waiting', 'server'])
  assert.equal(voices.length, 3)
  assert.ok(air.gain.value < full * .25)
  mixer.speech.stop()
  assert.equal(voices[2].stopTime, 0)
  assert.equal(air.gain.value, full)
  assert.equal(state.at(-1), 'idle')
  mixer.speech.speak(line)
  voices.at(-1).onended()
  assert.equal(air.gain.value, full)
  mixer.close()
})

test('canceled downloads cannot restart playback and an invalid response falls back to a local buffer', async t => {
  const { voices } = audioDevice(t)
  const state = []
  const mixer = createSoundscape({ enabled: true, volume: 60 }, assert.fail, s => state.push(s))
  mixer.activate({ isTrusted: true })
  const line = { text: '晚安', emotion: 'sleepy' }
  let signal, complete
  mixer.speech.speak({ ...line, load: s => {
    signal = s
    return new Promise(resolve => { complete = resolve })
  } })
  mixer.visibility(true)
  assert.equal(signal.aborted, true)
  complete(new ArrayBuffer(64))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(voices.length, 0)
  mixer.visibility(false)
  mixer.speech.speak({ ...line, load: async () => { throw new Error('offline') } })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(voices.length, 1)
  assert.equal(state.at(-1), 'fallback')
  mixer.configure({ enabled: false, volume: 60 })
  assert.equal(state.at(-1), 'idle')
  assert.equal(voices[0].stopTime, 0)
})
