import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { clearSegment, floorMap } from '../src/floorPath.ts'
import { approach, dock, floorBounds, furnitureOverlaps, obstacle } from '../src/roomGeometry.ts'
import { eligibleTales, scriptFor, tales } from '../src/cottageTales.ts'
import { activityScript, chooseActivity, furnitureScript } from '../src/lifeScene.ts'
import { stride, roomPoseImage } from '../src/roomActions.ts'

const furnished = [
  ['wooden_table', 14, 90], ['red_lantern', 82, 31], ['plum_bonsai', 87, 72],
  ['bookshelf', 12, 72], ['rug', 50, 96], ['bed', 30, 76], ['chair', 58, 78], ['tea_table', 73, 92],
].map(([code, x, y]) => ({ code, x, y }))
const context = {
  outfit: 'default', scene: 'hall',
  atmosphere: { weather: 'clear', period: 'morning' },
  stats: { mood: 67, hunger: 68, energy: 70, intimacy: 20 },
  furniture: furnished, status: { memories: [] }, poses: [],
}
function assertClearRoute(map, from, route) {
  assert.ok(route.length)
  let last = from
  for (const next of route) {
    assert.ok(clearSegment(last, next, map.blocks), JSON.stringify({ last, next }))
    assert.ok(next.x >= floorBounds.left && next.x <= floorBounds.right)
    assert.ok(next.y >= floorBounds.top && next.y <= floorBounds.bottom)
    last = next
  }
}

test('floor routes from fractional positions go continuously around furniture', () => {
  const map = floorMap([{ code: 'bed', x: 46, y: 79 }])
  const from = { x: 20.4, y: 77.1 }
  const goal = { x: 80, y: 80 }
  assert.equal(clearSegment(from, goal, map.blocks), false)
  const path = map.route(from, goal)
  assert.ok(path.length > 1)
  assertClearRoute(map, from, path)
  assert.deepEqual(path.at(-1), goal)

  const blocked = { x: 46, y: 79 }
  const adjusted = map.nearest(blocked)
  assert.notDeepEqual(adjusted, blocked)
  const toBlocked = map.route(from, blocked)
  assertClearRoute(map, from, toBlocked)
  assert.deepEqual(toBlocked.at(-1), adjusted)
})

test('an impassable row returns the closest reachable spot rather than crossing it', () => {
  const map = floorMap([66, 75, 84, 93].map(y => ({ code: 'bed', x: 50, y })))
  const from = { x: 20, y: 80 }, goal = { x: 76, y: 80 }
  const path = map.route(from, goal)
  assertClearRoute(map, from, path)
  assert.deepEqual(path.at(-1), { x: 38, y: 80 })
})

test('furniture docking respects wall clearance and uses the opposite bedside when blocked', () => {
  assert.deepEqual(approach({ code: 'bed', x: 12, y: 80 }), { x: 24, y: 80 })
  assert.deepEqual(approach({ code: 'bed', x: 90, y: 80, flipped: true }), { x: 78, y: 80 })
  assert.deepEqual(dock({ code: 'chair', x: 63, y: 72 }), { x: 63, y: 71 })
  assert.deepEqual(dock({ code: 'wooden_table', x: 33, y: 72 }), { x: 33, y: 69 })
  assert.deepEqual(dock({ code: 'plum_bonsai', x: 79, y: 70 }), { x: 69, y: 71 })
  assert.deepEqual(dock({ code: 'red_lantern', x: 5, y: 37 }), { x: floorBounds.left, y: 72 })
})

test('ground fixtures overlap only when their footprints intersect and stay approachable', () => {
  const bed = { code: 'bed', x: 30, y: 76 }
  assert.deepEqual(obstacle(bed), { left: 19, right: 41, top: 71, bottom: 81 })
  assert.equal(furnitureOverlaps(bed, { code: 'chair', x: 46, y: 76 }), false)
  assert.equal(furnitureOverlaps(bed, { code: 'chair', x: 45, y: 76 }), true)
  assert.equal(furnitureOverlaps(bed, { code: 'rug', x: 30, y: 76 }), false)
  assert.equal(obstacle({ code: 'red_lantern', x: 30, y: 40 }), undefined)
  for (const item of furnished) {
    const block = obstacle(item)
    for (const flipped of [false, true]) {
      const point = approach({ ...item, flipped })
      assert.ok(clearSegment(point, point, block ? [block] : []))
    }
  }
  assert.deepEqual(dock(bed), { x: 26, y: 75 })
  assert.deepEqual(dock({ ...bed, flipped: true }), { x: 34, y: 75 })
})

