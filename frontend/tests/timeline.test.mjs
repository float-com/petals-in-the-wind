import { test } from 'node:test'
import assert from 'node:assert/strict'
import { timeline, filterDays } from '../src/diaryTimeline.ts'
import { gameClock } from '../src/gameClock.ts'
import { awardStories } from '../src/awardStories.ts'
import { bookCopy } from '../src/bookCopy.ts'

const clock = gameClock('en-US', 'America/Los_Angeles')
const memory = {
  first_at: '2024-03-01T07:59:59Z', last_at: '2024-04-01T07:01:00Z',
  kind: 'gift', key: 'cake', label: 'Plum Cake', count: 7,
}
const entries = [
  { date: '2024-03-02', content: 'A quiet day.', activities: [] },
  { date: '2024-02-29', content: 'Strange dreams.', activities: ['chat'] },
]
const result = timeline(entries, [memory], clock.day)
const labels = bookCopy('en').memoryTypes

test('a timeline uses the save timezone and never invents intermediate occurrences', () => {
  assert.deepEqual(result.map(d => d.date), ['2024-04-01', '2024-03-02', '2024-02-29'])
  assert.deepEqual(result.flatMap(d => d.moments.map(m => m.edge)), ['recent', 'first'])
  assert.equal(filterDays(result, '2024-03', 'gift', '', labels).length, 0)
  assert.equal(clock.day('2024-03-01'), '2024-03-01')
  assert.equal(clock.day('2024-03-01T07:59:59'), '2024-02-29')
  assert.equal(gameClock('zh-CN', 'Asia/Kathmandu').day('2026-12-31T18:15:00Z'), '2027-01-01')
})

test('month, literal keyword and activity match the same entry or moment', () => {
  assert.equal(filterDays(result, '2024-02', 'gift', ' ＰＬＵＭ ', labels).length, 1)
  assert.equal(filterDays(result, '', 'chat', 'plum', labels).length, 0)
  assert.equal(filterDays(result, '', 'chat', 'DREAM', labels)[0].moments.length, 0)
  assert.equal(filterDays(result, '', '', '.*', labels).length, 0)
  assert.equal(filterDays(result, '', 'gift', 'gift', labels).length, 2)
  assert.equal(filterDays(result, '', '', '', labels).length, 3)
})

test('all seven categories are searchable and a same-day memory appears only once', () => {
  for (const [kind, activity] of Object.entries({
    gift: 'gift', food: 'care', outfit: 'care', cook: 'cook', photo: 'photo',
    encounter: 'outing', story: 'story', letter: 'story', reply: 'chat',
  })) {
    const m = { ...memory, kind, first_at: memory.last_at, label: '灯下' }
    const days = timeline([], [m], clock.day)
    assert.equal(days.length, 1)
    const found = filterDays(days, '2024-04', activity, '灯', bookCopy('zh').memoryTypes)
    assert.equal(found[0].moments.length, 1)
    assert.equal(found[0].moments[0].edge, undefined)
  }
})

test('all award notes contain distinct paired text', () => {
  assert.equal(Object.keys(awardStories).length, 25)
  for (const { zh, en } of Object.values(awardStories)) {
    assert.match(zh, /[一-龥]/)
    assert.match(en, /[A-Za-z]/)
    assert.doesNotMatch(en, /[一-龥]/)
  }
  for (const lang of ['en', 'zh']) {
    assert.equal(new Set(Object.values(awardStories).map(pair => pair[lang])).size, 25)
  }
})

test('legacy days without activity arrays and unknown memory labels remain searchable', () => {
  const days = timeline([{ date: '2024-05-01', content: 'Old tea' }],
    [{ ...memory, kind: 'unknown' }], () => '2024-05-01')
  assert.deepEqual(days[0].activities, [])
  assert.equal(filterDays(days, '', '', 'old TEA', {})[0].content, 'Old tea')
  assert.equal(filterDays(days, '', '', 'cake', {})[0].moments[0].label, 'Plum Cake')
})
