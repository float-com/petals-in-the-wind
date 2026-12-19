// Launched by backend/tests/browser_check.py with four disposable invite saves.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const require = createRequire(import.meta.url)
const copy = require('../../backend/app/data/hutao_lines_2.json')
const { version } = require('../package.json')
const origin = process.env.E2E_ORIGIN
const codes = process.env.E2E_CODES?.split(',')
assert.match(origin || '', /^http:\/\/127\.0\.0\.1:\d+$/)
assert.equal(new Set(codes).size, 4)
const executablePath = process.env.E2E_CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(existsSync)
const pages = {
  '/': '.room-date', '/chat': '.chat-composer', '/games': '.arcade-card',
  '/quests': '.quest-detail', '/story': '.story-shelf', '/wardrobe': '.outfit-card',
  '/diary': '.award-count', '/shop': '.shop-card', '/outing': '.trip-controls',
  '/garden': '.gw-card', '/kitchen': '.gw-card', '/work': '.gw-card',
  '/album': '.album-tools button', '/collection': '.scrap-card',
}

const issues = []
const phone = page => page.viewportSize().width === 390
const previous = { photo: null, note: null }
const folder = fileURLToPath(new URL('../../.venv/tmp/', import.meta.url))
async function capture(page, name) {
  for (const dialog of await page.locator('dialog[open]').all()) {
    assert.equal(await dialog.evaluate(el => el.scrollWidth - el.clientWidth), 0, name + ' dialog')
  }
  if (process.env.E2E_SCREENSHOTS !== '1') return
  mkdirSync(folder, { recursive: true })
  const lang = await page.locator('html').getAttribute('lang')
  const file = 'check-' + page.viewportSize().width + '-' + lang + '-' + name + '.png'
  await page.screenshot({ path: path.join(folder, file) })
}

function monitor(page) {
  page.on('console', m => {
    if (m.type() === 'error') issues.push(page.url() + ' ' + m.text())
  })
  page.on('pageerror', err => issues.push(page.url() + ' ' + err.message))
  page.on('response', r => {
    if (r.status() >= 400) issues.push(r.status() + ' ' + new URL(r.url()).pathname)
  })
}

async function layout(page, lang, route) {
  await page.locator('main ' + pages[route]).first().waitFor()
  await page.locator('main h1').first().waitFor()
  const state = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const root = document.documentElement
    const visible = selector => [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length)
    const header = visible('.site-header-inner > .brand,.site-nav,.header-tools,.mobile-header-tools')
    const overlap = header.some((a, i) => header.slice(i + 1).some(b => {
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect()
      return Math.min(x.right, y.right) > Math.max(x.left, y.left) && Math.min(x.bottom, y.bottom) > Math.max(x.top, y.top)
    }))
    const rows = new Set(visible('.site-nav a').map(el => el.offsetTop))
    return {
      wrapped: rows.size > 1, path: location.pathname, lang: root.lang, title: document.querySelector('main h1').innerText,
      overflow: Math.max(root.scrollWidth, document.body.scrollWidth) - root.clientWidth, overlap,
      errors: visible('.inline-error,.connection-banner,[role="alert"]').map(el => el.innerText),
    }
  })
  assert.match(state.title, lang === 'zh' ? /[\u4e00-\u9fff]/ : /[a-zA-Z]/)
  assert.deepEqual(state, {
    wrapped: false, path: route, lang: lang === 'zh' ? 'zh-CN' : 'en', title: state.title, overflow: 0, overlap: false, errors: [],
  })
  assert.deepEqual(issues, [])
}

async function submit(page, selector, endpoint, method = 'POST') {
  const [response] = await Promise.all([
    page.waitForResponse(r => r.request().method() === method && r.url().startsWith(origin + '/api/' + endpoint)),
    page.locator(selector).first().click(),
  ])
  assert.equal(response.status(), 200, endpoint)
  return response
}

