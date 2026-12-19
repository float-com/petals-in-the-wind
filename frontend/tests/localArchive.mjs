// Only invoked by the loopback, disposable archive scenario in browser_check.py.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'

async function download(page, selector, expected) {
  const [item] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()])
  try {
    assert.match(item.suggestedFilename(), expected)
    const buffer = await readFile(await item.path())
    assert.equal(buffer.readUInt16LE(0), 0x4b50)
    return { name: item.suggestedFilename(), buffer, mimeType: 'application/zip' }
  } finally { await item.delete() }
}

async function stageCollection(get, post) {
  const items = ['plum_screen', 'goldfish_bowl', 'music_box', 'incense_burner',
    'plum_cushion', 'ink_stand', 'wind_chime', 'snack_cabinet']
  const starter = (await get('room/layout')).furniture
  for (const { code } of starter) await post('room/layout', { code, placed: false })
  for (const code of items) {
    await post('shop/buy', { code, request_id: randomUUID() })
    await post('room/layout', { code, placed: true, flipped: true })
  }
  const [left, right] = (await get('photos/list')).photos
  await post('room/wall', { left: left.id, right: right.id, rail: 'beam', revision: 0 })
  let player = await get('character')
  const rack = async (action, code) => {
    const result = await post('curios', { code, action, revision: player.curios.revision, request_id: randomUUID() })
    player = result.character
  }
  for (const key of Object.keys(player.curios.prices)) await rack('buy', key)
  await rack('display', 'frost')
  await rack('secondary', 'watch')
  await rack('polish', 'watch')
  for (let slot = 1; slot <= 3; slot++) {
    await post('room/presets', { action: 'save', slot, name: 'Room ' + slot, revision: 0 })
  }
  for (const slot of ['accessory', 'aura']) {
    player = await post('outfits/adorn', { action: 'buy', code: slot === 'aura' ? 'cranes' : 'monocle',
      slot, revision: player.style.revision, request_id: randomUUID() })
  }
  player = await post('outfits/unlock', { outfit: 'sailor' })
  player = await post('outfits/wear', {
    outfit: 'sailor', accessory: 'monocle', aura: 'cranes', background: 'harbor', carry: 'spyglass',
    revision: player.style.revision, rack_revision: player.curios.revision,
  })
  for (let slot = 1; slot <= 6; slot++) {
    await post('outfits/plans', { action: 'save', slot, name: 'Look ' + slot, revision: 0 })
  }
}

