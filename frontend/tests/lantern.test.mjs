import test from 'node:test'
import assert from 'node:assert/strict'
import { judge, statusAt } from '../src/lanternPlay.ts'
import { outputTime, pentatonic } from '../src/lanternScore.ts'

test('precise event boundaries, late gaps, wrong-lane consumption and hydrated combo', () => {
  for (const [perfect_ms, good_ms] of [[68, 148], [48, 108]]) {
    const chart = { perfect_ms, good_ms, notes: [{ at: 2000, lane: 1 }, { at: 2500, lane: 3 }] }
    for (const sign of [-1, 1]) {
      assert.equal(judge(chart, {}, 1, 2000 + sign * perfect_ms).grade, 'perfect')
      assert.equal(judge(chart, {}, 1, 2000 + sign * good_ms).grade, 'good')
      assert.equal(judge(chart, {}, 1, 2000 + sign * (good_ms + 1)), undefined)
    }
    assert.deepEqual(judge(chart, {}, 2, 2000), { index: 0, grade: 'miss' })
    assert.equal(judge(chart, { 0: 'miss' }, 1, 2000), undefined)
    assert.deepEqual(statusAt(chart, {}, 2000 + good_ms), { done: 0, combo: 0, grade: undefined })
    assert.deepEqual(statusAt(chart, { 0: 'good' }, 3000), { done: 2, combo: 0, grade: 'miss' })
    assert.deepEqual(statusAt(chart, { 0: 'good', 1: 'perfect' }, 2500), { done: 2, combo: 2, grade: 'perfect' })
  }
})

test('the audio clock follows the speaker and falls back to subtracting estimated latency', () => {
  const ctx = { currentTime: 5, outputLatency: .08, baseLatency: .02,
    getOutputTimestamp: () => ({ performanceTime: 900, contextTime: 4.8 }) }
  assert.ok(Math.abs(outputTime(ctx, 400, 950) - 4.3) < 1e-9)
  assert.ok(Math.abs(outputTime(ctx, 400, 1500) - 3.8) < 1e-9)
  assert.equal(pentatonic[5], 783.991)
})
