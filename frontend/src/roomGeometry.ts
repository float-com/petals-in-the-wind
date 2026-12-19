import type { FurnitureCode } from './expansion'

type Point = { x: number; y: number }
type FurniturePosition = Point & { code: FurnitureCode; flipped?: boolean }
export type Obstacle = { left: number; right: number; top: number; bottom: number }

export const floorBounds = { left: 6, right: 94, top: 63, bottom: 94 }
// The short landscape nook is the widest stage. Reserve the upper wall
// through 34% for the two rails and displays, even at the back of the floor.
export const widestRoom = 1.85
export const tallPieces = {
  plum_screen: { width: 20, height: 137 },
  bookshelf: { width: 18, height: 107 },
}
export function tallWidth(code: FurnitureCode, y: number) {
  if (code !== 'plum_screen' && code !== 'bookshelf') return undefined
  const { width, height } = tallPieces[code]
  return Math.min(width, (y - 34) * 100 / (height * widestRoom))
}

const footprints: Partial<Record<FurnitureCode, readonly [number, number]>> = {
  wooden_table: [7, 4], plum_bonsai: [4, 3], bookshelf: [7, 3],
  bed: [11, 5], chair: [5, 4], tea_table: [6, 4],
  plum_screen: [9, 3],
  goldfish_bowl: [5, 3],
  music_box: [5, 3],
  incense_burner: [4, 3],
  plum_cushion: [5, 2],
  ink_stand: [8, 3],
  snack_cabinet: [6, 3],
}

export function obstacle(item: FurniturePosition): Obstacle | undefined {
  const size = footprints[item.code]
  if (!size) return undefined
  const [halfWidth, halfDepth] = size
  return { left: item.x - halfWidth, right: item.x + halfWidth, top: item.y - halfDepth, bottom: item.y + halfDepth }
}

export function furnitureOverlaps(a: FurniturePosition, b: FurniturePosition): boolean {
  if ((a.code === 'red_lantern' && b.code === 'wind_chime') ||
      (b.code === 'red_lantern' && a.code === 'wind_chime')) return Math.abs(a.x - b.x) < 11
  const first = obstacle(a)
  const second = obstacle(b)
  return !!first && !!second && first.left < second.right && first.right > second.left &&
    first.top < second.bottom && first.bottom > second.top
}

function insideFloor({ x, y }: Point): Point {
  return {
    x: Math.max(floorBounds.left, Math.min(floorBounds.right, x)),
    y: Math.max(floorBounds.top, Math.min(floorBounds.bottom, y)),
  }
}

export function approach(item: FurniturePosition): Point {
  const blocked = obstacle(item)
  if (!blocked) {
    if (item.code === 'red_lantern' || item.code === 'wind_chime') return insideFloor({ x: item.x, y: 72 })
    return insideFloor({ x: item.x, y: item.y - 6 })
  }
  if (['plum_bonsai', 'goldfish_bowl', 'snack_cabinet', 'plum_screen', 'music_box', 'incense_burner'].includes(item.code)) {
    // Keep the can and spout between her hands and the pot, instead of standing on it.
    return insideFloor({ x: item.x + (item.x > 50 ? -10 : 10), y: item.y + 1 })
  }
  if (item.code !== 'bed' && blocked.bottom + 1 <= floorBounds.bottom) return { x: item.x, y: blocked.bottom + 1 }
  const side = item.flipped ? 1 : -1
  const extent = (blocked.right - blocked.left) / 2 + 1
  const near = item.x + side * extent
  const far = item.x - side * extent
  if (near >= floorBounds.left && near <= floorBounds.right) return insideFloor({ x: near, y: item.y })
  return insideFloor({ x: far, y: item.y })
}

export function dock(item: FurniturePosition): Point {
  if (item.code === 'bed') return insideFloor({ x: item.x + (item.flipped ? 4 : -4), y: item.y - 1 })
  if (item.code === 'chair' || item.code === 'plum_cushion') return insideFloor({ x: item.x, y: item.y - 1 })
  if (item.code === 'wooden_table' || item.code === 'tea_table' || item.code === 'ink_stand') return insideFloor({ x: item.x, y: item.y - 3 })
  return approach(item)
}