test('thirty bilingual tales have timed lines and respect their scene, weather, time, and memory conditions', () => {
  const selectable = (ctx = context, away = 0, seen = []) => eligibleTales(ctx, away, seen).map(tale => tale.id)
  assert.equal(tales.length, 30)
  assert.equal(new Set(tales.map(tale => tale.id)).size, 30)
  assert.deepEqual(selectable(), ['bookmark', 'grow', 'cup'])
  assert.deepEqual(selectable({ ...context, furniture: [] }), [])
  assert.deepEqual(selectable(context, 0, ['bookmark']), ['grow', 'cup'])
  const alternatives = [
    ['cake', { status: { memories: [{ kind: 'food', key: 'cook_plum_cake' }] } }, 0],
    ['quilt', { atmosphere: { period: 'late', weather: 'clear' } }, 0],
    ['light', { atmosphere: { period: 'evening', weather: 'clear' } }, 0],
    ['lunch', { atmosphere: { period: 'afternoon', weather: 'clear' } }, 0],
    ['drops', { atmosphere: { period: 'morning', weather: 'rain' } }, 0],
    ['unsent', { stats: { ...context.stats, intimacy: 70 } }, 0],
    ['petal', { scene: 'greenhouse' }, 0],
    ['echo', { scene: 'bamboo' }, 0],
    ['cloud_sea', { scene: 'bamboo' }, 0],
    ['homeward', { scene: 'harbor' }, 0],
    ['waves', { scene: 'harbor' }, 0],
    ['snowman', { scene: 'snow_lodge' }, 0],
    ['crackle', { scene: 'snow_lodge' }, 0],
    ['stars', { scene: 'cyber' }, 0],
    ['return', {}, 180],
    ['rest-eyes', { justStudied: true }, 0], ['frame', { framed: true }, 0],
    ['two-colors', { flowerTable: 'wooden_table' }, 0], ['fifth-light', { ghostLevel: 5 }, 0],
    ...Object.entries({ parasol: 'jade', clue: 'detective', bottle: 'sailor', icing: 'patisserie',
      potion: 'witch', arcade: 'neon', chimes: 'pajamas', moon: 'gothic' }).map(([id, outfit]) => [id, { outfit }, 0]),
  ]
  for (const [id, overrides, away] of alternatives) {
    const current = { ...context, ...overrides }
    assert.ok(selectable(current, away).includes(id), id)
    assert.ok(!selectable(current, away, [id]).includes(id))
    const sequence = scriptFor(tales.find(t => t.id === id), current)
    if (overrides.flowerTable) assert.ok(sequence.every(b => b.furniture === current.flowerTable))
    if (overrides.outfit) {
      for (const beat of sequence) {
        const art = roomPoseImage(overrides.outfit, beat.action)
        assert.ok(readFileSync(new URL('../public' + art, import.meta.url)).length > 500, art)
      }
    }
  }
  for (const tale of tales) {
    const beats = scriptFor(tale, context)
    assert.equal(beats.length, 4)
    for (const beat of beats) {
      assert.equal(beat.ms, 4300)
      for (const [zh, en] of [beat.title, beat.line]) {
        assert.match(zh, /\p{Script=Han}/u)
        assert.match(en, /[a-z]/i)
      }
    }
  }
})

test('furniture has distinct sequences, with an optional carry-and-read trip to a chair', () => {
  const expected = {
    bookshelf: ['reach', 'read', 'reach', 'rise'],
    wooden_table: ['sit', 'write', 'glance', 'rise'],
    red_lantern: ['tiptoe', 'window', 'reach', 'rise'],
    plum_bonsai: ['water', 'glance', 'tiptoe', 'rise'],
    rug: ['sit', 'doze', 'wake', 'rise'],
    bed: ['sit', 'lie', 'wake', 'rise'],
    chair: ['sit', 'swing', 'glance', 'rise'],
    tea_table: ['reach', 'sip', 'sit', 'rise'],
  }
  for (const item of furnished) {
    const sequence = furnitureScript(item, context, true)
    assert.deepEqual(sequence.map(cue => cue.action), expected[item.code])
    assert.ok(sequence.every(cue => cue.ms > 0))
    assert.equal(sequence[0].furniture, item.code)
    assert.deepEqual(sequence[0].point, approach(item))
  }
  const shelf = furnished.find(item => item.code === 'bookshelf')
  const read = furnitureScript(shelf, context)[1]
  assert.equal(read.furniture, 'chair')
  assert.equal(read.carry, true)
  const readWithoutChair = furnitureScript(shelf, { ...context, furniture: [shelf] })[1]
  assert.equal(readWithoutChair.furniture, 'bookshelf')
  assert.equal(readWithoutChair.carry, false)
})

