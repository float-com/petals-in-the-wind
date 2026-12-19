import { strict as assert } from 'node:assert'
import test from 'node:test'
import { checkService, networkWords, temporaryFailure } from '../src/connectivity.ts'

test('recovery offers bilingual manual retries and ignores business errors', () => {
  assert.deepEqual(Object.keys(networkWords.en), Object.keys(networkWords.zh))
  for (const key of Object.keys(networkWords.en)) {
    assert.match(networkWords.en[key], /[a-z]/i)
    assert.match(networkWords.zh[key], /[\u4e00-\u9fff]/)
  }
  for (const code of [undefined, 502, 503, 504]) assert.equal(temporaryFailure(code), true)
  for (const code of [401, 409, 422, 429]) assert.equal(temporaryFailure(code), false)
})

test('only a live health response restores connection, without replaying a mutation', async t => {
  const readiness = [null, new Response('<html>OK</html>'), Response.json({status:'bad'}), Response.json({status:'ok'}), Response.json({status:'ok'})]
  const fetcher = t.mock.method(globalThis, 'fetch', async () => readiness.shift())
  const controller = new AbortController()
  for (const expected of [false, false, false, true]) assert.equal(await checkService(controller.signal), expected)
  controller.abort()
  assert.equal(await checkService(controller.signal), false)
  for (const call of fetcher.mock.calls) assert.deepEqual(call.arguments, ['/api/health', {cache: 'no-store', signal:controller.signal}])
})
