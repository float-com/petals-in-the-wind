import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyHistory, historyPage, historyQuery, withTurn } from '../src/chatHistory.ts'

const rows = Array.from({ length: 5080 }, (_, i) => ({ id: 3 * i + 1 }))
test('over five thousand interleaved messages keep a bounded window with usable cursors in both directions', () => {
  let page = historyPage(emptyHistory, 'latest', rows.slice(-41))
  assert.deepEqual(page.items, rows.slice(-40))
  while (page.earlier) {
    const first = rows.indexOf(page.items[0])
    assert.equal(historyQuery('earlier', page), '/chat/history?limit=41&before_id=' + rows[first].id)
    page = historyPage(page, 'earlier', rows.slice(Math.max(0, first - 41), first))
    assert.deepEqual(page.items, rows.slice(Math.max(0, first - 40), Math.min(rows.length, first + 80)))
  }
  assert.equal(page.items[0], rows[0])
  while (page.later) {
    const last = rows.indexOf(page.items.at(-1))
    assert.equal(historyQuery('later', page), '/chat/history?limit=41&after_id=' + rows[last].id)
    page = historyPage(page, 'later', rows.slice(last + 1, last + 42))
    assert.deepEqual(page.items, rows.slice(last - 79, last + 41))
  }
  const appended = withTurn(page, { id: 30000 }, { id: 30001 })
  assert.equal(appended.items.length, 120)
  assert.equal(appended.items.at(-2).id, 30000)
  assert.equal(appended.items.at(-1).id, 30001)
  assert.equal(historyQuery('latest', appended), '/chat/history?limit=41')
})

test('short pages, a return to the newest and empty history expose only real directions', () => {
  let page = historyPage(emptyHistory, 'latest', rows.slice(0, 40))
  assert.equal(page.earlier, false)
  assert.equal(page.later, false)
  assert.deepEqual(historyPage(page, 'latest', []), emptyHistory)
  assert.throws(() => historyQuery('earlier', emptyHistory))
  page = historyPage(page, 'later', rows.slice(40, 47))
  assert.deepEqual(page.items, rows.slice(0, 47))
  assert.equal(page.later, false)
})

test('the first turn starts a complete history and only a clipped page gains an earlier cursor', () => {
  assert.deepEqual(withTurn(emptyHistory, rows[0], rows[1]), { items: rows.slice(0, 2), earlier: false, later: false })
  const current = { ...emptyHistory, items: rows.slice(0, 120) }
  assert.deepEqual(withTurn(current, rows[120], rows[121]), { items: rows.slice(2, 122), earlier: true, later: false })
})
