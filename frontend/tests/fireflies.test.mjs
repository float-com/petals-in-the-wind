import assert from 'node:assert/strict'
import test from 'node:test'
import { lanterns } from '../src/lanternBook.ts'
import { fireflies } from '../src/fireflies.ts'
import { clueText } from '../src/sideBooks.ts'
import { readerKey, swipeStep } from '../src/storyPlayback.ts'

for (const [read, acts] of [[fireflies, [10, 11, 12]], [lanterns, [14, 15, 16]]])
test(read.name + ' · every route has matching speakers, distinct dialogue, localized notes and a responsive finale', () => {
  for (const language of ['en', 'zh']) {
    const endings = new Set()
    const pattern = language === 'en' ? /[a-z]/i : /\p{Script=Han}/u
    for (let mask = 0; mask < 8; mask++) {
      const latest = Object.fromEntries(acts.map((n,i) => [n, mask & (1 << i) ? 'b' : 'a']))
      const state = { latest, ready: false, secrets: acts }
      const book = read(language, state)
      assert.match(clueText(book, state, language), pattern)
      const other = read(language === 'zh' ? 'en' : 'zh', state)
      assert.deepEqual(Object.keys(book.episodes), acts.map(String))
      for (const [n, episode] of Object.entries(book.episodes)) {
        assert.match(episode.note.lore, pattern)
        assert.match(episode.note.name, pattern)
        assert.equal(episode.note.name, episode.note.keyword)
        for (const key of ['x','y']) assert.ok(episode.note[key] > 12 && episode.note[key] < 88)
        for (const p of ['a','b']) {
          const lines = e => [...e.intro, ...e.paths[p].lines]
          assert.ok(lines(episode).length >= 12)
          assert.deepEqual(lines(episode).map(l => l.speaker), lines(other.episodes[n]).map(l => l.speaker))
          for (const line of lines(episode)) assert.match(line.text, pattern)
        }
        assert.notDeepEqual(episode.paths.a.lines, episode.paths.b.lines)
      }
      endings.add(JSON.stringify(book.finale.intro))
      const secret = read(language, { ...state, ready: true })
      assert.notEqual(secret.finale.title, book.finale.title)
      assert.ok(secret.finale.intro.length > book.finale.intro.length)
      assert.ok(clueText(secret, { ...state, true_ending: true }, language).includes(secret.finale.title))
    }
    assert.equal(endings.size, 8)
  }
})

test('page gestures reject vertical scroll, long press, short drags and chapter overflow', () => {
  assert.equal(swipeStep(49, 0, 300), -1)
  assert.equal(swipeStep(-70, 10, 200), 1)
  for (const motion of [[47, 0, 250], [70, 80, 100], [48, 10, 851]]) assert.equal(swipeStep(...motion), 0)
  assert.equal(readerKey('PageDown', 5, 6), 5)
  assert.equal(readerKey('ArrowLeft', 0, 6), 0)
  assert.equal(readerKey('Home', 3, 6), 0)
  assert.equal(readerKey('End', 3, 6), 5)
  assert.equal(readerKey(' ', 0, 6), 1)
  assert.equal(readerKey('Enter', 0, 6), undefined)
})
