import type { Photo } from './albumFiles'

export const sides = ['left', 'right'] as const
export type Side = typeof sides[number]
export type Rail = 'sides' | 'beam'
export type Wall = Record<Side, Photo | null> & { rail: Rail; revision: number }
export const frameWidth = 13.2

// At the widest cottage ratio (770 / 433) the bookcase reaches 33.75%.
// Both hooks end above it. Only the lantern crosses that line, and the
// two hooks on each side are farther apart than two collision radii.
export function hook(side: Side, rail: Rail, lantern?: { x: number; y: number }) {
  const place = (row: Rail) => {
    const [x, y] = row === 'beam' ? [35.7, 1.35] : [8.7, 18.45]
    return { x: side === 'left' ? x : 100 - x, y, row }
  }
  const first = place(rail)
  const overlap = lantern && Math.abs(first.x - lantern.x) < 13.3 &&
    lantern.y - 24.1 < first.y + 14.4
  return overlap ? place(rail === 'beam' ? 'sides' : 'beam') : first
}

export function arrange(wall: Wall, change: Rail | { side: Side; photo: Photo | null }) {
  const next = { left: wall.left?.id ?? null, right: wall.right?.id ?? null, rail: wall.rail, revision: wall.revision }
  if (typeof change === 'string') return { ...next, rail: change }
  const other = change.side === 'left' ? 'right' : 'left'
  if (change.photo && next[other] === change.photo.id) next[other] = next[change.side]
  next[change.side] = change.photo?.id ?? null
  return next
}
