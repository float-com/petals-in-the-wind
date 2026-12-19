import test from 'node:test'
import assert from 'node:assert/strict'
import { categories, featured, guide, ready, stampText } from '../src/collectionStamps.ts'

test('every stamp category explains where to collect entries in both languages', () => {
  assert.deepEqual(categories, ['outfit', 'food', 'ghost', 'encounter'])
  assert.deepEqual(Object.keys(stampText.zh), Object.keys(stampText.en))
  for (const key of Object.keys(stampText.zh)) {
    const en = stampText.en[key], zh = stampText.zh[key]
    if (typeof en === 'string') {
      assert.match(zh, /\p{Script=Han}/u)
      assert.match(en, /[A-Za-z]/)
    } else {
      for (const group of categories) {
        assert.match(zh[group], /\p{Script=Han}/u)
        assert.match(en[group], /[A-Za-z]/)
        assert.match(guide[group], /^\//)
      }
    }
  }
  for (const t of Object.values(stampText)) assert.match(t.more, /\{n\}/)
})

test('feature a pending gift first, then the next locked stamp or the final souvenir', () => {
  const claimed = { earned_at: '2026-01-01', claimed_on: '2026-01-02' }
  const pending = { earned_at: '2026-01-01', claimed_on: null }
  const locked = { earned_at: null, claimed_on: null }
  assert.deepEqual([claimed, pending, locked].map(ready), [false, true, false])
  assert.equal(featured([claimed, pending, locked]), pending)
  assert.equal(featured([claimed, locked, locked]), locked)
  const final = { ...claimed }
  assert.equal(featured([claimed, claimed, final]), final)
})
