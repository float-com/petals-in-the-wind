import { textContrast } from './contrast.mjs'
import { localDocs } from './localDocs.mjs'
import { roomInvites } from './roomInvites.mjs'
import { lanternRound } from './lanternRound.mjs'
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
const archive = process.env.E2E_SCENARIOS === 'archive'
const players = process.env.E2E_SCENARIOS && !archive ? JSON.parse(process.env.E2E_PLAYERS) : null
if (!archive) assert.equal(new Set(codes).size, players?.length ?? 4)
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
  // Let the entrance finish without disabling animations under test.
  await page.waitForTimeout(250)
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

// Collect before the renderer destroys a document. A single stop at context
// close can lose the executed ranges of earlier lazy-loaded routes.
async function openPage(page, url) {
  if (coverage && page.url() !== 'about:blank') {
    await coverage.collect(page)
    await coverage.start(page)
  }
  return url === undefined ? page.reload() : page.goto(url)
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
      errors: visible('.inline-error,.connection-banner:not([data-state=restored]),[role="alert"]').map(el => el.innerText),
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
  await openPage(page, origin)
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
  assert.equal((await page.request.post('/api/shop/buy', { data: { ...data, request_id: crypto.randomUUID() } })).status(), 200)
  const placed = await page.request.post('/api/room/layout', { data: { ...data, placed: true } })
  assert.equal(placed.status(), 200)
  for (const code of ['plum_bonsai', 'wooden_table', 'bookshelf']) {
    const response = await page.request.post('/api/room/layout', { data: { code, placed: true } })
    assert.equal(response.status(), 200)
  }
  assert.equal((await page.request.post('/api/character/signin')).status(), 200)
  await openPage(page)
  await page.locator('.tea-replay').waitFor()
  const fortune = await (await submit(page, '.furniture-red_lantern', 'calendar/fortune')).json()
  assert.ok(Number.isInteger(fortune.atmosphere.keepsakes.fortune))
  await page.locator('.season-slip').waitFor()
  await capture(page, 'fortune')
  await page.locator('.season-dialog header button').click()
  for (const mode of ['forecast', 'seasons']) {
    await page.locator('.almanac-labels button').nth(mode === 'forecast' ? 0 : 1).click()
    await page.locator(mode === 'forecast' ? '.season-slip' : '.season-days').waitFor()
    if (phone(page) && mode === 'forecast') {
      const scene = await page.locator('.room-scene').boundingBox()
      const slip = await page.locator('.season-dialog').boundingBox()
      assert.ok(slip.y > scene.y + scene.height)
    }
    await capture(page, mode)
    await page.keyboard.press('Escape')
  }
}

async function room(page, lang) {
  await sound(page)
  await tea(page)
  await decorate(page)
  await careLayout(page)
  await submit(page, '.action-grid button', 'character/feed')
  const award = page.locator('.award-dialog[open]')
  await award.locator('button:focus').waitFor()
  assert.ok(await award.evaluate(el => el.matches(':modal')))
  assert.equal(await page.locator('.award-bloom').isVisible(), !phone(page))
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
  await capture(page, 'promise')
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
  await page.locator('.album-image').first().click()
  await page.locator('.album-view[open] img').waitFor()
  await capture(page, 'album-large')
  await page.keyboard.press('Escape')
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

async function fireflyBook(page) {
  await page.locator('[data-chapter="10"]').click()
  await page.locator('.story-auto[aria-pressed=true]').click()
  await page.locator('.reader-painting canvas').waitFor()
  await page.locator('.reader-paper h1').click()
  await page.keyboard.press('ArrowRight')
  await page.locator('.reader-nav span').filter({ hasText: '2 /' }).waitFor()
  await capture(page, 'fireflies')
  const note = await submit(page, '.story-hotspot', 'story/books/fireflies')
  assert.deepEqual((await note.json()).secrets, [10])
  await page.locator('.story-note[open] a').waitFor()
  await capture(page, 'firefly-note')
  await page.keyboard.press('Escape')
  await page.locator('.story-skip').click()
  const reply = await submit(page, '.story-branch[data-choice=b]', 'story/books/fireflies')
  assert.deepEqual((await reply.json()).unlocked, [10, 11])
  await page.locator('.story-back').click()
  await page.locator('[data-chapter="11"]:enabled').waitFor()
  await capture(page, 'after-fireflies')
  await page.locator('[data-chapter="14"]').click()
  await page.locator('[data-act="14"] .reader-painting canvas').waitFor()
  await capture(page, 'quay')
  const tag = await submit(page, '.story-hotspot', 'story/books/lanterns')
  assert.deepEqual((await tag.json()).secrets, [14])
  await page.locator('.story-note[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.story-skip').click()
  const leaveBlank = await submit(page, '.story-branch[data-choice=a]', 'story/books/lanterns')
  assert.deepEqual((await leaveBlank.json()).unlocked, [14, 15])
  await page.locator('.story-back').click()
  await page.locator('[data-chapter="15"]:enabled').waitFor()
  await page.locator('[data-chapter="11"]:enabled').waitFor()
}

async function mergePuzzle(page) {
  const start = async () => (await (await submit(page, '.arcade-card.arcade-merge button', 'games/start')).json())
  const round = await start()
  const area = page.locator('.merge-frame')
  await area.waitFor()
  const index = round.merge.cells.findIndex(Boolean)
  const left = index % 4 > 0
  const move = left ? 'Left' : 'Right'
  const played = page.waitForResponse(r => r.url().endsWith('/api/games/merge'))
  if (phone(page)) {
    const touch = await page.context().newCDPSession(page)
    const {x,y,width,height} = await area.boundingBox()
    for (const [type, step] of [['touchStart', 0], ['touchMove', 1], ['touchEnd', 1]]) {
      await touch.send('Input.dispatchTouchEvent', { type,
        touchPoints: type === 'touchEnd' ? [] : [{x: x + width / 2 + step * (left ? -70 : 70), y: y + height / 2}] })
    }
    await touch.detach()
  } else {
    await area.focus()
    await page.keyboard.press('Arrow' + move)
  }
  const board = await (await played).json()
  assert.equal(board.revision, round.merge.revision + 1)
  await page.locator('.merge-leave').click()
  const again = await start()
  assert.equal(again.round_id, round.round_id)
  assert.deepEqual(again.merge, board)
  await page.locator('.merge-collect').click()
  const result = await (await submit(page, '.merge-confirm', 'games/play')).json()
  assert.equal(result.coins_earned, board.coins)
  assert.equal(result.exp_earned, board.exp)
  await page.locator('.merge-summary').waitFor()
  await capture(page, 'merge-result')
  await page.locator('.arcade-result .arcade-back').click()
}

async function weeklyCard(page) {
  const [res] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith('/api/diary/weekly')),
    page.locator('.journal-tabs a[href$=weekly]').click(),
  ])
  const week = await res.json()
  assert.equal(week.days.length, 7)
  assert.ok(week.highlight?.id)
  assert.ok(week.games > 0)
  await page.locator('.week-days time').last().waitFor()
  assert.equal(await page.locator('.week-days time').count(), 7)
  const filename = 'petals-week-' + week.days[6].date + '.png'
  const first = await download(page, '.week-export button', filename)
  assert.equal(first.subarray(1, 4).toString(), 'PNG')
  assert.deepEqual([first.readUInt32BE(16), first.readUInt32BE(20)], [1080, 1440])
  await capture(page, 'digest')
  await page.locator('.week-picture input').uncheck()
  const second = await download(page, '.week-export button', filename)
  assert.ok(!first.equals(second))
}

