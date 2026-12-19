import test from 'node:test'
import assert from 'node:assert/strict'
import { poses, engineBadge, preferAI } from '../src/chatEngine.ts'

test('AI defaults to off and consent stays in this tab and save', () => {
  const map = new Map()
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: key => map.get(key), setItem: (key, value) => map.set(key, value),
  } })
  try {
    assert.equal(preferAI(null), false)
    assert.equal(preferAI('a', true), true)
    assert.equal(preferAI('b'), false)
    assert.equal(preferAI('a'), true)
    assert.equal(preferAI('a', false), false)
    delete globalThis.sessionStorage
    assert.equal(preferAI('a'), false)
    assert.equal(preferAI('a', true), true)
  } finally {
    if (saved) Object.defineProperty(globalThis, 'sessionStorage', saved)
  }
})

test('badge reflects remaining budget, local preference and actual fallback', () => {
  const status = { available: true, remaining: 3, limit: 30 }
  assert.equal(engineBadge(false, status), 'local')
  assert.equal(engineBadge(true), 'fallback')
  assert.equal(engineBadge(true, status), 'deepseek')
  assert.equal(engineBadge(true, status, 'local'), 'fallback')
  assert.equal(engineBadge(true, { ...status, remaining: 0 }), 'fallback')
  assert.equal(new Set(Object.values(poses)).size, 5)
  assert.equal(poses.warm, 'heart')
})