async function menu(page) {
  if (phone(page)) await page.locator('.mobile-menu-toggle').click()
}

async function login(page, lang, code) {
  await page.goto(origin)
  await page.locator('.access-form input').waitFor()
  const locale = lang === 'zh' ? 'zh-CN' : 'en'
  const toggle = page.locator('.access-screen .language-switch')
  if (await page.locator('html').getAttribute('lang') === locale) await toggle.click()
  await toggle.click()
  await page.locator('.access-form input').fill(code)
  const response = page.waitForResponse(r => r.url().endsWith('/api/room/bootstrap'))
  const session = await (await submit(page, '.access-form button', 'auth/login')).json()
  assert.ok(session.required && session.authenticated && session.player)
  const seed = await (await response).json()
  assert.ok(seed.life.first_tea_pending)
  assert.equal(seed.life.promise, null)
  assert.equal(seed.character.coins, 80)
  assert.equal(seed.character.atmosphere.period, 'evening')
  await layout(page, lang, '/')
  await capture(page, 'home')
  await page.locator('.skip-link').focus()
  await page.keyboard.press('Enter')
  await page.locator('main:focus').waitFor()
  for (const expected of [lang === 'zh' ? 'en' : 'zh', lang]) {
    await menu(page)
    await page.locator('.site-header .language-switch:not(.access-logout)').click()
    await layout(page, expected, '/')
  }
}

async function tea(page) {
  await page.locator('.first-tea-actions .primary-button').click()
  await page.locator('.tea-panel').waitFor()
  await capture(page, 'tea')
  const finished = page.waitForResponse(r => r.url().endsWith('/api/life/first-tea/finish'), { timeout: 45000 })
  const replies = []
  for (let i = 0; i < 30; i++) {
    const next = page.locator('.tea-next, .tea-answer').first()
    if (!await next.count()) break
    const id = await next.getAttribute('data-answer')
    if (id) replies.push(id)
    await next.click()
  }
  assert.deepEqual(replies, ['stay', 'knock', 'plum'])
  assert.equal((await (await finished).json()).first_tea_pending, false)
  await page.locator('.tea-replay').waitFor()
}

async function sound(page) {
  await menu(page)
  const toggle = page.locator('.site-header .sound-toggle')
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  assert.equal(await page.evaluate(() => window.openedAudio || 0), 0)
  await toggle.click()
  await page.waitForFunction(() => window.openedAudio === 1)
  const volume = page.locator('.site-header input[type="range"]')
  await volume.press('ArrowRight')
  assert.equal(await volume.inputValue(), '36')
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await menu(page)
}

async function decorate(page) {
  await page.locator('.scene-decorate').click()
  const bed = page.locator('button.furniture-bed')
  await bed.scrollIntoViewIfNeeded()
  const box = await bed.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const saving = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/api/room/layout'))
  if (phone(page)) {
    const cdp = await page.context().newCDPSession(page)
    for (let n = 0; n <= 7; n++) await cdp.send('Input.dispatchTouchEvent', {
      type: n === 0 ? 'touchStart' : n === 7 ? 'touchEnd' : 'touchMove',
      touchPoints: n === 7 ? [] : [{ x: x + n * 2, y: y + n * 2 }],
    })
    await cdp.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 25, y + 20, { steps: 5 })
    await page.mouse.up()
  }
  const saved = await saving
  assert.equal(saved.status(), 200)
  const { furniture } = await saved.json()
  const moved = furniture.find(item => item.code === 'bed')
  assert.equal(moved.x, saved.request().postDataJSON().x)
  await page.locator('.scene-decorate').click()
  const data = { code: 'red_lantern' }
  assert.equal((await page.request.post('/api/shop/buy', { data })).status(), 200)
  const placed = await page.request.post('/api/room/layout', { data: { ...data, placed: true } })
  assert.equal(placed.status(), 200)
  for (const code of ['plum_bonsai', 'wooden_table', 'bookshelf']) {
    const response = await page.request.post('/api/room/layout', { data: { code, placed: true } })
    assert.equal(response.status(), 200)
  }
  assert.equal((await page.request.post('/api/character/signin')).status(), 200)
  await page.reload()
  await page.locator('.tea-replay').waitFor()
  const fortune = await (await submit(page, '.furniture-red_lantern', 'calendar/fortune')).json()
  assert.ok(Number.isInteger(fortune.atmosphere.keepsakes.fortune))
  await page.locator('.season-slip').waitFor()
  await capture(page, 'fortune')
  await page.locator('.season-dialog header button').click()
}