async function offlineNotice(page) {
  const context = page.context()
  const names = await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
    }
    const paths = []
    for (const name of await caches.keys()) {
      for (const request of await (await caches.open(name)).keys()) paths.push(new URL(request.url).pathname)
    }
    return paths.sort()
  })
  assert.deepEqual(names, ['/offline.css', '/offline.html', '/plum-app.svg'])
  // Let the last scene finish loading before disconnecting every tab. Wake
  // the worker with a real cached asset so Chromium applies offline mode to
  // the same running worker even after a long, instrumented play session.
  await page.waitForLoadState('networkidle')
  const tab = await context.newPage()
  if (phone(page)) await tab.emulateMedia({ colorScheme: 'dark' })
  try {
    const icon = await tab.goto('/plum-app.svg')
    assert.equal(icon.fromServiceWorker(), true)
    await context.setOffline(true)
    await tab.waitForFunction(() => !navigator.onLine)
    await page.locator('.rain-next:disabled').waitFor()
    await page.locator('.rain-preview footer [role=status]').filter({ hasText: /网络暂时断开|Offline/ }).waitFor()
    const response = await tab.goto('/diary')
    assert.equal(response.fromServiceWorker(), true)
    assert.match(await response.text(), /Cottage offline/, 'Expected the cached offline document')
    assert.match(await tab.locator('h1').innerText(), /小屋暂时离线/)
    assert.match(await tab.locator('h1').innerText(), /Cottage offline/)
    assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await tab.locator('img').evaluate(img => img.decode())
    const read = await tab.evaluate(() => fetch('/api/character').then(() => 'unexpected').catch(() => 'offline'))
    assert.equal(read, 'offline')
    await capture(tab, 'offline')
    await context.setOffline(false)
    await page.locator('.rain-next:enabled').waitFor()
    assert.deepEqual(issues, [])
    await tab.locator('a').click()
    await tab.locator('.room-date').waitFor()
  } finally {
    await context.setOffline(false)
    await tab.close()
  }
}

async function launchCommand(page) {
  if (phone(page)) {
    await menu(page)
    await page.locator('.quick-open:visible').click()
  } else await page.keyboard.press('Control+k')
  await page.locator('.quick-dialog[open]').waitFor()
}

