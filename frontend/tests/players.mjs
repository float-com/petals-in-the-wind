// Run through backend/tests/browser_check.py with E2E_SCENARIOS set.
// All writes originate in the UI. This suite never sends an invite to a third party.
import assert from 'node:assert/strict'
import { textContrast } from './contrast.mjs'

export async function journeys(browser, players, codes, tools) {
  const { origin, capture, coverage, openPage, monitor, layout, issues } = tools
  for (const [index, [profile, width, lang]] of players.entries()) {
    const phone = width < 500
    const viewport = { width, height: phone ? 844 : 830 }
    const context = await browser.newContext({
      viewport, baseURL: origin, isMobile: phone, hasTouch: phone, reducedMotion: phone ? 'reduce' : 'no-preference',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(profile === 'mobile' ? 30000 : 15000)
    const cdp = phone ? await context.newCDPSession(page) : null
    if (phone) await page.addInitScript(() => {
      window.inputCounts = { taps: 0, keys: 0, mouse: 0 }
      addEventListener('keydown', () => window.inputCounts.keys++, true)
      addEventListener('pointerdown', e => {
        if (e.pointerType === 'touch') window.inputCounts.taps++
        if (e.pointerType === 'mouse') window.inputCounts.mouse++
      }, true)
    })
    if (profile === 'mobile') {
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 370, downloadThroughput: 220000, uploadThroughput: 65000, connectionType: 'cellular3g',
      })
    }
    monitor(page)
    await coverage?.start(page)
    const element = selector => typeof selector === 'string' ? page.locator(selector).first() : selector
    async function press(selector) {
      const el = element(selector)
      if (phone) await el.tap()
      else await el.click()
    }
    async function enter(selector, value) {
      if (!phone) return element(selector).fill(value)
      await press(selector)
      await cdp.send('Input.insertText', { text: value })
      assert.equal(await element(selector).inputValue(), value)
    }
    const response = (path, method = 'POST') => page.waitForResponse(result =>
      result.request().method() === method && result.url().startsWith(origin + '/api/' + path))
    async function write(selector, path, method) {
      const [result] = await Promise.all([response(path, method), press(selector)])
      assert.equal(result.status(), 200, path)
      return result.json()
    }
    async function get(path) {
      const res = await page.request.get('/api/' + path)
      assert.equal(res.status(), 200, path)
      return res.json()
    }
    async function menu(show = true) {
      if (!phone) return
      const button = element('.mobile-menu-toggle')
      if ((await button.getAttribute('aria-expanded') === 'true') !== show) await press(button)
    }
    async function go(path) {
      if (path === '/') await press('.site-header .brand')
      else {
        await menu()
        await press('nav a[href="' + path + '"]:visible')
      }
      await layout(page, lang, path)
    }
    async function followQuest(selector) {
      const link = element(selector)
      const destination = new URL(await link.getAttribute('href'), origin)
      assert.equal(destination.origin, origin)
      await press(link)
      if (destination.hash) await element(destination.hash + ':focus').waitFor()
      if (destination.hash === '#checkin') await shot('checkin')
      if (destination.hash === '#backgrounds') {
        const previews = page.locator('#backgrounds .background-card img')
        assert.equal(await previews.count(), 6)
        await previews.evaluateAll(images => Promise.all(images.map(img => img.decode())))
        await shot('backgrounds')
      }
      await menu(false)
      await layout(page, lang, destination.pathname)
    }
    async function shot(name, selector) {
      if (selector) await element(selector).evaluate(node => node.scrollIntoView({ block: 'center' }))
      await capture(page, profile + '-' + name)
      for (const w of phone ? [320, 360, 390, 460] : [768, 960, 1024, 1366]) {
        await page.setViewportSize({ ...viewport, width: w })
        const overflow = await page.evaluate(async () => {
          await document.fonts.ready
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const items = [document.documentElement, ...document.querySelectorAll('dialog[open]')]
          return items.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => [el.className, el.clientWidth, el.scrollWidth])
        })
        assert.deepEqual(overflow, [], profile + '/' + name + ' ' + w + ' ' + JSON.stringify(overflow))
      }
      await page.setViewportSize(viewport)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    }
    async function balance(coins) {
      await page.waitForFunction(value => [...document.querySelectorAll('.coin-pill span')].some(el =>
        el.getClientRects().length && Number(el.textContent.replace(/[^0-9]/g, '')) === value), coins)
      assert.equal((await get('character')).coins, coins)
    }
    async function login(first) {
      await element('.access-form input').waitFor()
      const language = lang === 'zh' ? 'zh-CN' : 'en'
      if (first) {
        const toggle = '.access-screen .language-switch'
        if (await element('html').getAttribute('lang') === language) await press(toggle)
        await press(toggle)
      }
      await enter('.access-form input', codes[index])
      const [boot, session] = await Promise.all([response('room/bootstrap', 'GET'), write('.access-form button', 'auth/login')])
      assert.ok(session.authenticated && session.required && session.player)
      await layout(page, lang, '/')
      const seed = await boot.json()
      assert.equal(seed.life.first_tea_pending, first && profile !== 'collector')
      return seed
    }
    async function logout() {
      await menu()
      await write('.access-logout', 'auth/logout')
      await element('.access-form input').waitFor()
      assert.equal(await page.locator('.room-scene,.medal-card,.chat-scroll').count(), 0)
      assert.equal(await element('.access-form input').inputValue(), '')
    }

    console.log(profile, lang, width, 'starting')
    try {
      await openPage(page, '/')
      const first = await login(true)
      const scene = { page, lang, phone, cdp, followQuest, element, write, get, press, enter, go, menu, shot, response, balance, first }
      const verify = await ({ arrival, collector, mobile })[profile](scene)
      const previous = await get('character')
      await balance(previous.coins)
      await logout()
      const next = await login(false)
      for (const key of ['coins', 'level', 'exp', 'outfit', 'signed_in_today', 'background']) {
        assert.equal(next.character[key], previous[key], 'return ' + key)
      }
      await verify(next)
      await shot('return', '.status-panel')
      const contrast = await page.evaluate(textContrast)
      assert.deepEqual(contrast.failures, [])
      await logout()
      if (phone) {
        const input = await page.evaluate(() => window.inputCounts)
        assert.equal(input.mouse + input.keys, 0)
        assert.ok(input.taps > 10)
        console.log('Touch-only', input.taps)
      }
      await coverage?.collect(page)
      assert.deepEqual(issues, [])
      console.log(profile, lang, width, 'persisted after sign-out and return')
    } catch (error) {
      if (!await page.locator('.access-screen').count()) await capture(page, profile + '-failure')
      console.error('At', new URL(page.url()).pathname, 'dialogs', await page.locator('dialog[open]').evaluateAll(ds => ds.map(d => d.className)))
      throw error
    } finally {
      await cdp?.detach()
      await context.close()
    }
  }
}

