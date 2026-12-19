import test from 'node:test'
import assert from 'node:assert/strict'
import { forgetLocal, hasLocalPhotos, imageFor, syncPhotos } from '../src/albumFiles.ts'
import { offlineAlbum } from '../src/offlineAlbum.ts'
import pack from '../../backend/app/data/hutao_lines_2.json' with { type: 'json' }

const original = 'data:image/webp;base64,UklGRg=='
const photo = { id: 4, date: '2026-07-15', line_id: 0, token: 'private-token', has_image: false }
const legacy = 'hutao.photo.private-token'
const mine = 'hutao.save.friend-1.photo.private-token'
const theirs = 'hutao.save.friend-2.photo.private-token'

function storage(t) {
  const files = new Map([[legacy, original], [mine, original], [theirs, original]])
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    get length() { return files.size },
    key: index => [...files.keys()][index],
    getItem: key => files.get(key) ?? null,
    removeItem: key => files.delete(key),
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return files
}

test('restore only verified photos from the active save and preserve failed uploads', async t => {
  const files = storage(t)
  const scope = 'friend-1'
  assert.equal(hasLocalPhotos(scope), true)
  assert.equal(hasLocalPhotos('friend-3'), false)
  assert.equal(imageFor(photo, scope), original)
  const saved = { ...photo, has_image: true }
  for (const upload of [async () => { throw new Error('offline') }, async () => photo,
    async () => ({ ...saved, token: 'wrong' })]) {
    const result = await syncPhotos([photo], scope, upload, () => true)
    assert.ok(result.failure)
    assert.equal(files.get(mine), original)
  }
  const { changed, failure } = await syncPhotos([photo], scope, async (id, body) => {
    assert.equal(id, 4)
    assert.equal(body.type, 'image/webp')
    assert.equal(await body.text(), 'RIFF')
    return saved
  }, () => true)
  assert.equal(failure, undefined)
  assert.equal(changed, true)
  assert.equal(files.has(mine), false)
  assert.equal(imageFor(saved, scope), '/api/photos/4/image')
  assert.equal(files.get(theirs), original)
  assert.equal(files.get(legacy), original)
})

test('switching players during upload leaves the old copy untouched', async t => {
  const files = storage(t)
  let active = true
  await syncPhotos([photo], null, async () => {
    active = false
    return { ...photo, has_image: true }
  }, () => active)
  assert.equal(files.get(legacy), original)
  files.set(legacy, 'https://example.invalid/tracker')
  assert.equal(imageFor(photo, null), null)
})

test('offline album contains bilingual captions, game dates and only inline pictures', async () => {
  const file = await offlineAlbum([photo, { ...photo, id: 5 }], async item => item.id === 4 ? original : null)
  const html = await file.text()
  assert.match(file.type, /^text\/html/)
  for (const { albumUI } of [pack.en, pack.zh]) {
    for (const phrase of [albumUI.offlineTitle, albumUI.moods[0], albumUI.local]) {
      assert.ok(html.includes(phrase))
    }
  }
  assert.match(html, /July 15, 2026/)
  assert.match(html, /2026年7月15日/)
  assert.ok(html.includes(original))
  assert.doesNotMatch(html, /<script|https?:|private-token|\/api\//)
  assert.match(html, /default-src 'none'/)
})

test('storage permission failures, stopped sync and corrupt local files never trigger an upload', async t => {
  const files = storage(t)
  const verify = (active = true) => syncPhotos([photo], 'friend-1', assert.fail, () => active)
  assert.deepEqual(await verify(false), { changed: false, failure: undefined })
  files.set(mine, 'https://example.invalid/tracker')
  assert.ok((await verify()).failure)
  assert.equal(files.get(mine), 'https://example.invalid/tracker')
  files.delete(mine)
  assert.deepEqual(await verify(), { changed: false, failure: undefined })
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked') } })
  assert.equal(hasLocalPhotos('friend-1'), false)
  assert.equal(imageFor(photo, 'friend-1'), null)
  assert.doesNotThrow(() => forgetLocal(photo, 'friend-1'))
})
