import test from 'node:test'
import assert from 'node:assert/strict'
import { gameClock } from '../src/gameClock.ts'

test('game midnight follows the server, leaving calendar dates untouched', () => {
  const west = gameClock('en-US', 'America/Los_Angeles')
  assert.equal(west.date('2026-01-01'), 'January 1, 2026')
  assert.equal(west.date('2026-01-01T07:59:59Z'), 'December 31, 2025')
  assert.equal(west.date('2026-01-01T08:00:00'), 'January 1, 2026')
  assert.match(west.time('2026-07-01T07:01:00Z'), /12:01/)
  const east = gameClock('zh-CN')
  assert.equal(east.date('2026-01-01T16:00:00Z'), '2026年1月2日')
  assert.equal(east.time('2026-01-01T16:01:00Z'), '00:01')
})