async function arrival({ page, first, lang, followQuest, element, write, get, press, enter, go, menu, shot, response, balance }) {
  assert.equal(first.character.coins, 80)
  assert.equal(first.character.level, 1)
  await shot('hello', '.first-tea-actions')
  await press('.first-tea-actions .primary-button')
  await element('.tea-panel').waitFor()
  const finished = response('life/first-tea/finish')
  let choices = 0
  for (let step = 0; step < 32; step++) {
    const next = element('.tea-next, .tea-answer')
    if (!await next.count()) break
    if (await next.getAttribute('data-answer')) choices++
    await press(next)
  }
  assert.equal(choices, 3)
  assert.equal((await (await finished).json()).first_tea_pending, false)
  await element('.tea-replay').waitFor()
  await menu()
  const signed = await write('.signin-button', 'character/signin')
  assert.equal(signed.coins, 180)
  await menu(false)
  await balance(signed.coins)
  await go('/shop')
  await shot('prices', '.shop-card:has(.preview-plum_cake)')
  await press('.shop-section a[href="/#snacks"]')
  await element('#snacks:focus').waitFor()
  await element('#snacks a[href="/shop"]').waitFor()
  await shot('tray', '#snacks')
  await balance(signed.coins)
  const fed = await write('.room-tray-items button', 'character/feed')
  assert.equal(fed.coins, 190)
  await element('.award-dialog[open]').waitFor()
  await shot('reward')
  await press('.award-dialog .primary-button')
  await write('.event-choices button', 'events/choose')
  await element('.event-choices button').waitFor({ state: 'hidden' })
  const { photo } = await write('.camera-shutter', 'photos/capture/', 'PUT')
  assert.ok(photo.has_image)
  await go('/album')
  const image = element('.album-image img')
  await image.evaluate(img => img.decode())
  assert.equal(await image.getAttribute('src'), '/api/photos/' + photo.id + '/image')
  await shot('photo', image)
  await go('/chat')
  assert.equal(await page.locator('.toast').count(), 0)
  const line = lang === 'zh' ? '我想听枫丹的故事' : 'Tell me about Fontaine'
  await enter('.chat-composer textarea', line)
  const turn = await write('.chat-composer .send-button', 'chat/send')
  await element('[data-message="' + turn.id + '"]').waitFor()
  await shot('talk', '.chat-composer')
  await go('/games')
  await press('.arcade-card.arcade-rps button')
  await write('.arcade-move', 'games/play')
  await element('.arcade-result').waitFor()
  await press('.arcade-result .arcade-back')
  await go('/quests')
  assert.equal(await page.locator('.quest-row').count(), 3)
  await shot('quests', '.quest-row')
  if (await page.locator('.quest-row button.primary-button').count()) {
    await write('.quest-row button.primary-button', 'quests/claim')
    await element('.quest-row-claimed').waitFor()
  }
  if (await page.locator('.quest-next').count()) await followQuest('.quest-next')
  await go('/diary')
  await element('[data-title=first_feed]:enabled').waitFor()
  await write('[data-title=first_feed]', 'titles')
  await element('[data-title=first_feed][aria-pressed=true]').waitFor()
  await go('/')
  await element('[data-equipped=first_feed]').waitFor()
  return async seed => {
    assert.equal(seed.character.signed_in_today, true)
    assert.ok(seed.event.choice)
    assert.equal((await get('photos/list')).photos[0].id, photo.id)
    assert.ok((await get('chat/history')).some(item => item.content === line))
    await element('[data-equipped=first_feed]').waitFor()
  }
}

