import type { FurnitureCode } from './expansion'

type Point = { x: number; y: number }
type FurniturePosition = Point & { code: FurnitureCode; flipped?: boolean }
export type Obstacle = { left: number; right: number; top: number; bottom: number }

export const floorBounds = { left: 6, right: 94, top: 63, bottom: 94 }
const footprints: Partial<Record<FurnitureCode, readonly [number, number]>> = {
  wooden_table: [7, 4], plum_bonsai: [4, 3], bookshelf: [7, 3],
  bed: [11, 5], chair: [5, 4], tea_table: [6, 4],
}

export function obstacle(item: FurniturePosition): Obstacle | undefined {
  const size = footprints[item.code]
  if (!size) return undefined
  const [halfWidth, halfDepth] = size
  return { left: item.x - halfWidth, right: item.x + halfWidth, top: item.y - halfDepth, bottom: item.y + halfDepth }
}

export function furnitureOverlaps(a: FurniturePosition, b: FurniturePosition): boolean {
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
    if (item.code === 'red_lantern') return insideFloor({ x: item.x, y: 72 })
    return insideFloor({ x: item.x, y: item.y - 6 })
  }
  if (item.code === 'plum_bonsai') {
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
  if (item.code === 'chair') return insideFloor({ x: item.x, y: item.y - 1 })
  if (item.code === 'wooden_table' || item.code === 'tea_table') return insideFloor({ x: item.x, y: item.y - 3 })
  return approach(item)
}
