import test from 'node:test'
import assert from 'node:assert/strict'
import { commands, findCommands, nextCommand } from '../src/commands.ts'

test('seven commands work across interface languages and word boundaries', () => {
  assert.equal(commands.length, 7)
  assert.equal(new Set(commands.map(c => c.id)).size, 7)
  for (const item of commands) {
    assert.match(item.zh, /\p{Script=Han}/u)
    assert.match(item.en, /[a-z]/i)
    assert.ok(findCommands(item.zh).includes(item))
    assert.ok(findCommands(item.en.toUpperCase()).includes(item))
  }
  for (const query of ['音游', ' Ｍｕｓｉｃ ', 'lantern  节拍']) assert.deepEqual(findCommands(query).map(c => c.id), ['rhythm'])
  assert.deepEqual(findCommands('not an actual command'), [])
  assert.equal(findCommands('   ').length, 7)
})

test('arrow navigation wraps without a phantom item on empty results', () => {
  assert.equal(nextCommand(0, -1, 7), 6)
  assert.equal(nextCommand(6, 1, 7), 0)
  assert.equal(nextCommand(0, 1, 0), 0)
})
