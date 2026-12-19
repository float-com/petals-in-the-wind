import test from 'node:test'
import assert from 'node:assert/strict'
import { translations } from '../src/copy.ts'
import { bookCopy } from '../src/bookCopy.ts'
import { arcadeCopy } from '../src/gamesQuestsCopy.ts'
import { expansionCopy } from '../src/expansionCopy.ts'
import { storyText, interludes } from '../src/storyText.ts'
import { letterBook } from '../src/letterBook.ts'
import { fireflies } from '../src/fireflies.ts'
import { lanterns } from '../src/lanternBook.ts'
import { bookUI, clueText } from '../src/sideBooks.ts'

// Compare every nested label and ensure formatters preserve both amounts in both languages.
function paired(zh, en, path) {
  assert.equal(typeof zh, typeof en, path)
  if (typeof zh === 'object') {
    assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), path)
    for (const key of Object.keys(zh)) paired(zh[key], en[key], path + '.' + key)
  } else if (typeof zh === 'function') {
    for (const format of [zh, en]) {
      const flag = format.length > 1 && /streak|coinAmount|cooldown|unlock$/.test(path)
      for (const n of ['1', '24']) {
        const rendered = format(n, flag ? n === '1' : '57')
        assert.ok(rendered.includes(n), path)
        if (format.length > 1 && !flag) assert.ok(rendered.includes('57'), path)
        assert.doesNotMatch(rendered, /undefined|null|NaN/, path)
      }
    }
  } else if (typeof zh === 'string') {
    assert.ok(zh.trim() && en.trim(), path)
    assert.doesNotMatch(en, /\p{Script=Han}/u, path)
  }
}

test('core, expansion, reading and game copy share keys, plurals, prices and progress counts', () => {
  for (const { zh, en } of [translations, expansionCopy, arcadeCopy]) paired(zh, en, 'ui')
  for (const copy of [bookCopy, storyText, interludes]) paired(copy('zh'), copy('en'), copy.name)
  assert.equal(translations.en.common.coinAmount('1', true), '1 coin')
  assert.equal(translations.en.common.coinAmount('10', false), '10 coins')
  assert.equal(bookCopy('en').counts('1', '1'), '1 day together · 1 activity')
  assert.equal(bookCopy('en').counts('2', '3'), '2 days together · 3 activities')
})

test('all eight routes of the first letter produce distinct endings and the postscript adds lines', () => {
  const endings = { en: new Set(), zh: new Set() }
  for (let mask = 0; mask < 8; mask++) {
    const choices = Object.fromEntries([6, 7, 8].map((act, bit) => [act, mask & (1 << bit) ? 'a' : 'b']))
    for (const lang of ['en', 'zh']) {
      const ordinary = letterBook(lang, choices, false)
      const bonus = letterBook(lang, choices, true)
      assert.ok(bonus.finale.length > ordinary.finale.length)
      assert.deepEqual(bonus.finale.slice(0, ordinary.finale.length), ordinary.finale)
      endings[lang].add(ordinary.finale.map(line => line.text).join('\n'))
    }
    paired(letterBook('zh', choices, true), letterBook('en', choices, true), 'letter')
  }
  for (const set of Object.values(endings)) assert.equal(set.size, 8)
})

test('side-story clues progress from missing to route hint, ready and saved in both languages', () => {
  for (const lang of ['zh', 'en']) {
    for (const story of [fireflies, lanterns]) {
      const book = story(lang, { latest: {}, ready: false })
      const ui = bookUI(lang)
      const state = { secrets: [1, 2], ready: false, true_ending: false }
      assert.equal(clueText(book, state, lang), ui.missing)
      state.secrets.push(3)
      assert.equal(clueText(book, state, lang), book.clue)
      state.ready = true
      assert.equal(clueText(book, state, lang), ui.ready)
      state.true_ending = true
      assert.equal(clueText(book, state, lang), ui.hidden + ' · ' + book.finale.title)
    }
  }
})