async function quickPaths(page, lang) {
  await launchCommand(page)
  const search = page.locator('.quick-field input')
  await search.fill('Escape')
  await search.press('Escape')
  await page.locator('.quick-dialog').waitFor({ state: 'hidden' })
  await launchCommand(page)
  await search.fill(lang === 'zh' ? 'music' : '音游')
  assert.equal(await page.locator('#quick-options button').count(), 1)
  assert.equal(await search.getAttribute('aria-activedescendant'), 'option-rhythm')
  await search.press('Enter')
  await page.locator('.lantern-modes').waitFor()
  await page.locator('.lantern-intro .arcade-back').click()
  await launchCommand(page)
  await page.locator('[data-command=feed]').click()
  await page.locator('#snacks:focus').waitFor()
  await page.locator('#snacks .tray-close').click()
  await launchCommand(page)
  await page.locator('[data-command=camera]').click()
  await page.locator('.camera-shutter[data-aim]:focus').waitFor()
  const hint = await page.locator('.camera-shutter[data-aim] span').boundingBox()
  const scenery = await page.locator('.scene-wardrobe').boundingBox()
  const stage = await page.locator('.room-scene').boundingBox()
  const camera = await page.locator('.camera-shutter').boundingBox()
  const decorate = await page.locator('.scene-decorate').boundingBox()
  const label = await page.locator('.scene-label').boundingBox()
  assert.ok([label, scenery, decorate, camera].every(box => stage.y + stage.height <= box.y),
    'All room controls must leave the wall and floor clear')
  assert.ok(label.x + label.width <= scenery.x && scenery.x + scenery.width <= decorate.x &&
    decorate.x + decorate.width <= camera.x, 'The room controls should not overlap')
  assert.ok([scenery, decorate, camera].every(box => box.width >= 44 && box.height >= 44))
  assert.ok(hint.y + hint.height < scenery.y, 'Camera hint must leave the scene switch clear')
  await page.keyboard.press('Escape')
  await page.locator('.camera-shutter[data-aim]').waitFor({ state: 'hidden' })
}

async function careLayout(page) {
  const stats = page.locator('.status-panel [role=progressbar]')
  assert.equal(await stats.count(), 5)
  for (const bar of await stats.all()) {
    assert.equal(await bar.getAttribute('aria-valuetext'), (await bar.getAttribute('aria-valuenow')) + ' / 100')
  }
  const cost = page.locator('.action-grid .action-cost')
  if (await cost.count()) {
    const price = await cost.boundingBox()
    const icon = await page.locator('.action-grid .action-icon').first().boundingBox()
    assert.ok(price.y >= icon.y + icon.height || price.x >= icon.x + icon.width, 'Keep the feed price off the icon')
  }
}

async function handResult(page) {
  await page.locator('.arcade-card.arcade-rps button').click()
  await submit(page, '.arcade-move', 'games/play')
  await page.locator('.arcade-result').waitFor()
  const before = page.viewportSize()
  if (phone(page)) await page.setViewportSize({ ...before, width: 320 })
  const result = page.locator('.arcade-result')
  await result.scrollIntoViewIfNeeded()
  assert.ok(await result.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return document.documentElement.scrollWidth === innerWidth &&
      [...el.querySelectorAll('.arcade-hutao, .arcade-result-moves > div, button')].every(child => {
        const box = child.getBoundingClientRect()
        return box.left >= rect.left && box.right <= rect.right
      })
  }), 'Keep result moves, portrait and both actions inside the card')
  await page.setViewportSize(before)
  await capture(page, 'hand-result')
  await result.locator('.arcade-back').click()
}

async function games(page) {
  await handResult(page)
  await mergePuzzle(page)
  await page.locator('.arcade-card.arcade-rhythm button').click()
  await page.locator('.lantern-modes [data-level=calm]').waitFor()
  assert.equal(await page.locator('.lantern-modes button').count(), 2)
  await capture(page, 'lantern')
  await lanternRound(page, capture)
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
  await dialog.locator('.poetry-choices button').nth(0).waitFor()
  await capture(page, 'verse')
  await dialog.locator('.poetry-choices button').nth(0).click()
  await dialog.locator('.poetry-progress strong').filter({ hasText: '2 / 2' }).waitFor()
  await dialog.locator('.poetry-choices button').nth(2).click()
  await dialog.locator('.poem-leaf [lang=en]').waitFor()
  await dialog.locator('.poem-leaf [lang=zh-CN]').waitFor()
  await capture(page, 'poem')
  await dialog.locator('header button').click()
  await page.locator('[data-topic=riddle]').click()
  await dialog.locator('.poetry-choices').waitFor()
  await capture(page, 'riddle')
  await page.keyboard.press('Escape')
  await page.locator('.poetry-topics button').last().click()
  await dialog.locator('.poetry-pages').waitFor()
  await capture(page, 'poetry')
  await page.keyboard.press('Escape')
}

async function chatViewport(page) {
  const original = page.viewportSize()
  const mobile = phone(page)
  const swap = page.locator('.chat-swap')
  await swap.waitFor()
  const measure = async () => {
    const layout = await page.locator('.chat-panel').evaluate(async panel => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(resolve))
      const controls = panel.querySelectorAll('textarea, .send-button, .chat-prompts button')
      const fits = [...controls].every(el => {
        const rect = el.getBoundingClientRect()
        return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 &&
          rect.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
      })
      return { fits, count: controls.length, topics: panel.querySelector('.suggestion-row').innerText }
    })
    assert.equal(layout.count, 6)
    assert.ok(layout.fits, JSON.stringify({ ...page.viewportSize(), topics: layout.topics }))
    return layout.topics
  }
  await measure()
  try {
    await page.setViewportSize(mobile ? { width: 320, height: 568 } : { width: 1280, height: 720 })
    const topics = new Set()
    for (let i = 0; i < 7; i++) {
      topics.add(await measure())
      if (i === 6) await capture(page, 'chat-topics')
      if (mobile) await swap.tap()
      else await swap.click()
    }
    assert.equal(topics.size, 7)
  } finally {
    await page.setViewportSize(original)
  }
}

