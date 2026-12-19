// From frontend/ run node --experimental-strip-types --test tests/life.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { lifeLines } from '../src/lifeLines.ts'
import { chooseActivity, greetingScript, nearFurniture, replyCue } from '../src/lifeScene.ts'
import { dressedReactions, getRoomActions, lifePoses, roomPoseImage } from '../src/roomActions.ts'

const room = (options = {}) => ({
  outfit: 'bunny', scene: 'hall',
  atmosphere: { period: 'afternoon', weather: 'sun' },
  stats: { energy: 70, mood: 70, hunger: 70 },
  status: { stage: 3, memories: [] },
  poses: getRoomActions('bunny', 'en').map(pose => pose.id),
  furniture: [],
  ...options,
})
const rug = { code: 'rug', x: 48, y: 91 }
const table = { code: 'wooden_table', x: 10, y: 77 }
const rain = { period: 'late', weather: 'rain' }
const visit = (ctx, minutes = 180, delta = null, kind = 'scene') =>
  greetingScript(ctx, { kind, minutes_away: minutes, delta_minutes: delta }, () => 0)
const groups = script => script.map(c => c.group).filter(Boolean)

// Sweep the weighted intervals deterministically, including the first and last.
function activities(ctx, previous = '') {
  const found = new Map()
  for (let i = 0; i < 128; i++) {
    const { name, cue } = chooseActivity(ctx, previous, () => i / 128)
    assert.notEqual(name, previous)
    assert.ok(lifeLines[cue.group], cue.group)
    found.set(name, cue)
  }
  return found
}

test('all twelve outfits have six dedicated WebP life poses', () => {
  const outfits = ['default', ...Object.keys(dressedReactions)]
  assert.equal(outfits.length, 12)
  assert.deepEqual([...lifePoses].sort(), ['doze', 'read', 'wake', 'welcome', 'window', 'write'])
  const paths = new Set()
  for (const outfit of outfits) {
    for (const pose of lifePoses) {
      const src = roomPoseImage(outfit, pose)
      const data = readFileSync(new URL('../public' + src, import.meta.url))
      assert.equal(data.toString('ascii', 0, 4), 'RIFF', src)
      assert.equal(data.toString('ascii', 8, 12), 'WEBP', src)
      assert.equal(data.readUInt32LE(4) + 8, data.length, src)
      paths.add(src)
    }
  }
  assert.equal(paths.size, 72)
})

test('life copy has 240+ distinct pairs, with matching supported placeholders', () => {
  const required = ('morning afternoon evening late rain snow sun cloud petals read write nap lamp plum walk ' +
    'happy hungry tired quiet pose short warm scene miss reunion first busy home memory_gift memory_food ' +
    'memory_outfit memory_outing memory_story stage1 stage2 stage3 stage4 stage5 stage6 stage7 stage8').split(' ')
  for (const key of required) assert.ok(lifeLines[key]?.length >= 2, key)
  const slots = line => (line.match(/\{[^}]*\}/g) ?? []).sort()
  const unique = [new Set(), new Set()]
  for (const [key, lines] of Object.entries(lifeLines)) {
    for (const [zh, en] of lines) {
      assert.match(zh, /\p{Script=Han}/u)
      assert.match(en, /[a-z]/i)
      assert.doesNotMatch(en, /\p{Script=Han}/u)
      assert.deepEqual(slots(zh), slots(en), key)
      assert.equal(slots(zh).includes('{item}'), key.startsWith('memory_'), key)
      for (const line of [zh, en]) {
        assert.doesNotMatch(line.replace(/\{(?:item|nickname|ghost)\}/g, ''), /[{}]/)
      }
      unique[0].add(zh.trim())
      unique[1].add(en.trim())
    }
  }
  const total = Object.values(lifeLines).flat().length
  assert.ok(total >= 240)
  for (const locale of unique) assert.equal(locale.size, total)
})

test('short visits and first meetings never imply a previous arrival time', () => {
  const ctx = room({ atmosphere: rain })
  assert.deepEqual(groups(visit(ctx, 3, 60, 'short')), ['short'])
  assert.deepEqual(groups(visit(ctx, 0, 60, 'first')), ['first'])
  for (const delta of [null, -14, 0, 14]) {
    assert.ok(!groups(visit(ctx, 180, delta)).includes('time'))
  }
  for (const delta of [-15, 15, 60]) {
    assert.equal(visit(ctx, 180, delta).find(c => c.group === 'time')?.delta, delta)
  }
  assert.ok(!groups(visit(room(), 40, 60, 'warm')).includes('time'))
  assert.equal(replyCue('home').action, 'welcome')
  assert.equal(replyCue('busy').group, 'busy')
})

