import { drawWeek } from '../src/weeklyCard.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import * as bookCopy from '../src/bookCopy.ts'
import * as cards from '../src/keepsakeCard.ts'

const poem = {
  id: 'thirsty-moon',
  title: { zh: '谁偷喝了茶', en: 'The Tea Thief' },
  lines: { zh: ['茶香绕过小木桌，', '阿飘捧着空杯乐。'], en: ['Tea curls above the table, white and thin.', 'Wisp holds an empty cup and hides a grin.'] },
}

// Render the Diary components against one authenticated snapshot. No browser,
// storage, network or external dependencies are needed for the controls.
function scrapbook(language, stage, poems, photos) {
  let pages
  const data = {
    '/life/status': { stage, nickname: '小梅'.repeat(8), days: 30, categories: [] },
    '/poetry': { poems },
    '/photos/list': { photos },
  }
  function component(name) {
    const file = new URL('../src/' + name + '.tsx', import.meta.url)
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
    })
    const require = createRequire(file)
    const react = require('react')
    const modules = {
      react: { ...react, useLayoutEffect() {}, useState: value => react.useState(value === 'stages' ? 'card' : value) },
      'react-router-dom': { Link: ({ to, children }) => createElement('a', { href: to }, children), useLocation: () => ({ hash: '#memories' }) },
      './i18n': { useLanguage: () => ({ language, number: String, date: String, time: String }) },
      './expansion': { useLocalizedData: path => ({ data: data[path], lastData: data[path] }) },
      './Sound': { useSound: () => ({}) },
      './Appearance': { LightingSettings: () => null },
      './keepsakeCard': cards,
      './bookCopy': bookCopy,
      './api': {},
      './usePicture': { usePicture: () => ({ image: undefined }) },
    }
    const exports = {}
    runInNewContext(outputText, { exports, require: id => id.endsWith('.css') ? {} : modules[id] ?? require(id) })
    return exports.default
  }
  const Book = component('CompanionBook')
  const Editor = component('KeepsakeEditor')
  const html = renderToStaticMarkup(createElement(Book, { life: { data: data['/life/status'] }, Card: props => {
    pages = props.pages
    return createElement(Editor, props)
  } }))
  return { html, pages }
}

test('the scrapbook in each language offers only unlocked stories, earned verses and available originals', () => {
  for (const language of ['zh', 'en']) {
    const empty = scrapbook(language, 1, [], [])
    assert.equal(empty.pages.length, 1)
    assert.match(empty.html, /id="card-verse" disabled/)
    assert.match(empty.html, /href="\/chat"/)
    assert.match(empty.html, language === 'zh' ? /梅花诗笺纪念卡/ : /Plum Blossom Keepsake/)
    const { html, pages } = scrapbook(language, 3, [poem], [
      { id: 27, token: 'private-token', has_image: true }, { id: 44, has_image: false },
    ])
    assert.equal(pages.length, 3)
    assert.match(html, /value="thirsty-moon-1"/)
    assert.match(html, /value="27"/)
    assert.doesNotMatch(html, /private-token|value="44"|In Tune|心有灵犀/)
    assert.match(html, /href="\/album"/)
    for (const frame of Object.values(cards.frames)) assert.ok(html.includes(frame[language]))
    assert.match(html, /data-export="keepsake" disabled/)
  }
})

test('long words, curly quotes and CJK punctuation wrap without losing the excerpt', () => {
  const sample = '“小梅”，茶香绕过「小木桌」。 Wisp’s VeryVeryVeryLongWord'
  const width = value => Array.from(value).length
  assert.deepEqual(cards.wrapLines('', 10, width), [])
  const lines = cards.wrapLines(sample, 10, width)
  assert.ok(lines.every(line => line && width(line) <= 10))
  assert.equal(lines.join('').replaceAll(' ', ''), sample.replaceAll(' ', ''))
  assert.equal(cards.collectedLines([]).length, 0)
  assert.equal(cards.collectedLines([poem]).length, 2)
})

function painter() {
  const text = []
  const pictures = []
  const curves = []
  const pen = new Proxy({
    measureText(value) {
      const px = parseInt(this.font.match(/\d+px/)[0])
      return { width: Array.from(value).reduce((w, char) => w + (char.codePointAt(0) > 255 ? px : px * .6), 0) }
    },
    createLinearGradient() { return { addColorStop() {} } },
    fillText(value, x, y, width) {
      if (width) assert.ok(this.measureText(value).width <= width)
      text.push({ value, x, y })
    },
    drawImage(image, ...rect) { pictures.push(rect) },
  }, { get(target, key) { return target[key] ?? ((...args) => curves.push([key, ...args])) } })
  return { pen, text, pictures, curves }
}

test('all eight stories fit both languages above the verse and preserve portrait photos', () => {
  const { pages } = scrapbook('zh', 8, [poem], [])
  assert.equal(pages.length, 8)
  const verse = cards.collectedLines([poem])[0].line
  for (const page of pages) for (const excerpt of page.lines) {
    const { pen, text, pictures } = painter()
    cards.drawCard(pen, 'plum', page.title, excerpt, verse, { naturalWidth: 440, naturalHeight: 830 })
    const [, , w, h] = pictures[0]
    assert.equal(h, 578)
    assert.ok(Math.abs(w / h - 440 / 830) < .001)
    const section = (top, bottom) => text.filter(item => item.y > top && item.y < bottom).map(item => item.value).join('').replaceAll(' ', '')
    assert.equal(section(850, 1160), (excerpt.zh + excerpt.en).replaceAll(' ', ''))
    assert.equal(section(1175, 1310), (verse.zh + verse.en).replaceAll(' ', ''))
  }
})

test('three distinct hand-drawn borders also work without a network image or poem', () => {
  const styles = Object.keys(cards.frames).map(frame => {
    const { pen, curves, pictures } = painter()
    cards.drawCard(pen, frame, poem.title, cards.collectedLines([poem])[0].line, undefined, null)
    assert.equal(pictures.length, 0)
    assert.ok(curves.some(([shape]) => shape === 'bezierCurveTo'))
    return JSON.stringify(curves)
  })
  assert.equal(new Set(styles).size, 3)
})

test('the dated keepsake carries the original day under the photograph', () => {
  const { pen, text } = painter()
  cards.pictureWindow(pen, 'plum', { naturalWidth: 1100, naturalHeight: 500 }, '2026-12-19')
  assert.deepEqual(text.find(t => t.value === '2026-12-19'), { value: '2026-12-19', x: 818, y: 815 })
})

test('the weekly card draws day markers and both languages with or without a photo', () => {
  const days = Array.from({ length: 7 }, (_, index) => ({ date: '2026-12-' + (10 + index), together: index % 2 === 0 }))
  const report = { days, games: 12, messages: 15, awards: 3, photos: 1, outfit: null,
    food: { zh: '梅花糕', en: 'Plum cake', count: 8 } }
  for (const photo of [null, { naturalWidth: 440, naturalHeight: 830 }]) {
    const { pen, pictures, text } = painter()
    drawWeek(pen, report, photo, photo ? days[0].date : undefined)
    assert.equal(pictures.length, photo ? 1 : 0)
    assert.deepEqual(text.filter(item => item.y === 986).map(item => item.value), days.map(day => day.date.slice(-2)))
    assert.deepEqual(text.filter(item => item.y === 1060).map(item => item.value), ['15', '12', '3', '1'])
    for (const label of ['梅花糕 × 8', 'Plum cake × 8', '尚无记录', 'No entries yet']) {
      assert.ok(text.some(item => item.value === label))
    }
  }
})