export async function localArchive(browser, { origin, capture, monitor, issues }) {
  for (const width of [1366, 390]) for (const language of ['en', 'zh']) {
    const mobile = width === 390
    const locale = language === 'zh' ? 'zh-CN' : 'en'
    const context = await browser.newContext({
      baseURL: origin, viewport: { width, height: mobile ? 844 : 830 }, isMobile: mobile, hasTouch: mobile,
      locale, reducedMotion: mobile ? 'reduce' : 'no-preference',
      storageState: { cookies: [], origins: [{ origin, localStorage: [
        { name: 'hutao.language', value: language }, { name: 'petals.reading', value: 'candle' },
      ] }] },
    })
    try {
      await context.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.protocol.startsWith('http') && url.origin !== origin) {
          issues.push('Unexpected external request')
          return route.abort()
        }
        return route.continue()
      })
      const page = await context.newPage()
      page.setDefaultTimeout(15000)
      monitor(page)
      const get = async path => {
        const res = await page.request.get('/api/' + path)
        assert.equal(res.status(), 200, path)
        return res.json()
      }
      const show = async name => {
        await page.evaluate(() => document.fonts.ready)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
        assert.equal(await page.locator('html').getAttribute('lang'), locale)
        assert.deepEqual(issues, [])
        await capture(page, 'archive-' + name)
      }
      assert.equal((await get('auth/status')).required, false)
      const post = async (path, data) => {
        const response = await page.request.post('/api/' + path, { data })
        assert.equal(response.status(), 200, path)
        return response.json()
      }
      if (!mobile && language === 'en') {
        assert.equal((await get('character')).coins, 3333)
        await stageCollection(get, post)
      }
      const before = await get('character')
      const furniture = await get('room/layout')
      assert.equal(furniture.presets.length, 3)
      assert.equal(furniture.furniture.filter(piece => piece.placed && piece.flipped).length, 8)
      assert.equal(Object.keys(before.curios.owned).length, 14)
      assert.equal(before.curios.care_days, 1)
      assert.equal(before.style.plans.length, 6)
      assert.equal(before.style.accessory, 'monocle')
      assert.equal(before.style.aura, 'cranes')
      assert.equal(before.background, 'harbor')
      const cards = (await get('photos/list')).photos
      assert.equal(cards.length, 2)
      const original = await (await page.request.get('/api/photos/' + cards[0].id + '/image')).body()
      await page.goto('/diary')
      await page.locator('a[href="/diary#save"]').click()
      await page.locator('.save-download:enabled').waitFor()
      await show('start')
      const file = await download(page, '.save-download', /^petals-save-.*\.zip$/)
      await page.locator('.save-result [role=status]').waitFor()
      await show('download')
      // Exercise an actual replacement on every device, including changes to both kinds of plans.
      await post('outfits/wear', {
        outfit: 'default', accessory: null, aura: null, background: 'hall', carry: null,
        revision: before.style.revision, rack_revision: before.curios.revision,
      })
      await post('room/layout', { code: 'wind_chime', placed: false })
      await post('room/presets', { action: 'save', slot: 1, revision: 1, name: 'Changed' })
      await post('outfits/plans', { action: 'save', slot: 6, revision: 1, name: 'Changed' })
      const input = page.locator('.save-restore input[type=file]')
      const pick = async data => {
        await input.setInputFiles(data)
        await page.locator('.save-confirm').waitFor()
        assert.ok(await page.locator('.save-confirm').isDisabled())
      }
      await pick(file)
      await page.locator('.save-cancel').click()
      assert.equal((await get('photos/list')).photos[0].id, cards[0].id)
      await pick({ ...file, name: '月下手账 · ' + 'December-'.repeat(6) + 'Petals.zip' })
      await page.locator('.save-restore summary').click()
      assert.equal(await page.locator('.save-restore code').innerText(),
        createHash('sha256').update(file.buffer).digest('hex'))
      await page.locator('.save-consent input').check()
      await page.locator('.save-restore').scrollIntoViewIfNeeded()
      await show('review')
      await page.evaluate(() => {
        sessionStorage.setItem('hutao.prefer-ai', 'yes')
        sessionStorage.setItem('hutao.chat-voice', 'server')
      })
      const [done] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith('/api/save/restore')),
        page.locator('.save-confirm').click(),
      ])
      assert.equal(done.status(), 200)
      await page.locator('.save-success').waitFor()
      await page.locator('.save-snapshot:enabled').waitFor()
      await page.evaluate(() => scrollTo(0, 0))
      await show('restored')
      assert.deepEqual(await page.evaluate(() => [
        sessionStorage.getItem('hutao.prefer-ai'), sessionStorage.getItem('hutao.chat-voice'),
      ]), [null, null])
      const restored = await get('character')
      for (const field of ['coins', 'outfit', 'background', 'style', 'curios']) {
        assert.deepEqual(restored[field], before[field], field)
      }
      const recovered = await get('room/layout')
      assert.deepEqual(recovered.furniture, furniture.furniture)
      assert.deepEqual(recovered.presets, furniture.presets)
      const imported = (await get('photos/list')).photos
      assert.equal(imported.length, 2)
      assert.notEqual(imported[0].id, cards[0].id)
      assert.equal(recovered.wall.left.id, imported[0].id)
      assert.equal(recovered.wall.right.id, imported[1].id)
      const applied = await post('room/presets', { action: 'apply', slot: 1, revision: 1 })
      assert.equal(applied.layout.wall.left.id, imported[0].id)
      assert.equal(applied.character.curios.secondary, 'watch')
      assert.equal(applied.character.curios.display, 'frost')
      const current = await page.request.get('/api/photos/' + imported[0].id + '/image')
      assert.deepEqual(await current.body(), original)
      const snapshot = await download(page, '.save-snapshot', /^petals-before-restore-.*\.zip$/)
      await input.setInputFiles({ ...file, buffer: Buffer.alloc(0) })
      await page.locator('.save-warning').waitFor()
      await show('empty')
      await pick(snapshot)
      await page.locator('.save-cancel').click()
      if (mobile) {
        await page.setViewportSize({ width: 320, height: 700 })
        await page.evaluate(() => scrollTo(0, 0))
        await show('narrow')
      }
      console.log('Archive, both plan sets, styled travel, two stands, byte-exact photo and snapshot passed', width, language)
    } finally { await context.close() }
  }
}
