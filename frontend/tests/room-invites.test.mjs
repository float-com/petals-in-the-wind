import assert from 'node:assert/strict'
import test from 'node:test'
import { invitations, inviteWords, inviteAnswer } from '../src/roomInvites.ts'

test('every in-room invitation has three paired choices and replies', () => {
  for (const k of invitations) {
    for (const field of ['title', 'prompt', 'choices', 'replies']) {
      const en = [inviteWords.en[k][field]].flat(), zh = [inviteWords.zh[k][field]].flat()
      assert.equal(en.length, zh.length)
      assert.ok(en.every(v => /[a-z]/.test(v)))
      assert.ok(zh.every(v => /\p{Script=Han}/u.test(v)))
    }
    for (const hand of [0, 1, 2]) {
      const outcomes = [0, 1, 2].map(choice => inviteAnswer(k, choice, hand))
      assert.deepEqual(outcomes.toSorted(), [0, 1, 2])
      if (k === 'hands') {
        assert.equal(outcomes[hand], 0)
        assert.equal(outcomes[(hand + 1) % 3], 1)
      } else assert.deepEqual(outcomes, [0, 1, 2])
    }
  }
})
