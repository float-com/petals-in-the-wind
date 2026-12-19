import test from 'node:test'
import assert from 'node:assert/strict'
import { accessories, auras, trinkets, isAccessory } from '../src/adornments.ts'
import { landmarks } from '../src/art/landmarks.ts'
import { cottagePoses, dressedReactions, getRoomActions, lifePoses, roomPoseImage, stride } from '../src/roomActions.ts'
import { readPack } from '../src/outfitPacks.ts'

const outfits = ['default', ...Object.keys(dressedReactions)]

test('the two fitting slots are disjoint and every item has two names', () => {
  assert.equal(accessories.length, 6)
  assert.equal(auras.length, 6)
  assert.equal(new Set([...accessories, ...auras]).size, 12)
  assert.ok(accessories.every(isAccessory))
  assert.ok(!auras.some(isAccessory))
  assert.deepEqual(Object.keys(trinkets).sort(), [...accessories, ...auras].sort())
  for (const [zh, en] of Object.values(trinkets)) {
    assert.match(zh, /[\u4e00-\u9fff]/)
    assert.match(en, /[A-Za-z]/)
  }
})

test('all 12 original outfits have measured eye centres for each drawing, six strides and aliases', () => {
  assert.equal(outfits.length, 12)
  for (const outfit of outfits) {
    const poses = ['idle','sleep', ...getRoomActions(outfit, 'zh').map(a => a.id),
      ...cottagePoses, ...lifePoses, ...stride]
    for (const pose of poses) {
      const fit = landmarks(outfit, pose)
      const reason = outfit + '/' + pose
      assert.ok(fit.measured, reason)
      assert.ok(fit.x > 65 && fit.x < 264 && fit.y > 70 && fit.y < 294, reason)
      assert.ok(fit.span > 16 && fit.span < 72 && Math.abs(fit.angle) < 60, reason)
      assert.ok(roomPoseImage(outfit, pose).endsWith('/' + fit.drawing + '.webp'), reason)
    }
  }
  for (const pose of ['idle', 'wave', 'heart', 'sleep', 'shy']) assert.ok(landmarks('default',pose,true).measured)
})

const root = './outfit-packs/jasmine/'
const manifest = { version: 1, anchor: 'jade', name: { zh: '茉莉', en: 'Jasmine' }, poses: ['idle','sit',...stride] }
const urls = Object.fromEntries(manifest.poses.map(p => [root + p + '.webp', '/assets/' + p + '.webp']))
const parse = (m, files = urls, path = root) => readPack(path + 'pack.json', JSON.stringify(m), files, outfits)

test('local preview packs resolve only explicitly listed static WebP files', () => {
  const pack = parse(manifest)
  assert.equal(pack.id, 'jasmine')
  assert.equal(pack.frames.stride6, '/assets/stride6.webp')
  assert.equal(pack.frames.sip, undefined)
  assert.deepEqual(parse({...manifest, poses: ['idle']}).frames, { idle: '/assets/idle.webp' })
  assert.throws(() => parse(manifest, {}))
})

test('pack validation rejects collisions, incomplete walks, extra settings and path injection', () => {
  for (const id of ['default','jade','/tmp','a/b','../jasmine','a b','Jasmine','']) {
    assert.throws(() => parse(manifest,urls,'./outfit-packs/' + id + '/'))
  }
  for (const extra of [
    {version: 2},{name:{zh:'',en:'Jasmine'}},{anchor:'unknown'}, {poses:['idle','../foo']},
    {poses:['idle','stride1']},{poses:['idle','idle']},{poses:['sit']},
    {poses:['idle','https://example.com/coat.webp']},{price:1},{code:'bad'},
  ]) assert.throws(() => parse({...manifest,...extra}))
  assert.throws(() => readPack(root + 'pack.json','oops',urls,outfits))
})
