import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const publicFile = path => readFileSync(new URL('../public/' + path, import.meta.url))

test('standalone manifest and Apple icon reference real square PNGs', () => {
  const manifest = JSON.parse(publicFile('manifest.webmanifest'))
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.scope, '/')
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'))
  for (const icon of [...manifest.icons, { src: '/plum-180.png', sizes: '180x180' }]) {
    const image = publicFile(icon.src.slice(1))
    assert.equal(image.toString('ascii', 1, 4), 'PNG')
    assert.equal(image.readUInt32BE(16) + 'x' + image.readUInt32BE(20), icon.sizes)
  }
})

function worker() {
  const handlers = {}
  const origin = 'https://local.test'
  const self = { location: { origin }, addEventListener: (name, fn) => { handlers[name] = fn } }
  runInNewContext(publicFile('sw.js').toString(), { self, URL, fetch: async () => 'network' })
  return (url, mode = 'navigate', method = 'GET') => {
    let claimed = false
    handlers.fetch({ request: { url: new URL(url, origin).href, method, mode }, respondWith() { claimed = true } })
    return claimed
  }
}

test('worker never intercepts private reads, queries, game scripts or writes', () => {
  const handles = worker()
  for (const path of ['/api', '/api/save/export', '/api/save/snapshot', '/api/save/status', '/api/auth/session', '/api/photos/12/image', '/api/diary/weekly',
                      '/games?invite=private', '/offline.html?private=1', '/assets/app.js', 'https://elsewhere.test/']) {
    assert.equal(handles(path), false)
  }
  assert.equal(handles('/games', 'cors'), false)
  assert.equal(handles('/games', 'navigate', 'POST'), false)
  assert.equal(handles('/'), true)
  assert.equal(handles('/diary'), true)
  assert.doesNotMatch(publicFile('offline.html').toString(), /<script|<form|https?:\/\//)
})
