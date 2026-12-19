import assert from 'node:assert/strict'
import test from 'node:test'
import { closeGameSession, errorMessage, openGameSession, post, request, RequestError, sendChat } from '../src/api.ts'
import { disconnected } from '../src/connectivity.ts'
import { translations } from '../src/copy.ts'
import { requestId } from '../src/requestId.ts'

function client(t, scope = 'plum') {
  const state = { offline: 0, unauthorized: 0 }
  globalThis.window = new EventTarget()
  window.addEventListener(disconnected, () => state.offline++)
  state.current = openGameSession(scope, () => state.unauthorized++)
  t.after(() => { closeGameSession(); delete globalThis.window })
  return state
}

test('a lost acknowledgement reuses the same save, receipt or board revision once', async t => {
  const state = client(t)
  const seen = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    seen.push({ url, body: init.body, scope: init.headers.get('X-Hutao-Player'), lang: init.headers.get('Accept-Language') })
    if (seen.length % 2) throw new TypeError('socket lost')
    return Response.json({ coins: 23 })
  })
  for (const path of ['/shop/buy', '/shop/use', '/ghost/feed', '/games/merge']) {
    const payload = path === '/games/merge'
      ? { round_id: requestId(), direction: 'left', revision: 0 }
      : { code: 'plum_cake', request_id: requestId() }
    assert.deepEqual(await post(path, payload, 'zh'), { coins: 23 })
    assert.deepEqual(seen.at(-1), { url: '/api' + path, scope: 'plum', lang: 'zh', body: JSON.stringify(payload) })
    assert.deepEqual(seen.at(-1), seen.at(-2))
  }
  assert.equal(seen.length, 8)
  assert.equal(state.offline, 0)
})

test('an unreceipted write, malformed body, GET or non-network error cannot trigger another attempt', async t => {
  const state = client(t)
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline') })
  const fail = async (fn, count) => {
    await assert.rejects(fn, { key: 'connection' })
    assert.equal(mock.mock.callCount(), count)
  }
  await fail(post('/shop/buy'), 1)
  await fail(post('/shop/use', {}), 2)
  await fail(post('/ghost/feed', { request_id: ' ' }), 3)
  await fail(post('/games/merge', { round_id: 'a', revision: -1 }), 4)
  await fail(post('/games/merge', { revision: 0 }), 5)
  await fail(request('/shop/buy', { method: 'POST', body: '{' }), 6)
  await fail(post('/games/play', { request_id: requestId() }), 7)
  await fail(request('/shop/buy'), 8)
  await fail(post('/shop/use', { request_id: requestId() }), 10)
  mock.mock.mockImplementation(async () => { throw new Error('not a connection reset') })
  await fail(post('/shop/buy', { request_id: requestId() }), 11)
  await fail(post('/auth/login'), 12)
  assert.equal(state.offline, 10)
})

test('a closed session aborts outstanding work even if the fetch or its body completes late', async t => {
  const state = client(t)
  const mock = t.mock.method(globalThis, 'fetch', async () => {
    openGameSession('new', assert.fail)
    return Response.json({ coins: 100 })
  })
  await assert.rejects(post('/shop/buy', { request_id: requestId() }), { name: 'AbortError' })
  assert.equal(state.current(), false)
  mock.mock.mockImplementation(async () => ({ ok: true, async json() { closeGameSession(); return {} } }))
  await assert.rejects(request('/game'), { name: 'AbortError' })
  await assert.rejects(request('/game'), { name: 'AbortError' })
  openGameSession(null, assert.fail)
  mock.mock.mockImplementation(async () => { closeGameSession(); throw new TypeError('closed') })
  await assert.rejects(post('/ghost/feed', { request_id: requestId() }), /closed/)
  assert.equal(mock.mock.callCount(), 3)
  assert.equal(state.offline, 0)
})