async function room(page, lang) {
  await sound(page)
  await tea(page)
  await decorate(page)
  await submit(page, '.action-grid button', 'character/feed')
  const award = page.locator('.award-dialog[open]')
  await award.locator('button:focus').waitFor()
  assert.ok(await award.evaluate(el => el.matches(':modal')))
  await capture(page, 'award')
  await page.keyboard.press('Escape')
  await award.waitFor({ state: 'hidden' })
  for (const duet of ['tea', 'reading']) {
    await page.locator('[data-play-duet=' + duet + ']').click()
    const effect = duet === 'tea' ? '.duet-petals' : '.duet-lamp'
    await page.locator('.room-furniture[data-duet=' + duet + '] ' + effect).first().waitFor({ timeout: 20000 })
    if (phone(page)) {
      const motion = page.locator(duet === 'tea' ? '.duet-petal' : '.duet-flame').first()
      assert.equal(await motion.evaluate(el => getComputedStyle(el).animationName), 'none')
    }
    await page.locator('.room-scene').scrollIntoViewIfNeeded()
    await capture(page, duet + '-duet')
  }
  await page.locator('.wisp-corner').focus()
  await page.keyboard.press('Enter')
  const trick = lang === 'zh' ? 'petal' : 'lantern'
  await page.locator('.wisp-panel button[data-trick=' + trick + ']').click()
  await page.locator('.wisp-panel svg[data-wisp-act=' + trick + ']').waitFor()
  await capture(page, 'wisp')
  await page.keyboard.press('Escape')
  await page.locator('.wisp-panel').waitFor({ state: 'hidden' })
  await page.locator('.study-open').click()
  const study = page.locator('.study[open]')
  await study.locator('.primary-button').waitFor()
  await study.locator('[data-wisp-act]').first().waitFor()
  assert.match(await study.locator('.study-clock').innerText(), /^(25:00|24:5[0-9])$/)
  await capture(page, 'study')
  for (const [control, state] of [['primary', 'paused'], ['primary', 'running'], ['secondary', 'stopped']]) {
    const reply = await submit(page, '.study .' + control + '-button', 'focus/control')
    assert.equal((await reply.json()).state, state)
  }
  await study.waitFor({ state: 'hidden' })
  await page.locator('.promise-entry').click()
  await page.locator('.promise-choices button').nth(1).click()
  const note = await submit(page, '.promise-sheet .primary-button', 'life/promise')
  assert.equal((await note.json()).promise.kind, 'rain')
  await page.locator('.promise-signed').waitFor()
  await page.locator('.promise-sheet header button').click()

  await page.locator('.branch-entry').click()
  const dialog = page.locator('.branch-dialog[open]')
  await dialog.locator('[name=motif]').selectOption(phone(page) ? 'lamp' : 'plum')
  await dialog.locator('[name=wish]').selectOption(lang === 'zh' ? 'dream' : 'peace')
  const branch = await (await submit(page, '.branch-send', 'blessings')).json()
  const shared = branch.notes[0]
  assert.deepEqual(Object.keys(shared).sort(), ['en', 'zh'])
  if (previous.note) assert.deepEqual(branch.notes[1], previous.note)
  previous.note = shared
  await dialog.locator('.branch-notes li').first().waitFor()
  await capture(page, 'branch')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })

  const list = await (await page.request.get('/api/photos/list')).json()
  assert.equal(list.photos.length, 0)
  if (previous.photo) {
    assert.equal((await page.request.get('/api/photos/' + previous.photo + '/image')).status(), 404)
  }
  const shutter = page.getByRole('button', { name: copy[lang].albumUI.camera, exact: true })
  const [upload] = await Promise.all([
    page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/api/photos/capture/')), shutter.click(),
  ])
  assert.equal(upload.status(), 200)
  const photo = (await upload.json()).photo
  assert.ok(photo.has_image)
  previous.photo = photo.id
  return photo
}

