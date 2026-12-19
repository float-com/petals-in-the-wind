import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import postcss from 'postcss'

const css = name => postcss.parse(readFileSync(new URL('../src/' + name + '.css', import.meta.url), 'utf8'))

test('the page theme owns the shared palette and keyboard focus indicator', () => {
  const theme = css('styles')
  const palette = new Map()
  for (const sheet of [theme, css('shell-polish'), css('mobile-navigation'), css('story')]) {
    sheet.walkDecls(/^--(paper|ink|berry|focus|parchment)$/, decl => {
      assert.equal(palette.has(decl.prop), false, decl.prop + ' has conflicting definitions')
      assert.equal(decl.parent.selector, ':root')
      palette.set(decl.prop, decl.value)
    })
  }
  assert.equal(palette.size, 5)
  const channels = name => palette.get(name).slice(1).match(/../g).map(byte => parseInt(byte, 16) / 255)
  const luminance = name => channels(name)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0)
  for (const background of ['--paper', '--parchment']) {
    for (const ink of ['--ink', '--focus', '--berry']) {
      assert.ok((luminance(background) + .05) / (luminance(ink) + .05) >= 4.5, ink)
    }
  }
  const focus = theme.nodes.find(rule => rule.selector === ':focus-visible')
  assert.ok(focus.nodes.some(decl => decl.prop === 'outline' && decl.value.includes('var(--focus)')))
})
