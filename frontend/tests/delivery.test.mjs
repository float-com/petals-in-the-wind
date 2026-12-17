import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

test('web portraits retain the original canvas and reduce transfer size', () => {
  const originals = new URL('../public/assets/hutao/', import.meta.url)
  const names = readdirSync(originals).filter(name => name.endsWith('.png'))
  assert.ok(names.includes('hutao-portrait.png'))
  for (const name of names) {
    const png = readFileSync(new URL(name, originals))
    const webp = readFileSync(new URL('../src/art/web/' + name.replace('.png', '.webp'), import.meta.url))
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP')
    const header = webp.toString('ascii', 12, 16)
    const size = header === 'VP8X'
      ? [webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1]
      : [webp.readUInt16LE(26) & 0x3fff, webp.readUInt16LE(28) & 0x3fff]
    assert.deepEqual(size, [png.readUInt32BE(16), png.readUInt32BE(20)], name)
    if (png[25] === 6) assert.ok(header === 'VP8X' && webp[20] & 16, name)
    assert.ok(webp.length < png.length / 2, name)
  }
})
