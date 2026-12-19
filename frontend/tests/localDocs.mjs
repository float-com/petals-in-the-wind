import assert from 'node:assert/strict'

// Test the actual renderers. Their scripts can add requests absent from the
// static HTML. Only use the loopback server started by browser_check.py.
export async function localDocs(context, monitor) {
  const backend = process.env.VITE_API_TARGET
  assert.match(backend, /^http:\/\/127\.0\.0\.1:\d+$/)
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  monitor(page)
  const external = []
  try {
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === backend || !/^https?:$/.test(url.protocol)) return route.continue()
      external.push(url.hostname)
      return route.abort()
    })
    const schema = await page.request.get(backend + '/openapi.json').then(res => res.json())
    const operations = Object.values(schema.paths).reduce((n, ops) => n + Object.keys(ops).length, 0)
    await page.goto(backend + '/docs', { waitUntil: 'networkidle' })
    await page.locator('.swagger-ui .opblock').first().waitFor()
    assert.equal(await page.locator('.swagger-ui .opblock').count(), operations)
    const health = page.locator('.opblock.opblock-get:has([data-path="/api/health"])')
    await health.locator('.opblock-summary-control').click()
    await health.locator('.try-out__btn').click()
    const [result] = await Promise.all([
      page.waitForResponse(backend + '/api/health'), health.locator('.execute').click(),
    ])
    assert.equal((await result.json()).status, 'ok')
    await page.goto(backend + '/redoc', { waitUntil: 'networkidle' })
    await page.locator('.redoc-wrap h1').first().waitFor()
    await page.getByText('API docs by Redocly').waitFor()
    assert.ok((await page.locator('body').innerText()).includes(schema.info.version))
    assert.deepEqual(external, [])
    console.log('Local Swagger UI, ReDoc and interactive database check passed.', operations, 'operations')
  } finally {
    await page.close()
  }
}
