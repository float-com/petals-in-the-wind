import assert from 'node:assert/strict'
import { test } from 'node:test'
import { executed } from './browserCoverage.mjs'

test('Chromium coverage distinguishes uncalled functions and nested block boundaries', () => {
  const hits = executed(12, [
    { ranges: [{ startOffset: 3, endOffset: 9, count: 2 }, { startOffset: 4, endOffset: 6, count: 0 }] },
    { ranges: [{ startOffset: 0, endOffset: 12, count: 1 }, { startOffset: 3, endOffset: 10, count: 0 }] },
  ])
  assert.deepEqual([...hits], [1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1])
})
