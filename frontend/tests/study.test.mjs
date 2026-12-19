import { strict as assert } from 'node:assert'
import test from 'node:test'
import { displayClock, studyWords, timeLeft } from '../src/studyClock.ts'

test('study countdown survives delayed timer ticks, pause and clock changes', () => {
  const clock = { state: 'running', remaining: 1500 }
  assert.equal(displayClock(timeLeft(clock, 1000, 10)), '25:00')
  assert.equal(displayClock(timeLeft(clock, 1000, 1500000)), '00:01')
  assert.equal(displayClock(timeLeft(clock, 1000, 1600000)), '00:00')
  assert.equal(displayClock(timeLeft({ ...clock, state: 'paused', remaining: 721 }, 0, 1600000)), '12:01')
})

test('each study command and encouragement has a Chinese and English version', () => {
  assert.deepEqual(Object.keys(studyWords.en), Object.keys(studyWords.zh))
  for (const key of Object.keys(studyWords.en)) {
    assert.match(studyWords.en[key], /[A-Za-z]/)
    assert.match(studyWords.zh[key], /[\u4e00-\u9fff]/)
  }
})
