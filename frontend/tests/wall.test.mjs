import assert from 'node:assert/strict'
import test from 'node:test'
import { arrange, frameWidth, hook } from '../src/wall.ts'

test('every permitted lantern drag clears both frames and all floor furniture in all cottage ratios', () => {
  for (const rail of ['beam', 'sides']) {
    for (let x = 10; x <= 90; x++) for (let y = 30; y <= 55; y++) {
      const lantern = { x, y }
      const left = hook('left', rail, lantern)
      const right = hook('right', rail, lantern)
      assert.ok(left.x + frameWidth < right.x)
      for (const point of [left, right]) for (const ratio of [1.68, 1.75, 770 / 433]) {
        const bottom = point.y + frameWidth * 116 / 200 * ratio
        assert.ok(bottom < 68 - 18 * 1.07 * ratio)
        assert.ok(Math.abs(point.x - x) > (frameWidth + 12) / 2 || bottom < y - 12 * 1.12 * ratio)
      }
    }
  }
})

test('swapping, replacing, hanging and removing each submit one revision and never duplicate a photo', () => {
  const wall = { left: { id: 8 }, right: { id: 2 }, rail: 'beam', revision: 4 }
  const result = { left: 8, right: 2, rail: 'beam', revision: 4 }
  assert.deepEqual(arrange(wall, 'sides'), { ...result, rail: 'sides' })
  assert.deepEqual(arrange(wall, { side: 'right', photo: wall.left }), { ...result, left: 2, right: 8 })
  assert.deepEqual(arrange(wall, { side: 'right', photo: { id: 9 } }), { ...result, right: 9 })
  assert.deepEqual(arrange(wall, { side: 'left', photo: null }), { ...result, left: null })
  assert.deepEqual(arrange({ ...wall, left: null }, { side: 'left', photo: wall.right }), { ...result, left: 2, right: null })
})

test('hanging the first photo in an empty cottage leaves the other peg free', () => {
  const wall = { left: null, right: null, rail: 'beam', revision: 0 }
  assert.deepEqual(arrange(wall, { side: 'left', photo: { id: 7 } }), { ...wall, left: 7 })
})
