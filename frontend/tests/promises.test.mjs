import assert from 'node:assert/strict'
import { test } from 'node:test'
import { greetingScript, nearFurniture } from '../src/lifeScene.ts'
import { promiseCopy, promiseKinds } from '../src/promiseCopy.ts'
import { cottagePoses, lifePoses } from '../src/roomActions.ts'

const ctx = {
  scene: 'hall', outfit: 'bunny', atmosphere: { period: 'morning', weather: 'sun' },
  status: { stage: 2, memories: [] }, poses: ['stretch', 'yawn'], furniture: [], stats: { energy: 70 },
}
const greeting = { kind: 'short', minutes_away: 30, delta_minutes: null }
function translated(zh, en) {
  assert.match(zh, /\p{Script=Han}/u)
  assert.match(en, /[a-z]/i)
  assert.doesNotMatch(en, /\p{Script=Han}/u)
}

test('promise note offers four choices, replies, time hints and retry in both languages', () => {
  const en = promiseCopy('en')
  const zh = promiseCopy('zh')
  assert.deepEqual(promiseKinds, ['cake', 'rain', 'walk', 'poem'])
  assert.deepEqual(Object.keys(zh), Object.keys(en))
  for (const key of Object.keys(zh)) {
    if (typeof zh[key] === 'string') translated(zh[key], en[key])
    else {
      assert.deepEqual(Object.keys(zh[key]), promiseKinds)
      assert.deepEqual(Object.keys(en[key]), promiseKinds)
      for (const kind of promiseKinds) translated(zh[key][kind], en[key][kind])
    }
  }
  for (const words of [en, zh]) {
    for (const key of ['hint', 'quiet']) assert.match(words[key], /30/)
    assert.ok(words.retry)
  }
})

test('a pending note alone cannot trigger a scene, including in a rainy preview', () => {
  const pending = { ...ctx, status: { ...ctx.status, promise: { kind: 'rain' } } }
  assert.deepEqual(greetingScript(pending, greeting), greetingScript(ctx, greeting))
  const preview = greetingScript({ ...pending, atmosphere: { period: 'late', weather: 'rain' } },
    { kind: 'scene', minutes_away: 720, delta_minutes: 60 })
  assert.ok(preview.every(step => !step.promiseScene))
})

test('each promise adds a unique bilingual scene even to the shortest welcome', () => {
  const lines = new Set()
  for (const promise of promiseKinds) {
    const [welcome, ...scene] = greetingScript(ctx, { ...greeting, promise })
    assert.equal(welcome.group, 'short')
    assert.equal(scene.length, 2)
    for (const cue of scene) {
      assert.equal(cue.promiseScene, promise)
      assert.ok([...lifePoses, ...cottagePoses].includes(cue.action))
      translated(...cue.line)
      lines.add(cue.line[1])
    }
  }
  assert.equal(lines.size, 8)
})

test('promise choreography uses the placed table and real rain, preserving the reply slot', () => {
  const table = { code: 'wooden_table', x: 14, y: 87 }
  const arrival = { kind: 'scene', minutes_away: 900, delta_minutes: 60 }
  const storm = { ...ctx, atmosphere: { period: 'late', weather: 'rain' }, furniture: [table] }
  const cake = greetingScript(storm, { ...arrival, promise: 'cake' })
  const reach = cake.find(cue => cue.furniture === table.code)
  assert.ok(reach.savedCake)
  assert.deepEqual(reach.point, nearFurniture(table))
  assert.ok(cake.every(cue => cue.group !== 'rainCake'))
  assert.equal(cake.filter(cue => cue.ask).length, 1)
  const wet = greetingScript(storm, { ...arrival, promise: 'rain' })
  const dry = greetingScript(ctx, { ...arrival, promise: 'rain' })
  assert.match(wet.find(cue => cue.line).line[1], /eaves/)
  assert.match(dry.find(cue => cue.line).line[1], /teacup/)
  assert.equal(wet.filter(cue => cue.ask).length, 1)
})
