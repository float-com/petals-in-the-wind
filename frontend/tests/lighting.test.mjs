import test from 'node:test'
import assert from 'node:assert/strict'
import { lightFor, readLighting, readingMode } from '../src/lighting.ts'

test('auto follows the room, including midnight, with a saved choice before bootstrap', () => {
  const times = ['morning', 'afternoon', 'evening', 'late']
  assert.deepEqual(times.map(time => lightFor('auto', time)), ['paper', 'paper', 'candle', 'candle'])
  for (const value of ['paper', 'candle']) {
    assert.ok(times.every(time => lightFor(value, time) === value))
    assert.equal(lightFor('auto', undefined, value), value)
  }
})

test('reading preference ignores unsupported settings and tolerates blocked storage', () => {
  for (const value of ['bright', undefined, null, 1, {}]) assert.equal(readingMode(value), 'paper')
  assert.deepEqual(readLighting(), { mode: 'paper', light: 'paper' })
  const values = new Map([['petals.reading','auto'], ['petals.reading.last','candle']])
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => values.get(key) } })
    assert.deepEqual(readLighting(), { mode: 'auto', light: 'candle' })
    values.set('petals.reading', 'paper')
    assert.deepEqual(readLighting(), { mode: 'paper', light: 'paper' })
  } finally { delete globalThis.localStorage }
})