async function download(page, selector, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()])
  assert.equal(file.suggestedFilename(), filename)
  const chunks = []
  for await (const chunk of await file.createReadStream()) chunks.push(chunk)
  await file.delete()
  return Buffer.concat(chunks)
}

async function album(page, photo) {
  const src = '/api/photos/' + photo.id + '/image'
  await page.locator('.album-image img').first().evaluate(img => img.decode())
  assert.equal(await page.locator('.album-image img').first().getAttribute('src'), src)
  const response = await page.request.get(src)
  assert.equal(response.headers()['content-type'], 'image/webp')
  const raw = await response.body()
  assert.equal(raw.subarray(8, 12).toString(), 'WEBP')
  const html = (await download(page, '.album-tools button', 'petals-album.html')).toString()
  assert.ok(html.includes('data:image/webp;base64,' + raw.toString('base64')))
  assert.ok(!html.includes('/api/'))
  const offline = await page.context().newPage()
  monitor(offline)
  await offline.route('**/*', route => {
    issues.push('External request in offline album')
    return route.abort()
  })
  await offline.setContent(html)
  await offline.locator('figure img').first().evaluate(img => img.decode())
  const caption = await offline.locator('figcaption').first().innerText()
  for (const lang of ['zh', 'en']) assert.ok(caption.includes(copy[lang].albumUI.moods[photo.line_id]))
  await offline.close()
}

async function games(page) {
  await page.locator('.arcade-card.arcade-memory button').first().click()
  await page.locator('.memory-card').first().waitFor()
  assert.equal(await page.locator('.memory-card').count(), 12)
  for (let i = 0; i < 2; i++) {
    const [r] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/api/games/flip')), page.locator('.memory-card').nth(i).click(),
    ])
    const board = (await r.json()).memory
    assert.equal(board.turn, i + 1)
    assert.equal(board.cards.filter(Boolean).length, i + 1)
  }
  await capture(page, 'memory')
}

async function poetry(page) {
  await page.locator('[data-topic=verse]').click()
  const dialog = page.locator('.poetry-dialog[open]')
  await dialog.locator('.poetry-choices button').nth(0).click()
  await dialog.locator('.poetry-progress strong').filter({ hasText: '2 / 2' }).waitFor()
  await dialog.locator('.poetry-choices button').nth(2).click()
  await dialog.locator('.poem-leaf [lang=en]').waitFor()
  await dialog.locator('.poem-leaf [lang=zh-CN]').waitFor()
  await capture(page, 'poem')
  await dialog.locator('header button').click()
}

async function card(page) {
  await page.locator('.bond-toggle').click()
  await page.locator('[data-section=card]').click()
  await page.locator('#card-photo option').nth(1).waitFor({ state: 'attached' })
  await page.locator('#card-photo').selectOption({ index: 1 })
  await page.locator('#card-verse').selectOption({ index: 1 })
  await page.locator('[data-frame=ginkgo]').click()
  const result = await download(page, '[data-export=keepsake]', 'petals-keepsake.png')
  assert.equal(result.subarray(1, 4).toString(), 'PNG')
  assert.ok(result.length > 10000)
  assert.deepEqual([result.readUInt32BE(16), result.readUInt32BE(20)], [1080, 1440])
  const caption = await page.locator('.keepsake-card canvas').getAttribute('aria-label')
  assert.match(caption, /[a-zA-Z]/)
  assert.match(caption, /[\u4e00-\u9fff]/)
  await page.locator('.keepsake-card canvas').scrollIntoViewIfNeeded()
  await capture(page, 'card')
}

