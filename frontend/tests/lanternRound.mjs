import assert from 'node:assert/strict'

// Play by watching the rendered lamps. The server supplies the music, clock
// and final grades. Leave the rest of the notes untouched to check misses.
export async function lanternRound(page, capture) {
  const mobile = page.viewportSize().width < 500
  const level = mobile ? 'flurry' : 'calm'
  const audio = page.locator('.lantern-intro .sound-toggle')
  const silent = await audio.getAttribute('aria-checked') === 'false'
  if (silent && !mobile) await audio.click()
  const results = []
  function listen(response) {
    if (response.url().endsWith('/api/games/play')) results.push(response)
  }
  page.on('response', listen)
  try {
    const [start] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/api/games/start')),
      page.locator('.lantern-modes [data-level=' + level + ']').click(),
    ])
    const { chart } = await start.json()
    assert.equal(chart.notes.length, mobile ? 48 : 32)
    assert.equal(chart.difficulty, level)
    await page.locator('.lantern-keys').evaluate(el => el.scrollIntoView({ block: 'center' }))
    if (mobile) {
      assert.ok(await page.locator('.lantern-keys b').evaluateAll(labels =>
        labels.length === 4 && labels.every(key => getComputedStyle(key).transitionDuration === '0s')))
    }
    await capture(page, 'song')
    for (let i = 0; i < 7; i++) {
      const light = await page.waitForFunction(() => {
        const lamp = document.querySelector('.lantern-keys button.lit')
        if (!lamp) return
        const rect = lamp.getBoundingClientRect()
        return { key: lamp.querySelector('b').innerText, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
      })
      const { key, x, y } = await light.jsonValue()
      await light.dispose()
      if (i % 2) await page.waitForTimeout(chart.perfect_ms)
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.keyboard.press(key.toLowerCase())
      await page.waitForTimeout(240)
    }
    await capture(page, 'on-beat')
    const summary = page.locator('.lantern-result')
    await summary.waitFor({ timeout: 40000 })
    assert.equal(results.length, 1)
    const result = await results[0].json()
    const { perfect, good, miss } = result.grades
    assert.ok(perfect + good > 0 && miss > 0)
    assert.equal(perfect + good + miss, chart.notes.length)
    assert.equal(result.score, perfect * 100 + good * 60)
    assert.equal(result.coins_earned, perfect + good)
    assert.equal(result.exp_earned, Math.floor(perfect / 4))
    for (const grade of ['perfect', 'good', 'miss']) {
      const displayed = await summary.locator('[data-grade=' + grade + '] b').innerText()
      assert.equal(Number(displayed), result.grades[grade])
    }
    await capture(page, 'song-result')
    console.log('Lantern Rhythm', level, { perfect, good, miss })
    await page.locator('.arcade-result .arcade-back').click()
    if (silent && !mobile) await page.locator('.site-header .sound-toggle').click()
  } finally {
    page.off('response', listen)
  }
}
