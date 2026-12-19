import test from 'node:test'
import assert from 'node:assert/strict'
import { furnitureLine } from '../src/furnitureLines.ts'
import { furnitureScript } from '../src/lifeScene.ts'

test('all sixteen pieces speak in four periods and three moods with no duplicate dialogue', () => {
  const furniture = ['wooden_table','red_lantern','plum_bonsai','bookshelf','rug','bed','chair','tea_table',
    'plum_screen','goldfish_bowl','music_box','incense_burner','plum_cushion','ink_stand','wind_chime','snack_cabinet']
    .map(code => ({code, x: 45, y: 74}))
  const texts = [new Set(), new Set()]
  for (const item of furniture) {
    for (const period of ['morning','afternoon','evening','late']) {
      for (const mood of [34,35,81]) {
        const context = {furniture, status: {memories: []}, stats: {mood}, atmosphere: {period}}
        const pair = furnitureLine(item.code, period, mood)
        const beats = furnitureScript(item, context, true)
        assert.ok(beats[0].furnitureIntro)
        assert.deepEqual(beats[1].line, pair)
        assert.deepEqual(furnitureScript(item, context)[1].line, pair)
        assert.match(pair[0], /\p{Script=Han}/u)
        assert.match(pair[1], /[a-z]/i)
        assert.doesNotMatch(pair[1], /\p{Script=Han}/u)
        pair.forEach((line, i) => texts[i].add(line))
      }
      assert.deepEqual(furnitureLine(item.code, period, 35), furnitureLine(item.code, period, 80))
    }
  }
  assert.deepEqual(texts.map(set => set.size), [192,192])
})
