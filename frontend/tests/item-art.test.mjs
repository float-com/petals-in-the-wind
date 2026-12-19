import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import pack from '../../backend/app/data/hutao_lines_2.json' with { type: 'json' }

// Render the actual TSX stickers with no DOM, browser, network or disk writes.
function art(name) {
  const file = new URL('../src/art/' + name + '.tsx', import.meta.url)
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  runInNewContext(outputText, { require: createRequire(file), exports })
  return exports
}

const { ItemArt, GardenPot } = art('ItemArt')
const { TripScene } = art('TripScene')

function checkArt(component, name, codes) {
  const drawings = codes.map(code => {
    const svg = renderToStaticMarkup(createElement(component, { [name]: code }))
    assert.match(svg, /^<svg .*aria-hidden="true"/)
    assert.doesNotMatch(svg, /<image|https?:|NaN|undefined/)
    assert.match(svg, /<path/)
    return svg
  })
  assert.equal(new Set(drawings).size, codes.length)
  return drawings
}

test('illustrated goods, homemade recipes, shifts and twelve souvenirs all have distinct artwork', () => {
  const stock = ['seed','plum','sugar','water','hawthorn','welcome','books','patrol']
  const encounters = ['granny','lost','petal','friend','windbell','heron','conch','lotus']
  for (const language of [pack.en, pack.zh]) {
    for (const code of stock) assert.ok(language.gardenUI[code])
    for (const code of encounters) assert.ok(language.tripsUI[code])
  }
  checkArt(ItemArt, 'code', [
    ...stock, ...encounters, 'spring','summer','autumn','winter','milk_tea','tanghulu','plum_cake',
    'homemade_tanghulu','homemade_plum_cake','homemade_plum_tea','homemade_snow_plum',
    'ghost_plush','parlor_lantern','plum_hairpin',
  ])
})

test('all garden stages have distinct silhouettes with bilingual labels', () => {
  const stages = ['empty', 'seed', 'sprout', 'bud', 'ripe', 'dry']
  for (const key of stages) assert.ok(pack.zh.gardenUI[key] && pack.en.gardenUI[key])
  for (const key of ['tend','watered','waterNote','alreadyWatered','stalePlot','staleCook','snow_plum','snow_plumInfo']) {
    assert.match(pack.zh.gardenUI[key], /[一-龥]/)
    assert.match(pack.en.gardenUI[key], /[A-Za-z]/)
  }
  checkArt(GardenPot, 'stage', stages)
})

test('the eight bilingual postcard locations render independent vector landscapes', () => {
  const places = ['gate','market','trail','river','inn','terraces','cliffs','pool']
  for (const key of places) assert.ok(pack.zh.tripsUI[key] && pack.en.tripsUI[key])
  for (const svg of checkArt(TripScene, 'place', places)) {
    assert.match(svg, /viewBox="0 0 680 320"/)
    assert.match(svg, /preserveAspectRatio="xMidYMid slice"/)
  }
})
