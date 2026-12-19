import type { Atmosphere } from './api'

export const modes = ['paper', 'candle', 'auto'] as const
export type ReadingMode = typeof modes[number]
export type Light = Exclude<ReadingMode, 'auto'>
export const readingKey = 'petals.reading'
export function readingMode(value: unknown): ReadingMode {
  return value === 'candle' || value === 'auto' ? value : 'paper'
}

export function lightFor(mode: ReadingMode, period?: Atmosphere['period'], fallback: Light = 'paper'): Light {
  if (mode !== 'auto') return mode
  if (!period) return fallback
  return period === 'evening' || period === 'late' ? 'candle' : 'paper'
}

export function readLighting() {
  try {
    const mode = readingMode(localStorage.getItem(readingKey))
    const last = localStorage.getItem(readingKey + '.last')
    return { mode, light: lightFor(mode, undefined, last === 'candle' ? 'candle' : 'paper') }
  } catch {
    return { mode: 'paper', light: 'paper' } as const
  }
}

export function applyLight(light: Light) {
  document.documentElement.dataset.light = light
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light === 'candle' ? '#261b20' : '#fbf5eb')
}
