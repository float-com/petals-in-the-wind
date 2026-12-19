export const directions = ['left', 'up', 'down', 'right'] as const
export type Direction = typeof directions[number]
export interface PlumBoard {
  cells: number[]
  revision: number
  score: number
  highest: number
  coins: number
  exp: number
  state: 'playing' | 'full' | 'won' | 'limit'
  destinations: number[]
}

export type PlumRound = { round_id: string; merge: PlumBoard }

export function arrowDirection(key: string) {
  return directions.find(dir => 'arrow' + dir === key.toLowerCase())
}

export function swipeDirection(x: number, y: number): Direction | undefined {
  if (Math.max(Math.abs(x), Math.abs(y)) < 22) return
  if (Math.abs(x) > Math.abs(y) * 1.15) return x > 0 ? 'right' : 'left'
  if (Math.abs(y) > Math.abs(x) * 1.15) return y > 0 ? 'down' : 'up'
}

export function wispStage(value: number) {
  return Math.min(5, Math.max(0, Math.log2(value) - 5))
}

export function translation(source: number, destination: number) {
  const x = (source % 4 - destination % 4) * 100
  const y = (Math.floor(source / 4) - Math.floor(destination / 4)) * 100
  return 'translate(' + x + '%, ' + y + '%)'
}