async function companionOptions(page) {
  await page.locator('.engine-badge:enabled').click()
  const engine = page.locator('.engine-picker[open]')
  await engine.waitFor()
  assert.ok(await engine.locator('[data-select=deepseek]').isDisabled())
  assert.equal(await engine.locator('[data-select=local]').getAttribute('aria-pressed'), 'true')
  await capture(page, 'local-chat')
  await engine.locator('[data-select=local]').click()

  const trigger = page.locator('.voice-trigger')
  assert.equal(await trigger.getAttribute('data-mode'), 'off')
  const [availability] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith('/api/voice')), trigger.click(),
  ])
  assert.equal((await availability.json()).available, false)
  const voice = page.locator('.voice-device[open]')
  assert.ok(await voice.locator('[data-choice=server]').isDisabled())
  await voice.locator('[data-choice=chime]').click()
  await voice.locator('[data-choice=chime][aria-pressed=true]').waitFor()
  await voice.locator('.sound-toggle[aria-checked=true]').waitFor()
  await capture(page, 'chimes')
  await voice.locator('header button').click()
  await page.locator('.voice-trigger[data-mode=chime][data-speaking=idle]').waitFor()
}

async function dressingTable(page) {
  await page.locator('a[href="/wardrobe#looks"]').click()
  const get = () => page.request.get('/api/character').then(r => r.json())
  const before = await get()
  const trinkets = page.locator('[data-trinket]')
  await trinkets.first().waitFor()
  assert.equal(await trinkets.count(), 6)
  await page.locator('[data-trinket=scarf]').click()
  await page.locator('[data-kind=aura]').click()
  assert.equal(await trinkets.count(), 6)
  await page.locator('[data-trinket=petals]').click()
  await page.locator('[data-look=background]').selectOption('snow_lodge')
  await page.locator('[data-try=walk]').click()
  const walking = page.locator('.look-stage .stride')
  await walking.waitFor()
  const samples = await walking.evaluate(node => {
    const frames = [...node.querySelectorAll('.stride-frame')]
    const animations = frames.flatMap(f => f.getAnimations())
    const sample = ms => {
      for (const a of animations) { a.pause(); a.currentTime = ms }
      return frames.map((frame,i) => getComputedStyle(frame).opacity === '1'
        && frame.querySelector('image') && frame.querySelector('[data-accessory=scarf]') ? i : -1).filter(i => i >= 0)
    }
    return Array.from({length: 12}, (_,i) => sample(i * 55))
  })
  // Sample the six boundaries as well as the middle of each step.
  assert.deepEqual(samples, Array.from({length: 12}, (_,i) => [phone(page) ? 0 : Math.floor(i/2)]))
  await page.locator('[data-try=sip]').click()
  await page.locator('.look-stage [data-pose=sip] [data-accessory=scarf]').waitFor()
  await page.locator('.look-stage [data-aura=petals]').waitFor()
  assert.deepEqual((await get()).style, before.style)
  assert.ok(await page.locator('[data-plan=save]').first().isDisabled())
  await submit(page, '[data-look=buy]', 'outfits/adorn')
  await page.locator('[data-kind=accessory]').click()
  await submit(page, '[data-look=buy]', 'outfits/adorn')
  const purchased = await get()
  assert.equal(purchased.coins, before.coins - before.style.prices.scarf - before.style.prices.petals)
  await page.locator('[data-slot="6"] [data-plan=save]').click()
  await page.locator('.preset-edit input').fill('Snow')
  const saved = await submit(page, '.preset-edit [type=submit]', 'outfits/plans').then(r => r.json())
  assert.equal(saved.style.plans[0].name, 'Snow')
  assert.equal(saved.background, before.background)
  assert.equal(saved.style.accessory, null)
  await capture(page, 'snow-look')
  await page.locator('[data-look=reset]').click()
  const dressed = await submit(page, '[data-plan=apply]', 'outfits/plans').then(r => r.json())
  assert.equal(dressed.style.aura, 'petals')
  assert.equal(dressed.style.accessory, 'scarf')
  assert.equal(dressed.background, 'snow_lodge')
  await page.locator('[data-look=remove]').click()
  const cleared = await submit(page, '[data-look=wear]', 'outfits/wear').then(r => r.json())
  assert.equal(cleared.style.aura, 'petals')
  assert.equal(cleared.style.accessory, null)
  assert.equal(cleared.coins, purchased.coins)
}

async function curioAlbum(page) {
  await page.locator('.curio-link[href="/collection#curios"]').click()
  await page.locator('.curio-stage svg.curio-illustration').waitFor()
  assert.equal(await page.locator('.curio-list svg.curio-illustration').count(), 14)
  await page.locator('.curio-stage').click()
  await page.locator('.effect-homa').waitFor({ state: 'attached' })
  await capture(page, 'curios')
  await page.locator('.curio-list [data-piece=bell]').click()
  const current = async () => (await page.request.get('/api/character')).json()
  const before = await current()
  const bought = await submit(page, '[data-cabinet=buy]', 'curios')
  const replay = await page.request.post('/api/curios', { data: bought.request().postDataJSON() })
  assert.equal(replay.status(), 200)
  for (const mode of ['display', 'carry']) {
    await submit(page, '[data-cabinet=' + mode + ']', 'curios')
    await page.locator('[data-cabinet=' + mode + '][aria-pressed=true]').waitFor()
  }
  const updated = await current()
  assert.equal(await page.locator('.curio-stage > .curio-illustration').count(), 1)
  assert.equal(updated.coins, before.coins - before.curios.prices.bell)
  assert.equal(updated.curios.revision, before.curios.revision + 3)
  assert.equal(updated.curios.carry, 'bell')
  assert.equal(updated.curios.display, 'bell')
  await capture(page, 'curio-bell')
}

