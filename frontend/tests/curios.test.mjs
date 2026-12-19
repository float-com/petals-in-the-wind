import test from 'node:test'
import assert from 'node:assert/strict'
import { pieces, names, remark, shelfHook, stories } from '../src/curios.ts'
import { frameWidth, hook } from '../src/wall.ts'

test('Cabinet clears every reachable lantern position and both rails at all cottage ratios', () => {
  for (let x = 0; x <= 100; x += .5) for (let y = 30; y <= 55; y++) {
    const lantern = { x, y }
    const shelf = shelfHook(lantern)
    assert.ok(Math.abs(x - shelf.x) > 8 + 6)
    assert.ok(shelf.y + 8 * 770 / 433 < 33.75)
    for (const side of ['left', 'right']) for (const rail of ['beam', 'sides']) {
      const photo = hook(side, rail, lantern)
      assert.ok(Math.abs(shelf.x - photo.x) > 8 + frameWidth/2 || photo.y + 14.4 < shelf.y)
    }
  }
  assert.equal(shelfHook().x, 33)
})

test('All curios have a name and three localized reactions, with costume pairings', () => {
  assert.equal(pieces.length, 7)
  for (const lang of ['zh', 'en']) {
    for (const code of pieces) {
      assert.ok(names[lang][code])
      assert.equal(new Set(stories[lang][code]).size, 3)
      for (const i of [0, 1, 2]) assert.equal(remark(code, lang, i), stories[lang][code][i])
    }
    for (const [code, outfit] of [['broom', 'witch'], ['paw', 'neon'], ['haw', 'patisserie']]) {
      assert.notEqual(remark(code, lang, 0, outfit), remark(code, lang, 0))
    }
  }
})
