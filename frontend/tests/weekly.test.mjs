import test from 'node:test'
import assert from 'node:assert/strict'
import { favoriteText, weekSummary, picks, totals } from '../src/weekly.ts'

test('weekly summary respects local date strings, quiet days, singular and plural', () => {
  const days = ['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05']
    .map(date => ({ date, together: false }))
  assert.equal(weekSummary({days}).days, 0)
  days[0].together = true
  assert.equal(weekSummary({days}).en, '1 day together')
  days[4].together = true
  assert.deepEqual(weekSummary({days}), {days: 2, zh: '相伴 2 天', en: '2 days together', label: '2026-12-30  —  2027-01-05'})
})

test('both card languages include totals and real preferences only', () => {
  for (const {zh,en} of [...picks, ...totals]) {
    assert.match(zh, /\p{Script=Han}/u)
    assert.match(en, /[a-z]/i)
  }
  assert.equal(favoriteText(null, 'zh'), '尚无记录')
  assert.equal(favoriteText(null, 'en'), 'No entries yet')
  assert.equal(favoriteText({zh: '点心', en: 'Snack', count: 7}, 'en'), 'Snack × 7')
})