async function conversation(page, lang) {
  await page.locator('.chat-composer textarea').fill(lang === 'en' ? 'Tell me about Fontaine' : '去过枫丹吗？')
  const reply = await submit(page, '.chat-panel .send-button', 'chat/send')
  const { id, cue, engine, emotion } = await reply.json()
  assert.equal(engine, 'local')
  await page.locator('.chat-header [data-emotion=' + emotion + ']').waitFor()
  assert.equal(cue, 'follow')
  await page.locator('[data-message="' + id + '"]').waitFor()
  await page.locator('.chat-prompts [data-follow]').click()
  const next = await submit(page, '.chat-panel .send-button', 'chat/send')
  assert.equal((await next.json()).cue, 'follow')
  await page.locator('.chat-prompts [data-follow]').waitFor()
  await capture(page, 'follow-up')
}

async function journal(page, lang) {
  const controls = page.locator('.diary-search')
  const search = controls.locator('input')
  const dates = controls.locator('select').first()
  const types = controls.locator('select').last()
  await page.locator('.diary-entry li').first().waitFor()
  await dates.selectOption({ index: 1 })
  await types.selectOption('photo')
  const moment = page.locator('.diary-entry li strong').first()
  const expected = await moment.innerText()
  await search.fill(expected.toUpperCase())
  assert.equal(await moment.innerText(), expected)
  await search.blur()
  await capture(page, 'filtered')
  await search.fill('missing <*.*>')
  await page.locator('.diary-entries .empty-state button').waitFor()
  await capture(page, 'empty')
  await controls.locator('button').click()
  assert.equal(await types.inputValue(), '')
  assert.equal(await dates.inputValue(), '')
  assert.equal(await search.inputValue(), '')
  assert.ok(await search.evaluate(input => document.activeElement === input))
  for (const code of ['first_feed', 'streak_3']) {
    const trigger = page.locator('[data-badge=' + code + ']')
    await trigger.focus()
    await page.keyboard.press('Enter')
    const detail = page.locator('.medal-story[open]')
    await detail.locator('button:focus').waitFor()
    assert.equal(await detail.locator('time').count(), code === 'first_feed' ? 1 : 0)
    const story = await detail.locator('p').innerText()
    assert.match(story, lang === 'zh' ? /[一-龥]/ : /[A-Za-z]/)
    if (code === 'first_feed') assert.match(story, lang === 'zh' ? /袖口/ : /sleeve/)
    await capture(page, code === 'first_feed' ? 'badge' : 'locked')
    await page.keyboard.press('Escape')
    await detail.waitFor({ state: 'hidden' })
    assert.ok(await trigger.evaluate(el => document.activeElement === el))
  }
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
  await page.locator('.keepsake-card').evaluate(card => card.scrollIntoView({ block: 'center' }))
  if (phone(page)) assert.ok(await page.locator('.keepsake-card').evaluate(card => card.offsetHeight <= innerHeight),
    'Card preview and export should fit in one viewport')
  await capture(page, 'card')
}

async function checkLighting(page) {
  await openPage(page, '/')
  await page.locator('.tea-replay').waitFor()
  await page.locator('.lighting-trigger:visible').first().click()
  await page.locator('.light-dialog [data-mode=candle]').click()
  await page.locator('html[data-light=candle]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.mini-link:visible').click()
  await page.locator('.nook-controls').waitFor()
  const nook = await page.locator('.page-shell--nook .room-scene').boundingBox()
  const controls = await page.locator('.nook-controls').boundingBox()
  assert.ok(nook && nook.width >= 250 && nook.height >= 130 && Math.abs(nook.width - controls.width) < 1,
    'The compact room should fill its column above the controls')
  assert.ok(nook.y + nook.height <= controls.y, 'Nook controls must stay outside the scene')
  await page.locator('.page-shell--nook .room-character').waitFor({ state: 'visible' })
  await capture(page, 'mini')
  await page.locator('.nook-expand').click()
  await page.locator('.tea-replay').waitFor()
  assert.equal((await page.evaluate(textContrast)).failures.length, 0, 'candlelight text')
}

