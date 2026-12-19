import test from 'node:test'
import assert from 'node:assert/strict'
import { arrowDirection, directions, swipeDirection, translation, wispStage } from '../src/mergePlay.ts'

test('arrows and swipes share directions, ignore light taps and ambiguous diagonals', () => {
  assert.deepEqual(['ArrowLeft', 'ArrowUp','ArrowDown','ArrowRight'].map(arrowDirection), directions)
  assert.equal(arrowDirection('k'), undefined)
  assert.deepEqual([[-35,5], [0,-90], [-12,40], [120,-40]].map(d => swipeDirection(...d)), directions)
  assert.equal(swipeDirection(21, 10), undefined)
  assert.equal(swipeDirection(-72, 72), undefined)
})

test('plums, Wisp levels and lantern have distinct ranks and slide origins', () => {
  assert.deepEqual([2,4,8,16,32,64,128,256,512,1024,2048].map(wispStage), [0,0,0,0,0,1,2,3,4,5,5])
  assert.equal(translation(3, 1), 'translate(200%, 0%)')
  assert.equal(translation(2, 14), 'translate(0%, -300%)')
})
