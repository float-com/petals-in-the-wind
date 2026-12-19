import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { decodePose, everydayImages, warmOutfit } from '../src/art/poseDecode.ts'
import { cottagePoses, dressedReactions, getRoomActions, roomPoseImage } from '../src/roomActions.ts'

const outfits = ['default', ...Object.keys(dressedReactions)]

test('each outfit resolves its own rest, furniture and five bilingual preview poses', () => {
  assert.equal(outfits.length, 12)
  for (const outfit of outfits) {
    const en = getRoomActions(outfit, 'en')
    const zh = getRoomActions(outfit, 'zh')
    assert.equal(en.length, 5)
    assert.deepEqual(en.map(p => p.src), zh.map(p => p.src))
    assert.ok(en.every(p => /[a-z]/i.test(p.label)))
    assert.ok(zh.every(p => /\p{Script=Han}/u.test(p.label)))
    const rest = dressedReactions[outfit]?.sleep ?? 'sleep'
    assert.equal(roomPoseImage(outfit, 'sleep'), roomPoseImage(outfit, rest))
    for (const pose of [...cottagePoses, ...en.map(p => p.id), rest]) {
      const file = roomPoseImage(outfit, pose)
      assert.ok(file.startsWith('/assets/hutao/actions/' + outfit + '/'))
      const webp = readFileSync(new URL('../public' + file, import.meta.url))
      assert.equal(webp.toString('ascii', 8, 12), 'WEBP')
    }
  }
})

test('warmup only includes the selected outfit and skips walking under reduced motion', () => {
  for (const outfit of outfits) {
    const all = everydayImages(outfit, false)
    const reduced = everydayImages(outfit, true)
    assert.equal(new Set(all).size, 15)
    assert.equal(reduced.length, 9)
    assert.deepEqual(all.filter(path => !path.includes('/stride')), reduced)
    assert.ok(all.every(path => path.startsWith('/assets/hutao/actions/' + outfit + '/')))
  }
})

test('decode shares pending work, promotes foreground requests and allows a retry', async t => {
  const images = []
  globalThis.Image = class {
    constructor() { images.push(this) }
    decode() { return images.length === 1 ? Promise.reject(new Error('offline')) : Promise.resolve() }
  }
  t.after(() => { delete globalThis.Image })
  const first = decodePose('temporary.webp', 'low')
  assert.equal(images[0].fetchPriority, 'low')
  assert.equal(decodePose('temporary.webp'), first)
  assert.equal(images[0].fetchPriority, 'auto')
  await assert.rejects(first, /offline/)
  await decodePose('temporary.webp')
  assert.equal(images.length, 2)
})

test('switching outfits cancels the idle decode queue before it can fetch the next image', async t => {
  const requested = []
  let delayed, idle
  globalThis.window = {
    matchMedia: () => ({ matches: false }),
    setTimeout(fn) { delayed = fn; return 1 },
    clearTimeout() {},
    requestIdleCallback(fn) { idle = fn; return 2 },
    cancelIdleCallback() { idle = undefined },
  }
  globalThis.document = { hidden: false, removeEventListener() {} }
  globalThis.Image = class {
    decode() { requested.push(this.src); return Promise.resolve() }
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.Image
  })
  const cancel = warmOutfit('jade')
  assert.deepEqual(requested, [])
  delayed()
  await idle()
  assert.deepEqual(requested, [roomPoseImage('jade', 'stride1')])
  const scheduled = idle
  cancel()
  assert.equal(idle, undefined)
  await scheduled()
  assert.equal(requested.length, 1)
})

test('a hidden tab pauses fallback timers and resumes one image at a time without idle callbacks', async t => {
  const requested = []
  const callbacks = []
  globalThis.window = { matchMedia: () => ({ matches: true }), clearTimeout() {},
    setTimeout(fn) { callbacks.push(fn); return callbacks.length } }
  globalThis.document = Object.assign(new EventTarget(), { hidden: true })
  globalThis.Image = class {
    decode() { requested.push(this.src); return requested.length === 1 ? Promise.reject(new Error('skip')) : Promise.resolve() }
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.Image
  })
  const stop = warmOutfit('bunny')
  callbacks.shift()()
  await callbacks.shift()()
  assert.deepEqual(callbacks, [])
  assert.deepEqual(requested, [])
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  const images = everydayImages('bunny', true)
  for (const src of images) {
    assert.equal(callbacks.length, 1)
    await callbacks.shift()()
    assert.equal(requested.at(-1), src)
  }
  assert.equal(callbacks.length, 0)
  stop()
  for (let i = 0; i < 18; i++) await decodePose('outfit-' + i)
  await decodePose(images.at(-1))
  assert.equal(requested.length, images.length + 19)
})

test('data saver opts out of all optional pose downloads', t => {
  Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } })
  t.after(() => { delete navigator.connection })
  assert.equal(warmOutfit('jade'), undefined)
})