async function receiptRetry(page) {
  const current = async () => (await (await page.request.get('/api/shop')).json())
    .items.find(item => item.code === 'seed').owned
  const count = await current()
  // Lose the first successful acknowledgment in this page only.
  await page.evaluate(() => {
    const original = window.fetch.bind(window)
    window.spendReceipts = []
    window.fetch = async (...args) => {
      const response = await original(...args)
      if (args[0] === '/api/shop/buy' && response.ok) {
        window.spendReceipts.push(JSON.parse(args[1].body).request_id)
        if (window.spendReceipts.length === 1) throw new TypeError('Acknowledgment lost')
        window.fetch = original
      }
      return response
    }
  })
  const item = page.locator('.shop-card:has(.preview-seed)')
  const updated = page.waitForResponse(r => r.request().method() === 'GET' && r.url().endsWith('/api/shop'))
  await item.locator('button').first().click()
  await updated
  const ids = await page.evaluate(() => window.spendReceipts)
  assert.equal(ids.length, 2)
  assert.equal(ids[0], ids[1])
  assert.match(ids[0], /^[a-f0-9-]{36}$/)
  await item.locator('.shop-owned[data-updated=true]').waitFor()
  assert.equal(await current(), count + 1)
}

async function feedback(page) {
  await menu(page)
  await page.locator('.beta-feedback-trigger').click()
  await page.locator('#beta-feedback-category').selectOption('idea')
  await page.locator('#beta-feedback-message').fill('画朵梅花 · Draw a blossom')
  await capture(page, 'feedback')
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

async function florist(page) {
  const root = page.locator('.florist')
  const center = () => root.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await center()
  await capture(page, 'florist')
  await page.locator('[data-pair=red_snow]').click()
  await submit(page, '.flower-buttons .primary-button', 'garden/bouquet')
  await page.locator('[data-display=tea_table]').waitFor()
  await submit(page, '.flower-buttons .primary-button', 'garden/bouquet')
  await page.locator('.flower-journal [data-unlocked=true]').waitFor()
  await page.locator('.toast button').click()
  await page.locator('.flower-journal [data-unlocked=true]').click()
  await page.locator('.flower-journal blockquote').waitFor()
  await center()
  await capture(page, 'gift')
  await page.locator('[data-pair=snow_ink]').click()
  await submit(page, '.flower-buttons .primary-button', 'garden/bouquet')
  await submit(page, '[data-display=wooden_table]', 'garden/bouquet')
  await page.locator('[data-display=wooden_table][aria-pressed=true]').waitFor()
  assert.ok(await page.locator('.flower-buttons .primary-button').isDisabled())
  await center()
  await capture(page, 'bouquet')
}

async function framePhotos(page, first) {
  await submit(page, '.wall-actions [data-side=left]', 'room/wall')
  await page.locator('.wall-actions [data-side=left][data-mounted]').waitFor()
  const { player } = await (await page.request.get('/api/auth/status')).json()
  const card = (await (await page.request.post('/api/photos/save', { data: { token: crypto.randomUUID() } })).json()).photo
  const original = await (await page.request.get('/api/photos/' + first.id + '/image')).body()
  const key = 'hutao.save.' + player + '.photo.' + card.token
  await page.evaluate(([name, data]) => localStorage.setItem(name, data),
    [key, 'data:image/webp;base64,' + original.toString('base64')])
  // Hold the upload open so the local-only card renders once before it is migrated.
  let release
  const pending = new Promise(resolve => { release = resolve })
  const path = '/api/photos/' + card.id + '/image'
  await page.route('**' + path, async route => {
    if (route.request().method() === 'PUT') await pending
    await route.continue()
  })
  const migrated = page.waitForResponse(r => r.request().method() === 'PUT' && r.url().endsWith(path))
  await openPage(page)
  await page.locator('.album-image img[src^="data:image/webp"]').waitFor()
  release()
  assert.equal((await migrated).status(), 200)
  await page.locator('.album-image img[src="' + path + '"]').waitFor()
  assert.equal(await page.evaluate(name => localStorage.getItem(name), key), null)
  await submit(page, '.album-print:has(img[src="' + path + '"]) .wall-actions [data-side=right]', 'room/wall')
  await submit(page, '.wall-rails [data-rail=beam]', 'room/wall')
  await page.locator('.wall-rails [data-rail=beam][aria-pressed=true]').waitFor()
  await capture(page, 'hung')
  await submit(page, '.wall-rails [data-rail=sides]', 'room/wall')
}

async function wallRoom(page) {
  await page.locator('.wall-photo[data-side=right] image').waitFor({ state: 'attached' })
  await page.locator('.table-bouquet[data-table=wooden_table]').waitFor()
  const stage = page.locator('.room-scene.cottage')
  await stage.evaluate(el => el.scrollIntoView({ block: 'center' }))
  const overlaps = await page.evaluate(() => {
    const bounds = node => node.getBoundingClientRect()
    const intersect = (a,b) => Math.min(a.right,b.right) > Math.max(a.left,b.left) &&
      Math.min(a.bottom,b.bottom) > Math.max(a.top,b.top)
    const pieces = [...document.querySelectorAll('.furniture-piece, .scene-label, .scene-decorate, .curio-shelf')]
    return [...document.querySelectorAll('.wall-photo')].flatMap(node =>
      pieces.filter(other => intersect(bounds(node), bounds(other))).map(el => el.className))
  })
  assert.deepEqual(overlaps, [])
  await capture(page, 'framed')
  await page.locator('.wall-photo[data-side=left]').click()
  await page.locator('.wall-view[open] img').evaluate(img => img.decode())
  for (const control of await page.locator('.wall-view[open] :is(a,button)').all()) {
    const image = await page.locator('.wall-view[open] img').boundingBox()
    assert.ok((await control.boundingBox()).y >= image.y + image.height)
  }
  await capture(page, 'wall-view')
  await page.keyboard.press('Escape')
  const [upload] = await Promise.all([
    page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/api/photos/capture/')),
    page.locator('.camera-shutter').click(),
  ])
  assert.equal(upload.status(), 200)
  const latest = (await upload.json()).photo
  // Compare both photographed frame interiors to their source. This catches
  // omitted, tainted or misregistered SVG images even on a scaled phone stage.
  const metrics = await stage.evaluate(async (scene, id) => {
    const load = async src => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    }
    const shot = await load('/api/photos/' + id + '/image')
    const box = scene.getBoundingClientRect()
    const scale = shot.naturalWidth / box.width
    const metrics = []
    const canvas = document.createElement('canvas')
    canvas.width = 30; canvas.height = 16
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    for (const el of scene.querySelectorAll('.wall-photo image')) {
      const source = await load(el.href.baseVal)
      const rect = el.getBoundingClientRect()
      ctx.drawImage(source, 0, 0, 30, 16)
      const expected = ctx.getImageData(0, 0, 30, 16).data
      ctx.drawImage(shot, (rect.x-box.x)*scale, (rect.y-box.y)*scale, rect.width*scale, rect.height*scale, 0, 0, 30, 16)
      const observed = ctx.getImageData(0, 0, 30, 16).data
      metrics.push(observed.reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0) / (30*16*3))
    }
    return { width: shot.naturalWidth, metrics }
  }, latest.id)
  assert.ok(metrics.width >= 1100, JSON.stringify(metrics))
  assert.equal(metrics.metrics.length, 2)
  assert.ok(metrics.metrics.every(error => error < 35), JSON.stringify(metrics))
  console.log('Photo width and mean frame errors', metrics)
  await page.locator('.scene-decorate').click()
  await page.locator('.decorate-album').waitFor()
  const right = await page.locator('.wall-photo[data-side=right]').boundingBox()
  const toggle = await page.locator('.scene-decorate').boundingBox()
  const decorated = await stage.boundingBox()
  assert.ok(right.y + right.height < toggle.y && decorated.y + decorated.height <= toggle.y,
    'The expanded decoration button must stay below both wall photos and the floor')
  await capture(page, 'decorating')
  await page.locator('.scene-decorate').click()
  await page.locator('.wall-photo[data-side=right]').click()
  await submit(page, '.wall-view[open] .wall-remove', 'room/wall')
  await page.locator('.wall-photo[data-side=right]').waitFor({ state: 'detached' })
  await openPage(page, '/album')
  await page.locator('.album-image img').first().evaluate(img => img.decode())
  await page.locator('.album-image').first().click()
  await page.locator('.album-view[open] img').evaluate(img => img.decode())
  await capture(page, 'wall-print')
  await page.keyboard.press('Escape')
  await submit(page, '.wall-actions [data-side=right]', 'room/wall')
  await submit(page, '.wall-rails [data-rail=beam]', 'room/wall')
}

