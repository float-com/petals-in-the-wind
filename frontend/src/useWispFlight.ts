import { useEffect, useState, type CSSProperties } from 'react'
import type { Cue, Furnishing } from './lifeScene'
import type { Point } from './floorPath'

type Route = NonNullable<Cue['wisp']>
const flights: Route[] = ['follow', 'hide', 'table', 'orbit', 'peek']

export function useWispFlight(actor: Point, furniture: Furnishing[], active: boolean, cue?: Cue) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!active || cue?.wisp) return
    const clock = window.setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]')) {
        setIndex(i => (i + 1 + Math.floor(Math.random() * 3)) % flights.length)
      }
    }, 6300)
    return () => window.clearInterval(clock)
  }, [active, cue?.wisp])

  const route: Route = cue?.wisp ?? (active ? flights[index] : 'follow')
  const table = furniture.find(f => f.code === cue?.furniture && (f.code.endsWith('table') || f.code === 'ink_stand')) ??
    furniture.find(f => f.code.endsWith('table'))
  const cover = furniture.find(f => f.code === 'bookshelf') ?? furniture.find(f => f.code === 'bed')
  const side = actor.x > 69 ? -1 : 1
  let x = actor.x + side * 11, y = actor.y - 20, zIndex = 989
  const bowl = cue?.furniture === 'goldfish_bowl' && furniture.find(f => f.code === 'goldfish_bowl')
  if (bowl) {
    x = bowl.x + (bowl.x > actor.x ? 2 : -2)
    y = bowl.y - 21
  } else if (route === 'table' && table) {
    // The actor sits at the centre of the tea table. Leave her face and cup visible.
    x = table.x + (cue?.tea ? side * 12 : 3)
    y = table.y - (table.code === 'tea_table' ? 15 : 19)
  } else if (route === 'hide' && cover) {
    x = cover.x + (cover.x > 50 ? -1 : 1) * (cover.code === 'bed' ? 11 : 7)
    y = cover.y - 13
    zIndex = cover.y * 10 - 2
  } else if (route === 'peek') {
    x = actor.x + side * (cue?.tea ? 9 : 5)
    y = actor.y - 10
  } else if (route === 'orbit') {
    x = actor.x
    y = actor.y - 17
  }
  const style: CSSProperties = {
    left: Math.max(6, Math.min(94, x)) + '%', top: Math.max(24, Math.min(85, y)) + '%',
    zIndex, animationName: route === 'orbit' ? 'wisp-circle' : 'none',
  }
  return style
}
