import assert from 'node:assert/strict'
import { test } from 'node:test'
import { branchText, composeNote, noteForSubmission } from '../src/branchNotes.ts'
import { readingWisp, roomWisp, unlockedActs, wispText } from '../src/wispCompanion.ts'

test('both languages cover the branch and advanced Wisp actions, dialogue and study lines', () => {
  for (const { zh, en } of [branchText, wispText]) {
    assert.deepEqual(Object.keys(zh), Object.keys(en))
    for (const key of Object.keys(zh)) {
      const chinese = [zh[key]].flat()
      const english = [en[key]].flat()
      assert.equal(chinese.length, english.length)
      for (const line of chinese) assert.match(line, /\p{Script=Han}/u)
      for (const line of english) {
        assert.match(line, /[a-z]/i)
        assert.doesNotMatch(line, /\p{Script=Han}/u)
      }
    }
  }
  for (const words of Object.values(wispText)) {
    assert.equal(new Set([...words.lanternLines, ...words.petalLines]).size, 4)
  }
})

test('the branch preview matches both phrases and only sends keys, preserving the retry key', () => {
  const motif = { zh: '斟一杯热茶，', en: 'Over a cup of tea, ' }
  const wish = { zh: '愿你来去平安。', en: 'may your travels be safe.' }
  assert.deepEqual(composeNote(motif, wish), {
    zh: '斟一杯热茶，愿你来去平安。', en: 'Over a cup of tea, may your travels be safe.',
  })
  const draft = noteForSubmission('tea', 'peace')
  assert.match(draft.request_id, /^[0-9a-f]{32}$/)
  assert.deepEqual(Object.keys(draft).sort(), ['motif', 'request_id', 'wish'])
  assert.equal(noteForSubmission('tea', 'peace', draft), draft)
  assert.notEqual(noteForSubmission('rain', 'peace', draft).request_id, draft.request_id)
  assert.notEqual(noteForSubmission('tea', 'smile', draft).request_id, draft.request_id)
})

test('Wisp learns the lantern at level four and the petal at level five', () => {
  for (const level of [1, 2, 3]) {
    assert.deepEqual(unlockedActs(level), [])
    assert.equal(roomWisp(level, 'evening', { action: 'read' }), undefined)
    assert.equal(readingWisp(level, 'late', true), undefined)
  }
  assert.deepEqual(unlockedActs(4), ['lantern'])
  assert.deepEqual(unlockedActs(5), ['lantern', 'petal'])
  assert.deepEqual(unlockedActs(12), unlockedActs(5))
  for (const period of ['evening', 'late']) {
    assert.equal(readingWisp(4, period), 'lantern')
    assert.equal(roomWisp(4, period, { action: 'write' }), 'lantern')
    assert.equal(readingWisp(5, period), 'lantern')
    assert.equal(readingWisp(5, period, true), 'petal')
  }
  for (const period of ['morning', 'afternoon']) {
    assert.equal(readingWisp(4, period), undefined)
    assert.equal(readingWisp(5, period), 'petal')
    assert.equal(roomWisp(5, period, { action: 'read' }), 'petal')
  }
})

test('level five brings petals for a welcome or plum tree but leaves tea and naps alone', () => {
  for (const cue of [{ action: 'welcome' }, { group: 'plum' }, { furniture: 'plum_bonsai' }]) {
    assert.equal(roomWisp(4, 'morning', cue), undefined)
    assert.equal(roomWisp(5, 'morning', cue), 'petal')
  }
  for (const cue of [undefined, { action: 'doze' }, { action: 'welcome', tea: {} }]) {
    assert.equal(roomWisp(5, 'late', cue), undefined)
  }
})
