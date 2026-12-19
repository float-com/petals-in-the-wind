import assert from 'node:assert/strict'
import test from 'node:test'
import { chooseActivity, rememberActivity, stationActivity } from '../src/lifeScene.ts'

const context = {
  outfit: 'jade', scene: 'hall',
  atmosphere: { weather: 'rain', period: 'late' },
  stats: { hunger: 20, mood: 23, energy: 10 },
  status: { stage: 1, memories: [] },
  furniture: Object.keys(stationActivity).map(code => ({ code, x: 25, y: 75 })),
  poses: ['tea'],
}

test('the next routine excludes the last three distinct activities and manual choices', () => {
  assert.deepEqual(rememberActivity(['read', 'tea', 'walk'], stationActivity.tea_table), ['tea', 'read', 'walk'])
  for (const room of [context, { ...context, furniture: [], stats: { hunger: 60, mood: 60, energy: 70 } }]) {
    let recent = ['tea', 'read', 'lamp']
    for (let i = 0; i < 200; i++) {
      const { name } = chooseActivity(room, recent, () => (i * 37 % 200) / 200)
      assert.ok(!recent.includes(name), name)
      recent = rememberActivity(recent, name)
    }
  }
})

test('late-night bed, rug and clock routines do not lead straight into another nap', () => {
  const rest = ['sleep', 'nap', 'clock']
  for (const previous of rest) {
    for (let i = 0; i < 128; i++) {
      const activity = chooseActivity(context, previous, () => i / 128)
      assert.ok(!rest.includes(activity.name), activity.name)
    }
  }
})
