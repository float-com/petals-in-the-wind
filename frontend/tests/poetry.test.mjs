import test from 'node:test'
import assert from 'node:assert/strict'
import { poetryText } from '../src/poetryText.ts'

test('poetry chips, clues, rewards and book controls are localized in both languages', () => {
  assert.deepEqual(Object.keys(poetryText.zh), Object.keys(poetryText.en))
  for (const key of Object.keys(poetryText.en)) {
    assert.match(poetryText.en[key], /[A-Za-z]/)
    assert.match(poetryText.zh[key], /\p{Script=Han}/u)
  }
})
