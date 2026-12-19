import assert from 'node:assert/strict'
import test from 'node:test'
import days from '../../backend/app/data/season_calendar.json' with { type: 'json' }
import { seasonText, forecasts, fortunes, scenes, ornamentNames } from '../src/seasonText.ts'

test('every seasonal prompt, omen, forecast and story has both languages', () => {
  const lines = [...Object.values(seasonText), ...Object.values(ornamentNames),
    ...Object.values(forecasts), ...fortunes.flat(), ...Object.values(scenes).flat()]
  for (const line of lines) {
    assert.match(line.en, /[a-z]/i)
    assert.match(line.zh, /[一-龥]/)
  }
  assert.equal(fortunes.length, 8)
  assert.equal(Object.keys(ornamentNames).length, 4)
  for (const weather of ['sun','rain','snow','cloud','petals']) {
    assert.ok(forecasts[weather])
    assert.equal(scenes['neon_' + weather].length, 2)
  }
})

test('the annual calendar has two fixed terms per month plus the birthday', () => {
  const terms = { ...days }
  assert.deepEqual(terms['07-15'], ['Hu Tao’s Birthday','胡桃生辰'])
  delete terms['07-15']
  for (let month = 1; month <= 12; month++) {
    assert.equal(Object.keys(terms).filter(key => Number(key.slice(0, 2)) === month).length, 2)
  }
  for (const [en, zh] of Object.values(terms)) {
    assert.match(en, /[A-Z]/)
    assert.match(zh, /[一-龥]/)
  }
})
