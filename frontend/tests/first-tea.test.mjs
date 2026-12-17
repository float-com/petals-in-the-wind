import test from 'node:test'
import assert from 'node:assert/strict'
import { teaOpening, teaCopy } from '../src/firstTea.ts'
import { approach } from '../src/roomGeometry.ts'

const table = { code: 'tea_table', x: 76, y: 86, flipped: true }
const answers = cues => cues.at(-1).tea.answers
const respond = (cues, id) => answers(cues).find(answer => answer.id === id).reply()

test('tea takes place at the placed table and stops at the first question', () => {
  const opening = teaOpening(table)
  assert.deepEqual(opening[0].point, approach(table))
  assert.equal(opening.at(-1).furniture, 'tea_table')
  assert.equal(opening.at(-1).action, 'sip')
  assert.deepEqual(answers(opening).map(a => a.id), ['stay', 'wisp'])
  assert.equal(opening.at(-1).ms, 0)
})

test('all eight paths have three decisions, bilingual lines and one ending, with or without furniture', () => {
  for (const station of [table, undefined]) {
    let endings = 0
    function visit(cues, round, elapsed) {
      for (const cue of cues) {
        assert.equal(cue.furniture, station?.code)
        assert.deepEqual(cue.point, station && approach(station))
        if (!station) assert.ok(!['sit', 'sip'].includes(cue.action))
        assert.ok(cue.line[0].trim() && cue.line[1].trim())
        assert.ok(cue.tea.part >= 1 && cue.tea.part <= 3)
        assert.equal(!!cue.tea.answers, cue.ms === 0)
        if (cue.tea.answers || cue.tea.final) assert.equal(cue, cues.at(-1))
        elapsed += cue.ms
      }
      if (round === 4) {
        assert.equal(answers(cues), undefined)
        assert.equal(cues.at(-1).tea.final, true)
        assert.ok(elapsed >= 65000 && elapsed <= 110000)
        endings++
        return
      }
      assert.equal(cues.at(-1).tea.part, round)
      const pair = answers(cues)
      assert.equal(pair.length, 2)
      assert.notEqual(pair[0].id, pair[1].id)
      for (const { id, reply } of pair) {
        assert.ok(teaCopy.zh[id] && teaCopy.en[id])
        visit(reply(), round + 1, elapsed)
      }
    }
    visit(teaOpening(station), 1, 0)
    assert.equal(endings, 8)
  }
})

test('each choice changes the scene and is recalled before the curtain falls', () => {
  const opening = teaOpening()
  const stay = respond(opening, 'stay')
  const wisp = respond(opening, 'wisp')
  assert.notEqual(stay[0].wisp, wisp[0].wisp)
  assert.notDeepEqual(stay[0].line, wisp[0].line)
  const end = (first, second, third) => respond(respond(first, second), third)
  const plum = end(stay, 'knock', 'plum')
  const moon = end(stay, 'knock', 'moon')
  assert.equal(plum.at(-1).tea.mark, 'plum')
  assert.equal(moon.at(-1).tea.mark, 'moon')
  assert.notDeepEqual(plum.at(-1).line, moon.at(-1).line)
  assert.notDeepEqual(plum.map(c => c.line), end(wisp, 'knock', 'plum').map(c => c.line))
  assert.notDeepEqual(plum.map(c => c.line), end(stay, 'listen', 'plum').map(c => c.line))
})
