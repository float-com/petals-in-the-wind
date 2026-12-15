import { floorBounds, obstacle } from './roomGeometry.ts'
import type { Obstacle } from './roomGeometry.ts'
import type { Furnishing } from './lifeScene'

export type Point = { x: number; y: number }
const { left, right, top, bottom } = floorBounds
const columns = right - left + 1
const index = ({ x, y }: Point) => (y - top) * columns + x - left
const point = (i: number) => ({ x: left + i % columns, y: top + Math.floor(i / columns) })
const distance = (a: Point, b: Point) => Math.hypot((a.x - b.x) * 1.75, a.y - b.y)

// Slab intersection also catches diagonal corner cuts between adjacent grid points.
export function clearSegment(a: Point, b: Point, blocks: Obstacle[]) {
  return !blocks.some(box => {
    let near = 0, far = 1
    for (const [start, end, lo, hi] of [
      [a.x, b.x, box.left, box.right], [a.y, b.y, box.top, box.bottom],
    ]) {
      if (start === end) {
        if (start < lo || start > hi) return false
        continue
      }
      const first = (lo - start) / (end - start)
      const second = (hi - start) / (end - start)
      near = Math.max(near, Math.min(first, second))
      far = Math.min(far, Math.max(first, second))
      if (near > far) return false
    }
    return true
  })
}

export function floorMap(items: Furnishing[]) {
  const blocks = items.map(obstacle).filter((r): r is Obstacle => !!r)
  const cells = Array.from({ length: columns * (bottom - top + 1) }, (_, i) => point(i))
  const valid = cells.map(p => clearSegment(p, p, blocks))
  function nearest(goal: Point) {
    let result = -1, best = Infinity
    for (let i = 0; i < cells.length; i++) {
      if (!valid[i]) continue
      const cost = distance(goal, cells[i])
      if (cost < best) { best = cost; result = i }
    }
    return cells[result]
  }
  // A* with a Euclidean heuristic. An unreachable destination falls back to
  // the nearest point in the actor's connected component, even in an old save.
  function route(from: Point, target: Point): Point[] {
    const origin = nearest(from), goal = nearest(target)
    if (!origin || !goal) return []
    const start = index(origin), end = index(goal)
    const g = new Float64Array(cells.length).fill(Infinity)
    const f = new Float64Array(cells.length)
    const parent = new Int32Array(cells.length).fill(-1)
    g[start] = 0
    const open = new Set([start])
    let best = start
    while (open.size) {
      let i = -1
      for (const candidate of open) if (i === -1 || f[candidate] < f[i]) i = candidate
      open.delete(i)
      const p = cells[i]
      if (distance(p, goal) < distance(cells[best], goal)) best = i
      if (i === end) break
      for (let y = p.y - 1; y <= p.y + 1; y++) {
        for (let x = p.x - 1; x <= p.x + 1; x++) {
          if (x < left || x > right || y < top || y > bottom) continue
          const j = index({ x, y })
          if (!valid[j]) continue
          const cost = g[i] + distance(p, cells[j])
          if (cost >= g[j] || !clearSegment(p, cells[j], blocks)) continue
          parent[j] = i
          g[j] = cost
          f[j] = cost + distance(cells[j], goal)
          open.add(j)
        }
      }
    }
    const path: Point[] = []
    for (let i = best; i !== -1; i = parent[i]) path.push(cells[i])
    // Reduce the staircase to straight, collision-free runs. Test the actual
    // fractional foot position too when an in-flight walk is redirected.
    const waypoints: Point[] = []
    let cursor = from
    while (path.length) {
      let j = path.findIndex(p => clearSegment(cursor, p, blocks))
      if (j === -1) j = path.length - 1
      cursor = path[j]
      waypoints.push(cursor)
      path.length = j
    }
    return waypoints
  }
  return { route, nearest, blocks }
}
