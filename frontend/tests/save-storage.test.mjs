import test from 'node:test'
import assert from 'node:assert/strict'
import { saveStorageKey } from '../src/saveStorage.ts'

test('switching invited players keeps snapshots, round progress and tale history separate', () => {
  for (const key of ['photo.same-token', 'round.ghost', 'cottage.tales']) {
    assert.notEqual(saveStorageKey(key, 'friend-1'), saveStorageKey(key, 'friend-2'))
    assert.notEqual(saveStorageKey(key, 'friend-1'), saveStorageKey(key, null))
  }
  assert.equal(saveStorageKey('photo.old-token', null), 'hutao.photo.old-token')
})
