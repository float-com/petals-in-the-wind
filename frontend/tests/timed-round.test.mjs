import assert from 'node:assert/strict'
import test from 'node:test'
import { canHit, recoverHits, storeHits } from '../src/timedRound.ts'
import { saveStorageKey } from '../src/saveStorage.ts'

const round = {
  round_id: 'new', duration_seconds: 2,
  targets: [{ id: 'a', offset_ms: 200, duration_ms: 300 }, { id: 'b', offset_ms: 1900, duration_ms: 300 }],
}

test('timed games include the opening instant and stop at the earlier of target or round expiry', () => {
  for (const [id, ms, allowed] of [
    ['a', 199.99, false], ['a', 200, true], ['a', 499.99, true], ['a', 500, false],
    ['b', 1899, false], ['b', 1900, true], ['b', 1999.99, true], ['b', 2000, false],
    ['x', 201, false], ['a', NaN, false],
  ]) assert.equal(canHit(round, [], id, ms), allowed)
  assert.equal(canHit(round, ['a'], 'a', 210), false)
  assert.equal(canHit(round, ['a'], 'b', 1950), true)
})

test('round recovery checks the game, current save, round, target list and duplicates', t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const data = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true, value: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) },
  })
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'sessionStorage', before)
    else delete globalThis.sessionStorage
  })
  storeHits('blossom', 'new', ['a', 'b', 'c', 'a', 1, null], 'one')
  assert.deepEqual(recoverHits('blossom', round, 'one'), ['a', 'b'])
  assert.deepEqual(recoverHits('blossom', round, 'two'), [])
  assert.deepEqual(recoverHits('ghost', round, 'one'), [])
  assert.deepEqual(recoverHits('blossom', { ...round, round_id: 'old' }, 'one'), [])
  for (const value of ['{', '{"roundId":"new","hits":"a"}']) {
    data.set(saveStorageKey('round.blossom', 'one'), value)
    assert.deepEqual(recoverHits('blossom', round, 'one'), [])
  }
  delete globalThis.sessionStorage
  assert.doesNotThrow(() => storeHits('blossom', 'new', [], null))
  assert.deepEqual(recoverHits('blossom', round, null), [])
})
