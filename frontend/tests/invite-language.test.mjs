import test from 'node:test'
import assert from 'node:assert/strict'
import { createInviteLanguageChoice } from '../src/inviteLanguage.ts'

function memoryStorage() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
    removeItem: key => { values.delete(key) },
  }
}

test('only an explicit access-screen choice transfers, and only once', () => {
  const storage = memoryStorage()
  storage.setItem('hutao.inviteLanguage', 'zh')
  const choice = createInviteLanguageChoice(() => storage)
  assert.equal(choice.consume(), null)
  choice.select('zh')
  choice.select('en')
  assert.equal(choice.consume(), 'en')
  assert.equal(choice.consume(), null)
})

test('failed access attempts and reloads preserve the pending choice in the same tab', () => {
  const storage = memoryStorage()
  createInviteLanguageChoice(() => storage).select('zh')
  assert.equal(createInviteLanguageChoice(() => memoryStorage()).consume(), null)
  assert.equal(createInviteLanguageChoice(() => storage).consume(), 'zh')
  assert.equal(createInviteLanguageChoice(() => storage).consume(), null)
})

test('an inaccessible browser store still allows one handoff during this mount', () => {
  const choice = createInviteLanguageChoice(() => { throw new Error('blocked') })
  choice.select('zh')
  assert.equal(choice.consume(), 'zh')
  assert.equal(choice.consume(), null)
})
