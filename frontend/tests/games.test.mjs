import test from 'node:test'
import assert from 'node:assert/strict'
import { comboAt, nextHand } from '../src/gamesQuests.ts'
import { arcadeCopy } from '../src/gamesQuestsCopy.ts'

test('a missed scheduled window resets the combo, a duplicate never raises it', () => {
  const round = {targets: Array.from({length: 6}, (_, i) => ({id: String(i), offset_ms: i * 1000, duration_ms: 850}))}
  const hits = ['0', '1', '1', '2']
  assert.equal(comboAt(round, hits, 3830), 3)
  assert.equal(comboAt(round, hits, 3850), 0)
  assert.equal(comboAt(round, [...hits, '4'], 4400), 1)
})

test('best of three ignores draws and counts both sides', () => {
  const start = {player: 0, opponent: 0}
  assert.deepEqual(['win', 'loss', 'draw', 'win'].reduce(nextHand, start), {player: 2, opponent: 1})
  assert.deepEqual(['loss', 'draw', 'loss'].reduce(nextHand, start), {player: 0, opponent: 2})
})

test('every minigame, card and challenge label has a bilingual counterpart', () => {
  const { en, zh } = arcadeCopy
  for (const key of ['card', 'match', 'miss', 'matched', 'pairs', 'flip', 'challenge', 'challengeHint', 'challengeWon',
    'challengeLost', 'nextHand', 'you', 'combo', 'best', 'comboHint']) {
    assert.match(en[key], /[a-z]/i)
    assert.match(zh[key], /\p{Script=Han}/u)
  }
  for (const game of ['merge', 'rhythm', 'memory', 'ghost', 'blossom', 'rps']) {
    for (const key of ['name', 'rules', 'points']) {
      assert.match(en.games[game][key], /[a-z]/i)
      assert.match(zh.games[game][key], /\p{Script=Han}/u)
    }
  }
})