async function check(browser, viewport, lang, code) {
  const options = {
    viewport, baseURL: origin, isMobile: viewport.width === 390, hasTouch: viewport.width === 390,
    reducedMotion: viewport.width === 390 ? 'reduce' : 'no-preference',
  }
  let context = await browser.newContext(options)
  let page = await context.newPage()
  await coverage?.start(page)
  page.setDefaultTimeout(12000)
  await page.addInitScript(() => {
    window.AudioContext = class extends window.AudioContext {
      constructor() { super(); window.openedAudio = (window.openedAudio || 0) + 1 }
    }
  })
  monitor(page)
  await login(page, lang, code)
  const photo = await room(page, lang)
  if (!phone(page) && lang === 'en') await localDocs(context, monitor)
  // Restore only the session and settings. No local photo cache survives.
  const state = await context.storageState()
  assert.ok(!state.origins.some(site => site.localStorage.some(e => e.name.startsWith('hutao.photo.'))))
  await coverage?.collect(page)
  await context.close()
  await roomInvites(browser, { ...options, storageState: state }, lang, { origin, monitor, coverage, capture })
  context = await browser.newContext({ ...options, storageState: state })
  page = await context.newPage()
  await coverage?.start(page)
  page.setDefaultTimeout(12000)
  monitor(page)
  await checkLighting(page)
  await quickPaths(page, lang)
  for (const route of Object.keys(pages)) {
    await openPage(page, route)
    await layout(page, lang, route)
    if (route === '/') {
      await page.locator('.room-scene .scene-art').first().evaluate(img => img.decode())
      const perf = await page.evaluate(() => ({
        firstPaint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
        roomReady: Math.round(performance.now()),
        scripts: performance.getEntriesByType('resource').filter(x => x.name.endsWith('.js')).reduce((s, x) => s + x.decodedBodySize, 0),
      }))
      console.log(viewport.width, lang, 'ms / bytes', perf)
    }
    // Keep a view of every landing page before opening dialogs or playing.
    await capture(page, route === '/' ? 'room' : route.slice(1))
    if (route === '/outing') {
      const cards = page.locator('.trip-strip button')
      assert.equal(await cards.count(), 8)
      const before = await page.request.get('/api/outing/today').then(r => r.json())
      for (const place of ['inn', 'terraces', 'cliffs', 'pool']) {
        await page.locator('[data-place=' + place + ']').click()
        const preview = page.locator('.trip-preview[open]')
        await preview.locator('canvas').waitFor()
        assert.ok(await preview.locator('.trip-scene').isVisible())
        assert.ok(await preview.locator('canvas').evaluate(el => {
          const data = el.getContext('2d').getImageData(0, 0, el.width, el.height)
          return data.data.some((n, i) => i % 4 === 3 && n > 0)
        }))
        await preview.locator('button').click()
        await preview.waitFor({ state: 'hidden' })
      }
      const after = await page.request.get('/api/outing/today').then(r => r.json())
      assert.deepEqual(after.cards, before.cards)
    }
    if (route === '/shop') await receiptRetry(page)
    if (route === '/chat') {
      await chatViewport(page)
      await companionOptions(page)
      await poetry(page)
      await conversation(page, lang)
    }
    if (route === '/games') await games(page)
    if (route === '/story') await fireflyBook(page)
    if (route === '/collection') {
      await page.locator('.scrap-tabs button').nth(1).click()
      const receipt = await submit(page, '.collection-claim', 'collection/claim')
      assert.equal((await receipt.json()).granted, 10)
      await page.locator('.collection-claimed').waitFor()
      await capture(page, 'stamps')
      const retry = await page.request.post('/api/collection/claim', { data: receipt.request().postDataJSON() })
      assert.equal((await retry.json()).granted, 0)
      await curioAlbum(page)
    }
    if (route === '/garden') await florist(page)
    if (route === '/album') {
      await album(page, photo)
      await framePhotos(page, photo)
    }
    if (route === '/wardrobe') {
      await page.locator('button.outfit-art').first().click()
      await page.locator('.pose-preview[open] .preview-stage').waitFor()
      await capture(page, 'pose')
      await page.keyboard.press('Escape')
      await dressingTable(page)
    }
    if (route === '/diary') {
      assert.equal(await page.locator('a[href="/diary#save"]').count(), 0)
      await journal(page, lang)
      await submit(page, '[data-title=first_feed]', 'titles')
      await page.locator('[data-title=first_feed][aria-pressed=true]').waitFor()
      await capture(page, 'titles')
      await card(page)
      await weeklyCard(page)
      await feedback(page)
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.deepEqual(issues, [])
  }
  await openPage(page, '/')
  await page.locator('.player-title[data-equipped=first_feed]').waitFor()
  await layout(page, lang, '/')
  await page.locator('.curio-shelf[data-piece=bell]').click()
  await capture(page, 'equipped')
  await wallRoom(page)
  // Deterministic lighting preview, without changing the save or the server clock.
  let sky = ['cyber', 'late', 'sun']
  await page.route('**/api/room/bootstrap*', async route => {
    const response = await route.fetch()
    const json = await response.json()
    json.character.background = sky[0]
    json.character.atmosphere.period = sky[1]
    json.character.atmosphere.weather = sky[2]
    await route.fulfill({ response, json })
  })
  for (sky of [['cyber','late','sun'], ['greenhouse','morning','snow'], ['hall','afternoon','cloud'],
    ['greenhouse','evening','petals'], ['hall','late','rain']]) {
    await openPage(page, '/')
    await page.locator('.stage-' + sky[0] + ' .weather-layer[data-period=' + sky[1] + '][data-weather=' + sky[2] + ']').waitFor()
    await page.locator('.room-scene .scene-art').first().evaluate(img => img.decode())
    await page.locator('.wall-photo[data-rail=beam]').first().waitFor()
    await page.locator('.room-scene').evaluate(el => el.scrollIntoView({ block: 'center' }))
    await capture(page, sky[0] === 'cyber' ? 'late' : sky[0] + '-' + sky[1])
    assert.deepEqual(issues, [])
  }
  await openPage(page, '/#rainy-night')
  await page.locator('.rain-preview').waitFor()
  if (await page.locator('html').getAttribute('lang') !== (lang === 'zh' ? 'zh-CN' : 'en')) {
    await page.locator('.rain-language').click()
  }
  await capture(page, 'rain')
  await offlineNotice(page)
  await coverage?.collect(page)
  await context.close()
  console.log(viewport.width + '×' + viewport.height, lang, Object.keys(pages).length, 'routes passed')
}

const coverage = process.env.E2E_COVERAGE_DIR
  ? new (await import('./browserCoverage.mjs')).BrowserCoverage(process.env.E2E_COVERAGE_DIR)
  : null
const browser = await chromium.launch({ headless: true, executablePath })
try {
  if (archive) {
    const { localArchive } = await import('./localArchive.mjs')
    await localArchive(browser, { origin, capture, monitor, issues })
  } else if (players) {
    const { journeys } = await import('./players.mjs')
    await journeys(browser, players, codes, { origin, capture, coverage, openPage, layout, monitor, issues })
    coverage?.report()
  } else {
    let index = 0
    for (const viewport of [{ width: 1366, height: 830 }, { width: 390, height: 844 }]) {
      for (const lang of ['en', 'zh']) await check(browser, viewport, lang, codes[index++])
    }
    coverage?.report(['Room.tsx', 'Games.tsx', 'Album.tsx', 'RoomInvite.tsx', 'LanternGame.tsx'])
  }
  assert.deepEqual(issues, [])
} finally {
  if (issues.length) console.error(issues)
  await browser.close()
}
