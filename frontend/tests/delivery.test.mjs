import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

test('web portraits retain the original canvas and reduce transfer size', () => {
  const originals = new URL('../../archive/art-originals/assets/hutao/', import.meta.url)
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

test('originals are archived outside the published game', () => {
  for (const folder of ['art', 'assets/hutao']) {
    const dir = new URL('../public/' + folder + '/', import.meta.url)
    assert.equal(readdirSync(dir).some(name => /\.(png|svg)$/.test(name)), false)
    const archive = new URL('../../archive/art-originals/' + folder + '/', import.meta.url)
    assert.equal(readdirSync(archive).filter(name => name.endsWith('.png')).length, folder === 'art' ? 8 : 11)
  }
})

test('the web image copies shared dialogue and seasonal dates into the build stage', () => {
  const docker = new URL('../../deploy/web.Dockerfile', import.meta.url)
  const sources = readFileSync(new URL(docker.href + '.dockerignore'), 'utf8')
  const recipe = readFileSync(docker, 'utf8')
  for (const name of ['hutao_lines_2.json', 'season_calendar.json']) {
    assert.ok(sources.includes('!backend/app/data/' + name))
    assert.ok(recipe.includes('COPY backend/app/data/' + name + ' ../backend/app/data/'))
  }
})