async function collector({ page, first, followQuest, element, write, get, press, go, shot, balance }) {
  assert.equal(first.character.atmosphere.collected, 35)
  const writes = []
  const record = req => { if (req.method() !== 'GET') writes.push(new URL(req.url()).pathname) }
  page.on('request', record)
  for (const code of ['stamp_today', 'background_once', 'one_ghost_round']) {
    await go('/quests')
    await followQuest('[data-quest="' + code + '"] .quest-next')
  }
  page.off('request', record)
  // Entering/leaving the room records presence. No sign-in, unlock, round
  // start or other player action is implied by following the shortcut.
  assert.deepEqual(writes.filter(path => path !== '/api/life/visit'), [])
  await balance(first.character.coins)
  await go('/diary')
  // The two puzzle medals are still locked. The complete cabinet already has its seal.
  assert.equal(await page.locator('.medal-card.earned').count(), 28 - 2)
  assert.ok(await element('[data-badge=seven_curios]').isVisible())
  assert.ok(await element('[data-badge=fourteen_curios]').isVisible())
  assert.ok(await element('[data-badge=armory_master]').isVisible())
  await go('/collection')
  await element('.collection-count progress[value="35"]').waitFor()
  await press(page.locator('.stamp-selection button').last())
  await element('.stamp-actions a[href="/wardrobe"]').waitFor()
  await shot('almost', '.stamp-book')
  await press('.stamp-actions a')
  const bunny = '.outfit-card.outfit-bunny '
  await press(bunny + '.outfit-art')
  await element('.pose-preview[open] .preview-stage').waitFor()
  await press('.preview-close')
  const price = (await get('outfits')).outfits.find(item => item.id === 'bunny').price
  const unlocked = await write(bunny + '.primary-button', 'outfits/unlock')
  let coins = first.character.coins - price
  assert.equal(unlocked.coins, coins)
  await write(bunny + '.secondary-button', 'outfits/equip')
  await element(bunny + '.equipped-chip').waitFor()
  await balance(coins)
  await shot('closet', bunny + '.equipped-chip')
  await go('/collection')
  await element('.collection-count progress[value="36"]').waitFor()
  const tabs = page.locator('.scrap-tabs button')
  let gifts = 0
  for (const [i, count] of [12, 7, 5, 12].entries()) {
    await press(tabs.nth(i))
    assert.equal(await page.locator('.scrap-card:enabled').count(), count)
    const tile = page.locator('.scrap-card').last()
    await press(tile)
    await tile.locator('small').waitFor()
    for (const [tier, reward] of [10, 20, 40].entries()) {
      const stamp = page.locator('.stamp-selection button').nth(tier)
      await press(stamp)
      const claim = await write('.collection-claim', 'collection/claim')
      assert.equal(claim.granted, reward)
      coins += reward
      gifts += reward
      assert.equal(claim.character.coins, coins)
      await element('.collection-claimed').waitFor()
      assert.equal(await element('.collection-claimed').getAttribute('aria-disabled'), 'true')
      assert.equal(await stamp.getAttribute('aria-pressed'), 'true')
    }
    if (i === 0 || i === 3) await shot('stamps' + i, '.stamp-book')
  }
  assert.equal(gifts, 280)
  await balance(coins)
  await go('/chat')
  const original = page.viewportSize()
  const shorter = { ...original, height: original.height - 100 }
  const history = page.locator('.chat-scroll')
  await history.locator('[data-message]').first().waitFor()
  const logBox = () => history.evaluate(async view => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    return { top: view.scrollTop, gap: view.scrollHeight - view.clientHeight - view.scrollTop }
  })
  await page.setViewportSize(shorter)
  assert.ok((await logBox()).gap <= 1, 'Keep the latest reply visible on resize')
  await page.setViewportSize(original)
  for (let i = 0; i < 4; i++) {
    const [batch] = await Promise.all([
      page.waitForResponse(result => result.url().includes('/api/chat/history?') && result.url().includes('before_id=')),
      press('.chat-turn.earlier'),
    ])
    assert.equal(batch.status(), 200)
    await element('.chat-scroll .message').waitFor()
    if (i === 0) {
      await history.locator('[data-message]').nth(79).waitFor()
      const reading = await logBox()
      assert.ok(reading.gap > 500)
      await page.setViewportSize(shorter)
      assert.ok(Math.abs((await logBox()).top - reading.top) <= 1, 'Keep the older reading position')
      await page.setViewportSize(original)
    }
  }
  await page.locator('.chat-scroll .message p').filter({ hasText: /^梅下旧事 · A memory 1$/ }).first().waitFor()
  assert.ok(await page.locator('.chat-scroll [data-message]').count() <= 120)
  await shot('past', '.chat-scroll')
  await press('.chat-latest')
  await page.locator('.chat-scroll .message').filter({ hasText: 'A memory 200' }).waitFor()
  await go('/games')
  const game = await write('.arcade-card.arcade-merge button', 'games/start')
  assert.deepEqual(game.merge.cells.slice(0, 2), [1024, 1024])
  const last = await write('.merge-arrows [data-dir=left]', 'games/merge')
  assert.equal(last.highest, 2048)
  await shot('merge', '.merge-frame')
  const finished = await write('.merge-collect', 'games/play')
  assert.equal(finished.coins_earned, last.coins)
  await element('.award-dialog[open]').waitFor()
  assert.equal(await page.locator('.award-dialog p').count(), 2)
  await shot('pair')
  await press('.award-dialog .primary-button')
  const medals = await get('achievements')
  assert.equal(medals.filter(a => a.unlocked_at).length, 28)
  coins += last.coins + medals.filter(a => ['wisp_stack', 'golden_wisp'].includes(a.code)).reduce((n, a) => n + a.reward, 0)
  await balance(coins)
  await go('/diary')
  await press('[data-filter=earned]')
  assert.equal(await page.locator('.medal-card.earned').count(), 28)
  await write('[data-title=golden_wisp]', 'titles')
  await element('[data-title=golden_wisp][aria-pressed=true]').waitFor()
  await shot('all', '[data-badge=golden_wisp]')
  await go('/')
  await element('[data-equipped=golden_wisp]').waitFor()
  return async seed => {
    assert.equal(seed.character.outfit, 'bunny')
    assert.equal(seed.character.coins, coins)
    await element('[data-equipped=golden_wisp]').waitFor()
    const book = await get('collection/status')
    assert.equal(book.collected, 36)
    assert.equal(Object.values(book.milestones).flat().filter(stamp => stamp.claimed_on).length, 12)
  }
}

