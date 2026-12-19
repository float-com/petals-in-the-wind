import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duetAt, duetScript, duetText, duetTypes, pairedPieces, pairFor } from '../src/furnitureDuets.ts'
import { activityScript } from '../src/lifeScene.ts'
import { approach } from '../src/roomGeometry.ts'
import { roomWisp } from '../src/wispCompanion.ts'

const pieces = [
  { code: 'tea_table', x: 72, y: 92 },
  { code: 'plum_bonsai', x: 87, y: 76 },
  { code: 'bookshelf', x: 12, y: 72 },
  { code: 'wooden_table', x: 14, y: 92 },
  { code: 'ink_stand', x: 40, y: 71 },
  { code: 'goldfish_bowl', x: 75, y: 73 },
  { code: 'plum_cushion', x: 53, y: 89 },
]
const room = (period = 'morning', furniture = pieces) => ({
  atmosphere: { period }, stats: { mood: 70 }, furniture, status: { memories: [] },
})

test('each scene requires both pieces on display and follows their moved and flipped positions', () => {
  for (const duet of duetTypes) {
    const pair = pairFor(duet, pieces)
    assert.deepEqual(pair.map(item => item.code), pairedPieces[duet])
    for (const stored of pair) {
      const candidates = duet === 'verse' ? pieces.filter(f => f.code !== 'wooden_table') : pieces
      const hidden = candidates.map(piece => ({ ...piece, placed: piece !== stored }))
      assert.equal(pairFor(duet, hidden), undefined)
      assert.deepEqual(duetScript(duet, room('evening', hidden)), [])
      assert.deepEqual(duetScript(duet, room('evening', candidates.filter(item => item !== stored))), [])
    }
    const moved = pieces.map(item => ({ ...item, flipped: true, x: 100 - item.x }))
    const script = duetScript(duet, room('morning', moved))
    for (const cue of script) {
      assert.equal(cue.duet, duet)
      assert.equal(cue.flipped, true)
      assert.deepEqual(cue.point, approach(moved.find(item => item.code === cue.furniture)))
    }
  }
})

test('ink borrows the wooden table when the shelf is stored, fish only invite the cushion', () => {
  const desk = pieces.filter(f => f.code !== 'bookshelf')
  assert.equal(pairFor('verse', desk)[1].code, 'wooden_table')
  assert.equal(duetAt('ink_stand', room('morning', desk), true), 'verse')
  assert.equal(duetAt('goldfish_bowl', room()), 'pond')
  assert.equal(duetAt('goldfish_bowl', room('late')), undefined)
})

test('manual tea, afternoon tea and evening reading leave other furniture interactions available', () => {
  for (const period of ['morning', 'afternoon', 'evening', 'late']) {
    const ctx = room(period)
    const night = ['evening', 'late'].includes(period)
    assert.equal(duetAt('tea_table', ctx, true), 'tea')
    assert.equal(duetAt('bookshelf', ctx, true), night ? 'reading' : undefined)
    assert.equal(duetAt('plum_bonsai', ctx, true), undefined)
    assert.equal(duetAt('wooden_table', ctx, true), undefined)
    assert.equal(activityScript(ctx, { name: 'tea', cue: {} })[0].duet,
      period === 'afternoon' ? 'tea' : undefined)
    assert.equal(activityScript(ctx, { name: 'read', cue: {} })[0].duet, night ? 'reading' : undefined)
    assert.equal(duetAt('tea_table', room(period, [pieces[0]]), true), undefined)
    assert.equal(duetAt('bookshelf', room(period, [pieces[2]]), true), undefined)
  }
})

test('tea cools while the blossoms open, then she returns to the table for a sip', () => {
  const tea = duetScript('tea', room())
  assert.deepEqual(tea.map(c => [c.furniture, c.action]), [
    ['tea_table', 'reach'], ['plum_bonsai', 'glance'], ['tea_table', 'sip'], ['tea_table', 'sit'],
  ])
  assert.equal(roomWisp(5, 'afternoon', tea[1]), 'petal')
  assert.ok(tea.every(c => !c.tea && !c.carry && !c.lampLit && !c.ask))
})

test('the book travels both ways and the desk lamp stays lit through the reading', () => {
  const book = duetScript('reading', room('late'))
  assert.deepEqual(book.map(c => c.furniture), [
    'bookshelf', 'wooden_table', 'wooden_table', 'wooden_table', 'bookshelf',
  ])
  assert.deepEqual(book.filter(c => c.carry).map(c => c.furniture), ['wooden_table', 'bookshelf'])
  assert.deepEqual(book.filter(c => c.lampLit).map(c => c.action), ['reach', 'read', 'glance'])
  assert.equal(roomWisp(4, 'late', book[2]), 'lantern')
})

test('all scripts and their controls have bilingual copy, consistent slots and readable timings', () => {
  function translated([zh, en]) {
    assert.match(zh, /\p{Script=Han}/u)
    assert.match(en, /[a-z]/i)
    assert.doesNotMatch(en, /\p{Script=Han}/u)
    assert.deepEqual(zh.match(/\{\w+\}/g), en.match(/\{\w+\}/g))
    for (const line of [zh, en]) assert.doesNotMatch(line.replaceAll('{ghost}', ''), /[{}]/)
  }
  assert.deepEqual(Object.keys(duetText.zh), Object.keys(duetText.en))
  for (const key of Object.keys(duetText.en)) translated([duetText.zh[key], duetText.en[key]])
  for (const duet of duetTypes) {
    const steps = duetScript(duet, room())
    for (const step of steps) {
      translated(step.title)
      translated(step.line)
      assert.ok(step.ms >= 2800)
    }
  }
})
