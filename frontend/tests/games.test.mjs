import test from 'node:test'
import assert from 'node:assert/strict'
import { comboAt, nextHand } from '../src/gamesQuests.ts'
import { questLinks } from '../src/questLinks.ts'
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

test('all 18 daily quests offer a local navigation target without submitting actions', () => {
  const targets = {
    '/#snacks': ['feed_three', 'homemade_once'], '/#care': ['pet_five', 'play_twice', 'rest_once'],
    '/#checkin': ['stamp_today'], '/#event': ['one_daily_event'], '/chat': ['chat_five'],
    '/wardrobe': ['outfit_once'], '/wardrobe#backgrounds': ['background_once'],
    '/games': ['one_minigame'], '/games#game-ghost': ['one_ghost_round'],
    '/games#game-rps': ['one_rps_round'], '/games#game-blossom': ['one_blossom_round'],
    '/garden': ['plant_once', 'harvest_once'], '/kitchen': ['cook_once'], '/work': ['work_once'],
  }
  assert.deepEqual(questLinks, Object.fromEntries(Object.entries(targets)
    .flatMap(([href, codes]) => codes.map(code => [code, href]))))
  for (const language of ['zh', 'en']) assert.ok(arcadeCopy[language].questGo.trim())
})