async function feedback(page) {
  await menu(page)
  await page.locator('.beta-feedback-trigger').click()
  await page.locator('#beta-feedback-category').selectOption('idea')
  await page.locator('#beta-feedback-message').fill('画朵梅花 · Draw a blossom')
  const response = await submit(page, '.beta-feedback-submit', 'feedback')
  const payload = response.request().postDataJSON()
  assert.equal(payload.version, version)
  assert.equal(payload.page, '/diary')
  const first = await response.json()
  const repeat = await page.request.post('/api/feedback', { data: payload })
  assert.equal(repeat.status(), 200)
  assert.deepEqual(await repeat.json(), first)
  await page.locator('.beta-feedback-receipt').filter({ hasText: '#' + first.id }).waitFor()
  await page.locator('.beta-feedback-close').click()
}

async function check(browser, viewport, lang, code) {
  const options = {
    viewport, baseURL: origin, isMobile: viewport.width === 390, hasTouch: viewport.width === 390,
    reducedMotion: viewport.width === 390 ? 'reduce' : 'no-preference',
  }
  let context = await browser.newContext(options)
  let page = await context.newPage()
  page.setDefaultTimeout(12000)
  await page.addInitScript(() => {
    window.AudioContext = class extends window.AudioContext {
      constructor() { super(); window.openedAudio = (window.openedAudio || 0) + 1 }
    }
  })
  monitor(page)
  await login(page, lang, code)
  const photo = await room(page, lang)
  // Restore only the session and settings. No local photo cache survives.
  const state = await context.storageState()
  assert.ok(!state.origins.some(site => site.localStorage.some(e => e.name.startsWith('hutao.photo.'))))
  await context.close()
  context = await browser.newContext({ ...options, storageState: state })
  page = await context.newPage()
  page.setDefaultTimeout(12000)
  monitor(page)
  for (const route of Object.keys(pages)) {
    await page.goto(route)
    await layout(page, lang, route)
    if (route === '/chat') await poetry(page)
    if (route === '/games') await games(page)
    if (route === '/collection') {
      await page.locator('.scrap-tabs button').nth(1).click()
      const receipt = await submit(page, '.collection-claim', 'collection/claim')
      assert.equal((await receipt.json()).granted, 10)
      await page.locator('.collection-claimed').waitFor()
      await capture(page, 'stamps')
      const retry = await page.request.post('/api/collection/claim', { data: receipt.request().postDataJSON() })
      assert.equal((await retry.json()).granted, 0)
    }
    if (route === '/album') await album(page, photo)
    if (route === '/diary') {
      await submit(page, '[data-title=first_feed]', 'titles')
      await page.locator('[data-title=first_feed][aria-pressed=true]').waitFor()
      await capture(page, 'titles')
      await card(page)
      await feedback(page)
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.deepEqual(issues, [])
  }
  await page.goto('/')
  await page.locator('.player-title[data-equipped=first_feed]').waitFor()
  await layout(page, lang, '/')
  await context.close()
  console.log(viewport.width + '×' + viewport.height, lang, Object.keys(pages).length, 'routes passed')
}

const browser = await chromium.launch({ headless: true, executablePath })
try {
  let index = 0
  for (const viewport of [{ width: 1366, height: 830 }, { width: 390, height: 844 }]) {
    for (const lang of ['en', 'zh']) await check(browser, viewport, lang, codes[index++])
  }
  assert.deepEqual(issues, [])
} finally {
  if (issues.length) console.error(issues)
  await browser.close()
}
