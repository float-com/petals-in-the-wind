// Optional Chromium measurement. Source maps live only in an isolated preview build.
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodedMappings, TraceMap } from '@jridgewell/trace-mapping'

const project = fileURLToPath(new URL('../src/', import.meta.url))

// V8 gives nested ranges in UTF-16 offsets. The narrowest block wins within a
// single execution. Combine revisits afterwards so a miss cannot erase a hit.
export function executed(length, functions) {
  const hits = new Uint8Array(length)
  const ranges = functions.flatMap(item => item.ranges)
    .sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset)
  for (const { startOffset, endOffset, count } of ranges) hits.fill(Number(count > 0), startOffset, endOffset)
  return hits
}

export class BrowserCoverage {
  #chunks = new Map()
  #sources = new Map()

  constructor(directory) {
    const assets = path.join(directory, 'assets')
    for (const file of readdirSync(assets).filter(name => name.endsWith('.js.map'))) {
      const map = new TraceMap(readFileSync(path.join(assets, file), 'utf8'))
      const js = file.slice(0, -4)
      const code = readFileSync(path.join(assets, js), 'utf8')
      const lines = code.split('\n')
      const positions = []
      let start = 0
      const sources = map.sources.map(source => {
        const name = path.relative(project, path.resolve(assets, source)).replaceAll('\\', '/')
        if (name.startsWith('../') || path.isAbsolute(name) || !/\.tsx?$/.test(name)) return
        if (!this.#sources.has(name)) this.#sources.set(name, new Map())
        return this.#sources.get(name)
      })
      for (const [line, segments] of decodedMappings(map).entries()) {
        for (const [column, index, original] of segments) {
          const source = sources[index]
          if (!source) continue
          if (!source.has(original)) source.set(original, false)
          positions.push({ offset: start + column, source, original })
        }
        start += lines[line].length + 1
      }
      if (positions.length) this.#chunks.set(js, { positions, code })
    }
    if (!this.#chunks.size) throw new Error('Missing application source maps')
  }

  async start(page) {
    await page.coverage.startJSCoverage()
  }

  async collect(page) {
    for (const { url, source, functions } of await page.coverage.stopJSCoverage()) {
      if (!url.startsWith(process.env.E2E_ORIGIN + '/assets/')) continue
      const chunk = this.#chunks.get(path.basename(new URL(url).pathname))
      if (!chunk) continue
      if (source !== undefined && source !== chunk.code) throw new Error('Script and source map build differ')
      const hits = executed(chunk.code.length, functions)
      for (const position of chunk.positions) {
        if (hits[position.offset]) position.source.set(position.original, true)
      }
    }
  }

  report(required = []) {
    const results = []
    let total = 0
    let hits = 0
    for (const [name, lines] of this.#sources) {
      const covered = [...lines.values()].filter(Boolean).length
      if (!lines.size) continue
      results.push({ name, covered, total: lines.size, missing: lines.size - covered })
      total += lines.size
      hits += covered
    }
    if (!hits) throw new Error('No JavaScript hits from this build')
    for (const name of required) {
      const file = results.find(result => result.name === name)
      if (!file?.covered) throw new Error('Missing browser coverage for ' + name)
      console.log('  ' + name, file.covered + '/' + file.total)
    }
    for (const row of results.sort((a, b) => b.missing - a.missing).slice(0, 12)) {
      console.log('  ' + row.name, row.covered + '/' + row.total)
    }
    console.log('Chromium · mapped TS/TSX lines', hits + '/' + total,
      (100 * hits / total).toFixed(2) + '%', results.length, 'files')
  }
}
