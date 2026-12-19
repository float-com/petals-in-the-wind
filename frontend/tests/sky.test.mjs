import assert from 'node:assert/strict'
import test from 'node:test'
import { windowPainter } from '../src/windowSky.ts'
import { characterClip } from '../src/art/portraitClip.ts'
import { reactionClips } from '../src/art/reactionClips.ts'

test('portraits and reaction stickers all have distinct closed contours inside their drawing space', () => {
  const clips = [characterClip, ...Object.values(reactionClips)]
  assert.equal(new Set(clips).size, 5)
  for (const path of clips) {
    assert.match(path, /^M[MLZ\s0-9.]+Z$/)
    assert.equal(path.match(/M/g).length, path.match(/Z/g).length)
    const coords = path.match(/[\d.]+/g).map(Number)
    assert.equal(coords.length % 2, 0)
    assert.ok(coords.every(n => n >= 0 && n <= 1600))
  }
})

function canvas() {
  let depth = 0
  const log = []
  const gradient = () => ({ addColorStop(n, color) {
    assert.ok(0 <= n && n <= 1)
    assert.match(color, /^#[a-f0-9]{6}([a-f0-9]{2})?$/i)
    log.push(['color', color])
  } })
  const brush = {
    createLinearGradient: gradient, createRadialGradient: gradient,
    set globalAlpha(value) { assert.ok(0 <= value && value <= 1) },
    save() { depth++ }, restore() { assert.ok(--depth >= 0) },
    fill(path) { if (path) log.push(['cloud', path.d]) },
  }
  for (const method of ['scale', 'fillRect', 'beginPath', 'arc', 'translate', 'bezierCurveTo', 'rotate', 'moveTo', 'lineTo']) {
    brush[method] = (...args) => {
      assert.ok(args.every(Number.isFinite))
      log.push([method, ...args])
    }
  }
  return { brush, log, depth: () => depth }
}

test('all 60 window views restore canvas state and separate clouds, rays, stars and crescent', t => {
  globalThis.Path2D = class { constructor(d) { this.d = d } }
  t.after(() => { delete globalThis.Path2D })
  const anchors = new Set()
  for (const scene of ['hall', 'cyber', 'greenhouse']) {
    const colors = new Set()
    for (const period of ['morning', 'afternoon', 'evening', 'late']) {
      for (const weather of ['sun', 'cloud', 'rain', 'snow', 'petals']) {
        const { brush, log, depth } = canvas()
        const paint = windowPainter(brush, scene, { period, weather })
        colors.add(log[0][1])
        log.length = 0
        paint(0)
        assert.equal(depth(), 0)
        const ofType = type => log.filter(row => row[0] === type)
        const clouds = ['sun', 'petals'].includes(weather) ? 6 : 10
        assert.equal(ofType('cloud').length, clouds * 2)
        assert.equal(ofType('moveTo').length, period === 'morning' ? 9 : 0)
        assert.equal(ofType('bezierCurveTo').length, period === 'late' ? 1 : 0)
        const circles = ofType('arc')
        assert.ok(period === 'late' ? circles.length > 50 : circles.length === 1)
        const [sun, cloud] = ofType('translate')
        anchors.add(sun.join(','))
        const still = [...log]
        log.length = 0
        paint(0)
        assert.deepEqual(log, still)
        log.length = 0
        paint(1)
        assert.deepEqual(ofType('translate')[0], sun)
        assert.equal(ofType('translate')[1][1] - cloud[1], weather === 'rain' ? 14 : 7)
        assert.equal(depth(), 0)
      }
    }
    assert.equal(colors.size, 4)
  }
  assert.equal(anchors.size, 3)
})