test('autonomy visits every station and favors a bed or rug when tired', () => {
  function visits(ctx) {
    const counts = {}
    for (let i = 0; i < 256; i++) {
      const choice = chooseActivity(ctx, [], () => i / 256)
      const station = activityScript(ctx, choice)[0].furniture
      if (station) counts[station] = (counts[station] ?? 0) + 1
    }
    return counts
  }
  const morning = visits(context)
  for (const { code } of furnished) assert.ok(morning[code], code)
  const tired = visits({ ...context, stats: { ...context.stats, energy: 10 } })
  assert.ok(tired.bed > morning.bed && tired.rug > morning.rug)
  const afternoon = visits({ ...context, atmosphere: { ...context.atmosphere, period: 'afternoon' } })
  assert.ok(afternoon.tea_table > morning.tea_table)
})

test('all twelve outfits have nine independent WebP pose files', () => {
  const outfits = ['default', 'pajamas', 'gothic', 'techwear', 'reindeer', 'jade',
    'detective', 'sailor', 'patisserie', 'witch', 'neon', 'bunny']
  const cottagePoses = [...stride, 'sit', 'sip', 'lie']
  assert.equal(cottagePoses.length, 9)
  const images = new Set()
  for (const outfit of outfits) {
    for (const pose of cottagePoses) {
      const image = readFileSync(new URL('../public' + roomPoseImage(outfit, pose), import.meta.url))
      assert.equal(image.toString('ascii', 0, 4), 'RIFF')
      assert.equal(image.toString('ascii', 8, 12), 'WEBP')
      const hash = createHash('sha256').update(image).digest('hex')
      assert.ok(!images.has(hash), outfit + '/' + pose)
      images.add(hash)
    }
  }
  assert.equal(images.size, 108)
})

test('old layouts with trapped or fully covered floors return safe endpoints', () => {
  const bed = furnished.find(item => item.code === 'bed')
  const trapped = floorMap([bed])
  const path = trapped.route(bed, { x: 50, y: 92 })
  assert.deepEqual(path[0], trapped.nearest(bed))
  assert.ok(path.every(p => clearSegment(p, p, trapped.blocks)))
  const dense = []
  for (let x = 12; x <= 92; x += 20) for (let y = 65; y <= 95; y += 10) dense.push({ ...bed, x, y })
  assert.deepEqual(floorMap(dense).route(bed, { x: 40, y: 83 }), [])
})

test('legacy intimacy is locked and cake memories are matched by item and kind at the desk', () => {
  const letter = tales.find(tale => tale.id === 'unsent')
  assert.equal(letter.when({ ...context, stats: {} }), false)
  for (const [kind, key, matched] of [['cook', 'plum_cake', true], ['food', 'rice', false], ['gift', 'plum_cake', false]]) {
    const ctx = { ...context, status: { memories: [{ kind, key }] } }
    assert.equal(furnitureScript(furnished[0], ctx)[2].savedCake, matched)
  }
})

test('evening activities respect mood, hunger, rest and the three most recent actions', () => {
  const ctx = { ...context, furniture: furnished.slice(0, 2), atmosphere: { weather: 'sun', period: 'evening' } }
  for (const mood of [15, 87]) {
    const room = { ...ctx, stats: { ...ctx.stats, mood, energy: 15, hunger: 20 } }
    const choices = new Set()
    for (let i = 0; i < 128; i++) {
      const play = chooseActivity(room, ['walk', 'pose', 'clock'], () => i / 128)
      choices.add(play.name)
      assert.ok(activityScript(room, play).length)
    }
    assert.deepEqual(choices, new Set(['write', 'lamp', 'window', 'hungry', 'nap', mood > 80 ? 'happy' : 'quiet']))
    assert.notEqual(chooseActivity({ ...room, atmosphere: { ...room.atmosphere, period: 'late' } }, [], () => 0).name, 'happy')
  }
  const bare = { ...context, furniture: [] }
  for (const action of ['clock', 'pose', 'window', 'walk']) {
    const others = ['clock', 'pose', 'window', 'walk'].filter(name => name !== action)
    assert.equal(chooseActivity(bare, others, () => .99).name, action)
  }
})
