import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { awardStories } from '../src/awardStories.ts'

function load(name, modules = {}) {
  const file = new URL('../src/' + name + '.tsx', import.meta.url)
  const require = createRequire(file)
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  runInNewContext(outputText, { exports, require: id => id.endsWith('.css') ? {} : modules[id] ?? require(id) })
  return exports
}

const art = load('art/AchievementBadge')
const snack = { code: 'first_feed', en: 'Chief Snack Officer', zh: '首席投喂官' }
const codes = ['first_feed', 'intimacy_50', 'streak_3', 'first_outing', 'ghost3', 'harvest10',
  'cook5', 'work3', 'photo10', 'story5', 'wardrobe4', 'bond100', 'harbor_lights', 'seven_curios', 'fourteen_curios', 'armory_master',
  'lantern_chain', 'wisp_stack', 'golden_wisp', 'six_games', 'pair_sleuth', 'snow_ink_gift',
  'three_bouquets', 'three_books', 'nine_secrets', 'study_trio', 'three_portraits', 'four_roads']

test('every achievement has its own self-contained hand-drawn emblem', () => {
  const badges = codes.map(code => {
    const svg = renderToStaticMarkup(createElement(art.AchievementBadge, { code }))
    assert.match(svg, /^<svg .*aria-hidden="true"/)
    assert.match(svg, /<path/)
    assert.doesNotMatch(svg, /<image|<text|https?:|undefined|NaN/)
    return svg
  })
  assert.deepEqual(codes.toSorted(), Object.keys(awardStories).toSorted())
  assert.equal(new Set(badges).size, codes.length)
})

function panel(language, selected) {
  const titles = { first_feed: snack[language], ghost3: language === 'en' ? 'Wisp Whisperer' : '阿飘翻译官' }
  const data = {
    '/titles': { selected, revision: 7, titles },
    '/achievements': [
      { code: 'first_feed', name: 'A', unlocked_at: '2026-07-15T00:00:00Z' },
      { code: 'ghost3', name: 'B', unlocked_at: null },
    ],
  }
  const posts = []
  const buttons = {}
  const runtime = createRequire(import.meta.url)('react/jsx-runtime')
  const modules = {
    'react/jsx-runtime': { ...runtime, jsxs: (tag, props, key) => {
      if (props['data-title']) buttons[props['data-title']] = props
      return runtime.jsxs(tag, props, key)
    } },
    'react-router-dom': {
      useLocation: () => ({ hash: '#achievements' }),
      Link: ({ to, children, ...rest }) => createElement('a', { href: to, ...rest }, children),
    },
    './art/AchievementBadge': art,
    './awardStories': { awardStories },
    './i18n': { useLanguage: () => ({ language, copy: { diary: {} }, date: String, number: String }) },
    './api': { post: async (path, body, locale) => { posts.push({ path, ...body, locale }); return data[path] } },
    './expansion': { useLocalizedData: path => ({ data: data[path], replace() {} }) },
  }
  const Wall = load('AchievementWall', modules).default
  const { PlayerTitle } = load('PlayerTitle', modules)
  const html = renderToStaticMarkup(createElement(Wall, { journalReady: true }))
  const status = renderToStaticMarkup(createElement(PlayerTitle, { title: selected ? snack : null }))
  return { html, status, posts, buttons }
}

test('localized status links and the medal wall agree on earned, locked and selected titles', () => {
  for (const lang of ['zh', 'en']) {
    const { status, html, buttons } = panel(lang, snack.code)
    assert.match(status, /href="\/diary#achievements"/)
    assert.match(status, /data-equipped="first_feed"/)
    assert.ok(status.includes(snack[lang]))
    assert.ok(html.includes(snack[lang]))
    assert.match(html, lang === 'zh' ? /摘下称谓/ : /Remove/)
    assert.match(html, lang === 'zh' ? /未解锁/ : /Locked/)
    assert.ok(buttons.first_feed['aria-pressed'])
    assert.ok(buttons.ghost3.disabled)
    assert.equal(buttons.first_feed.disabled, false)
  }
})

test('same-turn double taps send one revision-checked selection or removal', () => {
  for (const selected of [null, snack.code]) {
    const { buttons, posts } = panel('en', selected)
    buttons.first_feed.onClick()
    buttons.first_feed.onClick()
    assert.deepEqual(posts, [{ path: '/titles', code: selected ? null : snack.code, revision: 7, locale: 'en' }])
  }
})
