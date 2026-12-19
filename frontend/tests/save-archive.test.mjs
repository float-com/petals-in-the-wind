import test from 'node:test'
import assert from 'node:assert/strict'
import { archiveName, checkFile, resetLocalSession, uploadArchive } from '../src/archiveTransfer.ts'

test('local save rejects empty and oversized input before upload', () => {
  assert.equal(checkFile({ name: '回忆.ZIP', size: 3 }, 3), null)
  assert.equal(checkFile({ name: 'save.zip.exe', size: 1 }, 3), 'format')
  assert.equal(checkFile({ name: 'save.zip', size: 0 }, 3), 'format')
  assert.equal(checkFile({ name: 'save.zip', size: 4 }, 3), 'size')
})

test('preview and restore send the same raw bytes, only the latter confirms', () => {
  const file = new File(['test'], 'my.zip', { type: 'application/x-zip-compressed' })
  const preview = uploadArchive(file)
  assert.equal(preview.body, file)
  assert.equal(preview.headers['X-Hutao-Archive'], 'local')
  assert.equal(preview.headers['Content-Type'], 'application/zip')
  assert.ok(!('X-Hutao-Confirm' in preview.headers))
  const receipt = crypto.randomUUID()
  const restore = uploadArchive(file, receipt)
  assert.equal(restore.headers['X-Hutao-Confirm'], receipt)
  assert.equal(restore.body, file)
  assert.equal(restore.method, 'POST')
})

test('backup downloads are distinct and Windows-safe', () => {
  const time = new Date('2026-12-19T06:03:00Z')
  assert.equal(archiveName(false, time), 'petals-save-2026-12-19-06-03-00Z.zip')
  assert.equal(archiveName(true, time), 'petals-before-restore-2026-12-19-06-03-00Z.zip')
})

test('restoring clears local session opt-ins but leaves invite scopes and album files alone', () => {
  const session = [], local = []
  const old = ['sessionStorage', 'localStorage'].map(k => Object.getOwnPropertyDescriptor(globalThis, k))
  try {
    for (const [key, list] of [['sessionStorage', session], ['localStorage', local]]) {
      Object.defineProperty(globalThis, key, { configurable: true, value: { removeItem: k => list.push(k) } })
    }
    resetLocalSession()
    assert.deepEqual(session, ['hutao.prefer-ai', 'hutao.chat-voice', 'hutao.round.ghost', 'hutao.round.blossom'])
    assert.deepEqual(local, ['hutao.cottage.tales'])
  } finally {
    for (const [i, key] of ['sessionStorage', 'localStorage'].entries()) {
      if (old[i]) Object.defineProperty(globalThis, key, old[i])
      else delete globalThis[key]
    }
  }
})
