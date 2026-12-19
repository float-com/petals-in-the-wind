import assert from 'node:assert/strict'

// A separate context advances only the room clock. Server time, the production
// bundle, random choices, and the other game timers in the suite stay intact.
export async function roomInvites(browser, options, lang, { origin, capture, monitor, coverage }) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const mobile = !!options.hasTouch
  const press = locator => mobile ? locator.tap() : locator.click()
  // Both the bubble and its dialog scale up on entry. Measure the painted
  // target after that animation, including when screenshots are disabled.
  const entered = locator => locator.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished))
  })
  const seen = new Set()
  const writes = []
  let now = Date.now()
  monitor(page)
  try {
    await coverage?.start(page)
    await page.clock.setFixedTime(now)
    await page.goto(origin, { waitUntil: 'networkidle' })
    await page.locator('.tea-replay').waitFor()
    const stats = async () => {
      const { coins, exp, level, intimacy } = await page.request.get('/api/character').then(r => r.json())
      return { coins, exp, level, intimacy }
    }
    const before = await stats()
    page.on('request', request => {
      const path = new URL(request.url()).pathname
      if (request.method() !== 'GET' && path !== '/api/life/visit') writes.push(path)
    })
    const bubble = page.locator('.room-invite')
    const card = page.locator('.room-invite-card[open]')
    for (let i = 0; i < 3; i++) {
      // Walks run on real timers. Advancing Date.now() mid-walk can exhaust
      // the 12-second invitation before the character reaches the player.
      for (let step = 0; step < 100; step++) {
        await page.locator('.walk-destination').waitFor({ state: 'detached' })
        if (await bubble.isVisible()) break
        now += step === 0 ? 270000 : 3000
        await page.clock.setFixedTime(now)
        // Let the next 150 ms room tick paint the next pose or tale.
        await page.waitForTimeout(185)
      }
      await bubble.waitFor()
      const kind = await bubble.getAttribute('data-invite')
      assert.ok(!seen.has(kind))
      seen.add(kind)
      await entered(bubble)
      await bubble.scrollIntoViewIfNeeded()
      const bounds = await bubble.boundingBox()
      assert.ok(bounds.height >= 44 && bounds.width >= 44, JSON.stringify(bounds))
      await capture(page, 'invite-' + kind)
      await press(bubble)
      await card.waitFor()
      await entered(card)
      const title = await card.locator('h2').innerText()
      assert.match(title, lang === 'zh' ? /[\u4e00-\u9fff]/ : /[a-z]/i)
      assert.equal(await card.locator('.invite-options button').count(), 3)
      if (mobile) {
        await page.setViewportSize({ width: 320, height: 640 })
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
        assert.ok(await card.locator('button').evaluateAll(buttons => buttons.every(button =>
          button.offsetWidth >= 44 && button.offsetHeight >= 44 && button.scrollWidth <= button.clientWidth)))
        await capture(page, 'choices-' + kind)
        await page.setViewportSize(options.viewport)
      }
      await capture(page, 'choices-' + kind)
      await press(card.locator('.invite-options button').nth(i))
      await card.locator('.invite-outcome button:focus').waitFor()
      assert.ok((await card.locator('.invite-outcome button').boundingBox()).height >= 44)
      assert.ok((await card.locator('[role=status]').innerText()).trim())
      await capture(page, 'reply-' + kind)
      await press(card.locator('.invite-outcome button'))
      await card.waitFor({ state: 'hidden' })
      await bubble.waitFor({ state: 'hidden' })
      await page.waitForTimeout(185)
      assert.equal(new URL(page.url()).pathname, '/')
    }
    assert.deepEqual([...seen].sort(), ['flowers', 'hands', 'verse'])
    assert.deepEqual(writes, [])
    assert.deepEqual(await stats(), before)
    await coverage?.collect(page)
    console.log('Three room invitations passed', options.viewport.width, lang)
  } finally {
    await context.close()
  }
}
