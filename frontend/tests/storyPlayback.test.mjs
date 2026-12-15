import assert from 'node:assert/strict'
import test from 'node:test'
import { storyLineDelay, storyPlaybackAction } from '../src/storyPlayback.ts'

const reading = {
  enabled: true, blocked: false, last: false, deciding: false,
  claimable: false, finishRequested: false, hasNext: false,
}

test('auto-play advances a line and waits for the player at a branch', () => {
  assert.equal(storyPlaybackAction(reading), 'step')
  assert.equal(storyPlaybackAction({ ...reading, deciding: true }), 'step')
  assert.equal(storyPlaybackAction({ ...reading, last: true, deciding: true, claimable: true }), null)
})

test('the ending claims once, then continues only to an available chapter', () => {
  const ending = { ...reading, last: true, claimable: true, hasNext: true }
  assert.equal(storyPlaybackAction(ending), 'finish')
  assert.equal(storyPlaybackAction({ ...ending, finishRequested: true }), null)
  assert.equal(storyPlaybackAction({ ...ending, claimable: false, finishRequested: true }), 'next')
  assert.equal(storyPlaybackAction({ ...ending, claimable: false, hasNext: false }), null)
})

test('pauses and blockers suppress both progress and rewards', () => {
  assert.equal(storyPlaybackAction({ ...reading, enabled: false }), null)
  assert.equal(storyPlaybackAction({ ...reading, last: true, claimable: true, blocked: true }), null)
})

test('localized reading time respects speed and stays bounded', () => {
  assert.equal(storyLineDelay('Hello', 'en', 1), 2000)
  assert.equal(storyLineDelay('你好'.repeat(100), 'zh', 1), 6000)
  const line = '今天的灯亮得真早。'
  assert.ok(storyLineDelay(line, 'zh', 1) > storyLineDelay(line, 'zh', 1.5))
  assert.equal(storyLineDelay(line, 'zh', 2), storyLineDelay(line, 'zh', 1) / 2)
})
