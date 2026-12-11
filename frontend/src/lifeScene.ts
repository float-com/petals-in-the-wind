import type { BackgroundId, Character, OutfitId } from './api'
import type { Greeting, LifeStatus, Memory, Reply } from './companion'
import type { FurnitureCode } from './expansion'
import type { RoomAction } from './roomActions'

type Place = { x: number; y: number }
export type Furnishing = Place & { code: FurnitureCode }
export type Cue = {
  ms: number
  action?: RoomAction
  group?: string
  memory?: Memory
  delta?: number
  point?: Place
  initial?: boolean
  ask?: boolean
  flipped?: boolean
  savedCake?: boolean
}
export type RoomContext = {
  outfit: OutfitId
  scene: BackgroundId
  atmosphere: Character['atmosphere']
  stats: Pick<Character, 'hunger' | 'mood' | 'energy'>
  furniture: Furnishing[]
  status: LifeStatus
  poses: RoomAction[]
}

const windows = {
  hall: { x: 61, y: 73 }, cyber: { x: 64, y: 73 }, greenhouse: { x: 38, y: 74 },
}
const focus = { x: 50, y: 91 }
export function nearFurniture(item: Furnishing): Place {
  if (item.code === 'rug') return { x: item.x, y: item.y - 5 }
  return { x: item.x + (item.x > 50 ? -15 : 15), y: Math.max(80, item.y) }
}
function bed(ctx: RoomContext): Place {
  const rug = ctx.furniture.find(f => f.code === 'rug')
  return rug ? nearFurniture(rug) : { x: 36, y: 86 }
}

function windowCue(ctx: RoomContext, group?: string): Cue {
  return { action: 'window', point: windows[ctx.scene], flipped: ctx.scene === 'greenhouse', group, ms: 12500 }
}

function memoryCue(status: LifeStatus, roll: number): Pick<Cue, 'group' | 'memory'> | undefined {
  const pool = status.memories.filter(m => ['gift', 'food', 'outfit', 'outing', 'story', 'letter'].includes(m.kind)
    && m.label && !m.key.endsWith('secret') && (m.kind !== 'outfit' || m.count > 1))
  if (!pool.length) return
  const memory = pool[Math.floor(roll * pool.length)]
  return { memory, group: 'memory_' + (memory.kind === 'letter' ? 'story' : memory.kind) }
}

export function greetingScript(ctx: RoomContext, greeting: Greeting, random = Math.random): Cue[] {
  const { kind, minutes_away, delta_minutes } = greeting
  const { period, weather } = ctx.atmosphere
  if (kind === 'short') return [{ action: 'welcome', group: 'short', ms: 3600 }]
  const late = period === 'late'
  const rainy = late && weather === 'rain' && minutes_away >= 180
  const full = ['scene', 'miss', 'reunion'].includes(kind) || rainy
  const cues: Cue[] = []
  if (late || (full && ctx.stats.energy < 30)) {
    cues.push({ action: 'doze', point: bed(ctx), initial: true, ms: 2100 }, { action: 'wake', ms: 1650 })
  } else if (full) {
    const desk = ctx.furniture.find(f => f.code === 'wooden_table')
    cues.push(desk
      ? { action: 'write', point: nearFurniture(desk), initial: true, ms: 1800 }
      : { ...windowCue(ctx), initial: true, ms: 1800 })
  }
  cues.push({ action: 'welcome', point: focus, group: rainy ? 'rainWelcome' : kind, ms: 3550 })
  if (kind === 'first') return cues
  const recall = memoryCue(ctx.status, random())
  if (delta_minutes != null && Math.abs(delta_minutes) >= 15 && full) {
    cues.push({ group: 'time', delta: delta_minutes, ms: 3650 })
  } else if (rainy) {
    cues.push({ group: 'rainListen', ms: 3300 })
  } else if (recall) {
    cues.push({ ...recall, ms: 4050 })
  }
  const cake = ctx.furniture.some(f => f.code === 'wooden_table') &&
    ctx.status.memories.some(m => ['food','cook'].includes(m.kind) && m.key.endsWith('plum_cake'))
  const ask = full || random() < .35
  cues.push({
    group: rainy ? cake ? 'rainCake' : 'rainChair' : 'stage' + ctx.status.stage,
    action: ctx.status.stage >= 4 ? 'welcome' : undefined,
    ask, ms: ask ? 8000 : 3450,
  })
  if (ctx.status.stage >= 4) cues.push({ action: ctx.poses[1], ms: 1750 })
  if (rainy) cues.push(windowCue(ctx))
  return rainy && cake ? cues.map(cue => ({ ...cue, savedCake: true })) : cues
}

export function replyCue(choice: Reply): Cue {
  return { group: choice, ms: 4000, action: choice === 'home' ? 'welcome' : undefined }
}

export function chooseActivity(ctx: RoomContext, previous: string, random = Math.random) {
  const { stats, furniture, atmosphere, poses, status } = ctx
  const candidates: { name: string; weight: number; cue: Cue }[] = []
  function add(name: string, weight: number, cue: Cue) {
    if (name !== previous) candidates.push({ name, weight, cue })
  }
  const { weather, period } = atmosphere
  const night = period === 'late'
  const location = { x: 20 + random() * 60, y: 76 + random() * 15 }
  if (stats.energy < 30 || night) add('nap', 10, { action: 'doze', group: stats.energy < 30 ? 'tired' : 'nap', ms: 15000, point: bed(ctx) })
  if (stats.hunger < 35) add('hungry', 15, { group: 'hungry', ms: 6200, point: focus })
  if (stats.mood < 35) add('quiet', 10, { group: 'quiet', action: 'window', ms: 8200 })
  if (stats.mood > 80 && !night) add('happy', 4, { group: 'happy', action: 'welcome', ms: 5000, point: focus })
  add('window', weather === 'rain' || weather === 'snow' ? 9 : 2, windowCue(ctx, weather))
  add('walk', 4, { group: 'walk', point: location, ms: 4300 })
  add('pose', 3, { group: 'pose', action: poses[Math.floor(random() * poses.length)], ms: 5300 })
  add('clock', 4, { group: period, action: period === 'morning' ? 'wake' : night ? 'doze' : undefined, ms: 5500 })
  const recall = memoryCue(status, random())
  if (recall && status.stage >= 3) add('recall', 4, { ...recall, ms: 7000, point: focus })
  for (const item of furniture) {
    const point = nearFurniture(item)
    switch (item.code) {
      case 'bookshelf': add('read', 5, { action: 'read', group: 'read', point, ms: 14000 }); break
      case 'wooden_table': add('write', period === 'evening' ? 8 : 5, { action: 'write', group: 'write', point, ms: 13000 }); break
      case 'plum_bonsai': add('plum', period === 'morning' ? 8 : 4, { group: 'plum', action: 'window', point, flipped: item.x > point.x, ms: 8000 }); break
      case 'red_lantern': add('lamp', night ? 6 : 3, { group: 'lamp', action: 'window', point, flipped: item.x > point.x, ms: 7800 }); break
      case 'rug': if (!night && stats.energy >= 30) add('nap', 4, { group: 'nap', action: 'doze', point, ms: 13000 }); break
    }
  }
  let pick = random() * candidates.reduce((sum, item) => sum + item.weight, 0)
  return candidates.find(item => (pick -= item.weight) < 0) ?? candidates[0]
}