test('a rainy homecoming requires late hours, rain and at least three hours away', () => {
  const ctx = room({ atmosphere: rain, furniture: [rug] })
  const script = visit(ctx)
  assert.deepEqual(script.slice(0, 3).map(c => c.action), ['doze', 'wake', 'welcome'])
  assert.deepEqual(script[0].point, { x: 48, y: 85 })
  assert.equal(script[0].initial, true)
  assert.deepEqual(groups(script), ['rainWelcome', 'rainListen', 'rainChair'])
  assert.equal(script.filter(c => c.ask).length, 1)
  assert.equal(script.at(-1).action, 'window')
  assert.ok(!groups(visit(ctx, 179)).includes('rainWelcome'))
  for (const atmosphere of [{ ...rain, period: 'evening' }, { ...rain, weather: 'cloud' }]) {
    assert.ok(!groups(visit(room({ atmosphere }), 300)).includes('rainWelcome'))
  }
})

test('the cake line requires both a table and evidence of plum cake', () => {
  const hasCake = (furniture, memories) => groups(visit(room({
    atmosphere: rain, furniture, status: { stage: 4, memories },
  }))).includes('rainCake')
  const cake = { kind: 'food', key: 'homemade_plum_cake' }
  assert.equal(hasCake([], [cake]), false)
  assert.equal(hasCake([table], []), false)
  assert.equal(hasCake([table], [{ kind: 'food', key: 'tea' }]), false)
  assert.equal(hasCake([table], [cake]), true)
  assert.equal(hasCake([table], [{ kind: 'cook', key: 'plum_cake' }]), true)
  const full = visit(room({ atmosphere: rain, furniture: [table], status: { stage: 3, memories: [cake] } }))
  assert.ok(full.every(step => step.savedCake))
  assert.ok(visit(room({ atmosphere: rain, furniture: [table] })).every(step => !step.savedCake))
})

test('activities use placed furniture, avoid repeating, and respect energy and time', () => {
  const furniture = [table, rug, { code: 'bookshelf', x: 83, y: 82 },
    { code: 'plum_bonsai', x: 19, y: 82 }, { code: 'red_lantern', x: 80, y: 78 }]
  const ctx = room({ furniture })
  const empty = activities(room())
  const all = activities(ctx)
  for (const [index, name] of ['write', 'nap', 'read', 'plum', 'lamp'].entries()) {
    assert.ok(!empty.has(name))
    assert.deepEqual(all.get(name)?.point, nearFurniture(furniture[index]))
  }
  assert.deepEqual(visit(ctx)[0].point, { x: 10, y: 82 })
  for (const previous of all.keys()) activities(ctx, previous)
  const tired = activities(room({ stats: { energy: 29, mood: 34, hunger: 34 } }))
  assert.equal(tired.get('nap').group, 'tired')
  assert.ok(tired.has('hungry') && tired.has('quiet'))
  const night = activities(room({ scene: 'greenhouse', atmosphere: rain }))
  assert.equal(night.get('clock').group, 'late')
  assert.equal(night.get('nap').action, 'doze')
  assert.equal(night.get('window').flipped, true)
})

test('recall never invents a memory, reveals a secret, or assumes a favorite outfit after one wear', () => {
  const outfit = { kind: 'outfit', key: 'bunny', label: 'Moon bunny', count: 1 }
  const excluded = [outfit, { kind: 'letter', key: '6secret', label: 'Secret' },
    { kind: 'gift', key: 'pin', label: '' }, { kind: 'reply', key: 'home', label: 'Home' }]
  const memoryRoom = (memories, stage = 3) => room({ status: { stage, memories } })
  assert.ok(!activities(memoryRoom(excluded)).has('recall'))
  assert.ok(!visit(memoryRoom(excluded)).some(c => c.memory))
  for (const kind of ['gift', 'food', 'outfit', 'outing', 'story', 'letter']) {
    const item = { kind, key: 'test', label: 'Keepsake', count: 2 }
    const memories = [...excluded, item]
    const recalled = activities(memoryRoom(memories)).get('recall')
    assert.equal(recalled.memory, item)
    assert.equal(recalled.group, 'memory_' + (kind === 'letter' ? 'story' : kind))
    assert.equal(visit(memoryRoom(memories)).find(c => c.memory).memory, item)
    assert.ok(!activities(memoryRoom(memories, 2)).has('recall'))
  }
})

test('a short warm return can end without a reply prompt', () => {
  const cues = greetingScript(room(), { kind: 'warm', minutes_away: 65, delta_minutes: null }, () => .75)
  assert.equal(cues.at(-1).ask, false)
  assert.equal(cues.at(-1).ms, 3450)
})