test('localization, expired sessions, server limits and transient proxy failures remain distinct', async t => {
  const state = client(t)
  const replies = [
    Response.json({ detail: '请重新登录' }, { status: 401 }),
    Response.json({ detail: [{ msg: 'Choose a move' }] }, { status: 422 }),
    Response.json({ detail: { message: 'Later' } }, { status: 429 }),
    new Response('bad data', { status: 400 }),
    new Response('gateway', { status: 502 }),
  ]
  const mock = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  for (const [status, detail] of [[401, '请重新登录'], [422, 'Choose a move'], [429, 'Later'], [400], [502]]) {
    const lang = status === 401 ? 'zh' : 'en'
    await assert.rejects(post('/shop/buy', { request_id: requestId() }, lang), error => {
      assert.ok(error instanceof RequestError)
      assert.equal(error.status, status === 502 ? undefined : status)
      assert.equal(errorMessage(error, lang), detail ?? translations[lang].errors[error.key])
      assert.equal(errorMessage(error, lang === 'zh' ? 'en' : 'zh'), translations[lang === 'zh' ? 'en' : 'zh'].errors[error.key])
      return true
    })
  }
  assert.equal(errorMessage(new Error('private info'), 'zh'), translations.zh.errors.unexpected)
  assert.equal(state.unauthorized, 1)
  assert.equal(state.offline, 1)
  assert.equal(mock.mock.callCount(), 5)
})

test('an aborted chat stays silent and does not send again', async t => {
  const state = client(t)
  const controller = new AbortController()
  const mock = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/chat/send')
    assert.deepEqual(JSON.parse(init.body), { message: '晚安' })
    controller.abort()
    return Response.json({ text: '晚安' })
  })
  for (let i = 0; i < 2; i++) await assert.rejects(sendChat('晚安', controller.signal, 'zh'), { name: 'AbortError' })
  assert.equal(mock.mock.callCount(), 1)
  assert.equal(state.offline, 0)
})

test('auth deliberately omits stale save headers except when logging out', async t => {
  client(t, null)
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.headers.get('X-Hutao-Player'), url.endsWith('logout') ? 'previous' : null)
    return new Response('image')
  })
  const options = { headers: { 'X-Hutao-Player': 'previous' }, responseType: 'blob' }
  for (const path of ['/auth/check', '/auth/logout', '/photos/1']) {
    assert.equal(await (await request(path, options)).text(), 'image')
  }
})

test('LAN browsers without randomUUID can still issue distinct version 4 receipts', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto')
  const getRandomValues = crypto.getRandomValues.bind(crypto)
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { getRandomValues } })
  t.after(() => Object.defineProperty(globalThis, 'crypto', original))
  const ids = new Set(Array.from({ length: 32 }, () => requestId()))
  assert.equal(ids.size, 32)
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})

test('without AbortSignal.any, a cancelled caller still suppresses retries and late body delivery', async t => {
  const state = client(t)
  const saved = Object.getOwnPropertyDescriptor(AbortSignal, 'any')
  Object.defineProperty(AbortSignal, 'any', { configurable: true, value: undefined })
  t.after(() => Object.defineProperty(AbortSignal, 'any', saved))
  const a = new AbortController()
  const b = new AbortController()
  const mock = t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.includes('/auth/')) {
      assert.equal(init.signal, b.signal)
      return { ok: true, async json() { return { ok: true } } }
    }
    a.abort()
    throw new TypeError('lost late')
  })
  await assert.rejects(request('/shop/use', {
    method: 'POST', signal: a.signal, body: JSON.stringify({ request_id: requestId() }),
  }), /lost late/)
  assert.deepEqual(await request('/auth/me', { signal: b.signal }), { ok: true })
  mock.mock.mockImplementation(async () => ({ ok: true, async json() { b.abort(); return {} } }))
  await assert.rejects(request('/game', { signal: b.signal }), { name: 'AbortError' })
  assert.equal(mock.mock.callCount(), 3)
  assert.equal(state.offline, 0)
})