async function mobile({ page, cdp, first, press, write, get, element, go, shot, response, balance }) {
  assert.equal(first.character.coins, 80)
  await write('.first-tea-actions .secondary-button', 'life/first-tea/finish')
  await element('.tea-replay').waitFor()
  await go('/shop')
  const product = async () => (await get('shop')).items.find(item => item.code === 'plum_cake')
  const before = await product()
  assert.equal(before.owned, 0)
  const tile = page.locator('.shop-card:has(.preview-plum_cake)')
  const stock = tile.locator('.shop-owned')
  const amount = async () => Number((await stock.innerText()).match(/\d+/)[0])
  assert.equal(await amount(), 0)
  await shot('shop', tile)
  assert.ok(await tile.locator('.shop-price').evaluate(el => el.clientHeight <= 32))
  // The server really commits both HTTP requests. Only the acknowledgement
  // reaching the game is lost, once or twice, in this one browser tab.
  async function lose(path, count) {
    await page.evaluate(({ path, count }) => {
      const original = window.fetch.bind(window)
      window.receipts = []
      window.fetch = async (...args) => {
        const reply = await original(...args)
        if (args[0] === '/api/' + path && reply.ok) {
          window.receipts.push(JSON.parse(args[1].body))
          if (window.receipts.length === 2) window.fetch = original
          if (window.receipts.length <= count) throw new TypeError('Lost acknowledgement')
        }
        return reply
      }
    }, { path, count })
  }
  async function sameAttempt() {
    await page.waitForFunction(() => window.receipts.length === 2)
    const receipts = await page.evaluate(() => window.receipts)
    assert.deepEqual(receipts[0], receipts[1])
    return receipts[0]
  }
  await lose('shop/buy', 2)
  await press(tile.locator('button.primary-button'))
  const purchase = await sameAttempt()
  assert.equal(purchase.code, 'plum_cake')
  await element('.connection-banner button').waitFor()
  await shot('lost', '.connection-banner')
  assert.ok(await tile.locator('button.primary-button').isDisabled())
  assert.doesNotMatch(await stock.innerText(), /\d/)
  assert.equal(await page.locator('.toast-error').count(), 0)
  assert.equal((await product()).owned, 1)
  await write('.connection-banner button', 'health', 'GET')
  await element('.connection-banner button').waitFor({ state: 'hidden' })
  await balance(first.character.coins - before.price)
  await shot('resumed', tile)
  await page.waitForFunction(() => document.querySelector('.shop-card:has(.preview-plum_cake) .shop-owned')?.textContent.includes('1'),
    undefined, { timeout: 5000 })
  assert.equal(await amount(), 1)
  await press('.shop-section a[href="/#snacks"]')
  const food = element('#snacks button:has(.stock-count)')
  await food.waitFor()
  await element('#snacks:focus').waitFor()
  await shot('snacks', '#snacks')
  assert.match(await food.innerText(), /1/)
  await write(food, 'shop/use')
  await element('.award-dialog[open]').waitFor()
  await press('.award-dialog .primary-button')
  assert.equal((await product()).owned, 0)
  await go('/games')
  const round = await write('.arcade-card.arcade-merge button', 'games/start')
  const board = element('.merge-frame')
  await board.scrollIntoViewIfNeeded()
  const left = round.merge.cells.findIndex(Boolean) % 4 > 0
  const { x, y, width, height } = await board.boundingBox()
  await lose('games/merge', 1)
  // Move at finger speed. A zero-duration swipe triggers Chrome's fling
  // suppression and swallows the next tap even on a plain HTML button.
  for (const dx of [0, 12, 36, 60, 72]) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: dx ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: x + width / 2 + (left ? -dx : dx), y: y + height / 2 }],
    })
    await page.waitForTimeout(dx === 72 ? 80 : 30)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const swipe = await sameAttempt()
  assert.equal(swipe.revision, 0)
  await element('.merge-leave:enabled').waitFor()
  await shot('swipe', '.merge-board')
  await press('.merge-leave')
  await board.waitFor({ state: 'hidden', timeout: 5000 })
  const restored = await write('.arcade-card.arcade-merge button', 'games/start')
  assert.equal(restored.round_id, round.round_id)
  assert.equal(restored.merge.revision, 1)
  await press('.merge-collect')
  const result = await write('.merge-confirm', 'games/play')
  assert.equal(result.coins_earned, restored.merge.coins)
  await element('.merge-summary').waitFor()
  await go('/')
  await element('.tea-replay').waitFor()
  await page.context().setOffline(true)
  await element('.connection-banner button').waitFor()
  await shot('offline', '.connection-banner')
  const restoredLink = response('health', 'GET')
  await page.context().setOffline(false)
  assert.equal((await restoredLink).status(), 200)
  await element('.connection-banner button').waitFor({ state: 'hidden' })
  await element('.connection-banner').waitFor({ state: 'hidden' })
  await balance(result.character.coins)
  return async seed => {
    assert.equal(seed.character.coins, result.character.coins)
    assert.equal((await product()).owned, 0)
    assert.ok((await get('achievements')).find(row => row.code === 'first_feed').unlocked_at)
  }
}
