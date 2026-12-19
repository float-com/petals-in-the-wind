import type { BackgroundId, Character, OutfitId } from './api'
import type { Greeting, LifeStatus, Memory, Reply } from './companion'
import type { FurnitureCode } from './expansion'
import type { RoomAction } from './roomActions'
import type { Invitation } from './roomInvites'
import type { TeaBeat } from './firstTea'
import type { PromiseKind } from './promiseCopy'
import { duetAt, duetScript, type Duet } from './furnitureDuets.ts'

import { furnitureLine } from './furnitureLines.ts'
import { approach } from './roomGeometry.ts'

type Place = { x: number; y: number }
export type Furnishing = Place & { code: FurnitureCode; flipped?: boolean }
export type Cue = {
  ms: number
  action?: RoomAction
  group?: string
  memory?: Memory
  delta?: number
  point?: Place
  initial?: boolean
  ask?: boolean
  tea?: TeaBeat
  invitation?: Invitation
  flipped?: boolean
  savedCake?: boolean
  promiseScene?: PromiseKind
  duet?: Duet
  lampLit?: boolean
  furniture?: FurnitureCode
  furnitureIntro?: boolean
  line?: [string, string]
  title?: [string, string]
  wisp?: 'follow' | 'peek' | 'orbit' | 'hide' | 'table'
  carry?: boolean
}
export type RoomContext = {
  outfit: OutfitId
  scene: BackgroundId
  atmosphere: Character['atmosphere']
  stats: Pick<Character, 'hunger' | 'mood' | 'energy'> & { intimacy?: number }
  furniture: Furnishing[]
  status: LifeStatus
  poses: RoomAction[]
  justStudied?: boolean
  framed?: boolean
  flowerTable?: 'wooden_table' | 'tea_table'
  ghostLevel?: number
}

const focus = { x: 50, y: 91 }
export const nearFurniture = approach
function bed(ctx: RoomContext): Place {
  const rug = ctx.furniture.find(f => f.code === 'rug')
  return rug ? nearFurniture(rug) : { x: 36, y: 86 }
}

function windowCue(ctx: RoomContext, group?: string): Cue {
  return { action: 'window', point: { x: 50, y: 65 }, flipped: ctx.scene === 'greenhouse', group, ms: 12500 }
}

function memoryCue(status: LifeStatus, roll: number): Pick<Cue, 'group' | 'memory'> | undefined {
  const pool = status.memories.filter(m => ['gift', 'food', 'outfit', 'outing', 'story', 'letter'].includes(m.kind)
    && m.label && !m.key.endsWith('secret') && (m.kind !== 'outfit' || m.count > 1))
  if (!pool.length) return
  const memory = pool[Math.floor(roll * pool.length)]
  return { memory, group: 'memory_' + (memory.kind === 'letter' ? 'story' : memory.kind) }
}

function promiseScript(ctx: RoomContext, kind: PromiseKind): Cue[] {
  const table = ctx.furniture.find(item => item.code === 'wooden_table')
  const rainy = ctx.atmosphere.weather === 'rain'
  switch (kind) {
    case 'cake':
      return [
        { action: 'reach', wisp: 'peek', ms: 3600, furniture: table?.code,
          point: table ? nearFurniture(table) : focus, savedCake: !!table,
          promiseScene: table ? undefined : kind,
          line: ['说好的梅花糕，连花瓣尖儿都没碰！', 'Your plum cake, as promised. Every petal intact!'] },
        { action: 'sip', wisp: 'follow', point: focus, ms: 4100, promiseScene: kind,
          line: ['咔嚓！有两朵花的那半块归你。', 'Snap! The half with two blossoms is yours.'] },
      ]
    case 'rain':
      return [
        { action: 'window', flipped: ctx.scene === 'greenhouse', point: { x: 58, y: 83 },
          promiseScene: kind, ms: 4100, wisp: 'follow',
          line: rainy ? ['来听雨啦。你听，檐角先响了一声。', 'Time for our rain duet. The eaves go first.'] :
            ['没下雨？听我用杯盖敲一场！', 'No rain? I’ll tap some out on my teacup!'] },
        { action: rainy ? 'sit' : 'sip', wisp: 'orbit', ms: 4100, promiseScene: kind,
          line: ['滴答，滴答。咱俩听到同一滴了。', 'Pitter, patter. We both heard that drop!'] },
      ]
    case 'walk':
      return [
        { action: 'tiptoe', point: { x: 71, y: 83 }, wisp: 'follow', ms: 3800, promiseScene: kind,
          line: ['走，拐过这盏灯，就是吃虎岩！', 'This way! Chihu Rock is just past that lantern.'] },
        { action: 'glance', point: { x: 47, y: 91 }, flipped: true, wisp: 'peek',
          ms: 4300, promiseScene: kind,
          line: ['才走了半条街，你就闻到糖葫芦啦？', 'Half a block in and you’ve sniffed out the candied fruit!'] },
      ]
    case 'poem':
      return [
        { action: 'write', wisp: 'peek', point: { x: 59, y: 84 }, ms: 4100, promiseScene: kind,
          line: ['你那句「风吹一树梅」，我记着呢。', 'I remember your line. “A gust shakes petals free.”'] },
        { action: 'read', wisp: 'follow', ms: 4400, promiseScene: kind,
          line: ['我对「花落故人归」。正好押韵！', '“And brings you home to me.” A perfect rhyme!'] },
      ]
  }
}

export function greetingScript(ctx: RoomContext, greeting: Greeting, random = Math.random): Cue[] {
  const { kind, minutes_away, delta_minutes, promise } = greeting
  const { period, weather } = ctx.atmosphere
  if (kind === 'short') return [
    { action: 'welcome', group: 'short', ms: 3600 },
    ...(promise ? promiseScript(ctx, promise) : []),
  ]
  const late = period === 'late'
  const rainy = late && weather === 'rain' && minutes_away >= 180
  const full = ['scene', 'miss', 'reunion'].includes(kind) || rainy
  const cues: Cue[] = []
  if (late || (full && ctx.stats.energy < 30)) {
    cues.push({ action: 'doze', point: bed(ctx), initial: true, ms: 2100 }, { action: 'wake', ms: 1650 })
  } else if (full) {
    const desk = ctx.furniture.find(f => f.code === 'wooden_table')
    cues.push(desk
      ? { action: 'write', furniture: desk.code, point: nearFurniture(desk), initial: true, ms: 1800 }
      : { ...windowCue(ctx), initial: true, ms: 1800 })
  }
  cues.push({ action: 'welcome', point: focus, group: rainy ? 'rainWelcome' : kind, ms: 3550 })
  if (kind === 'first') return cues
  const recall = memoryCue(ctx.status, random())
  if (promise) {
    cues.push(...promiseScript(ctx, promise))
  } else if (delta_minutes != null && Math.abs(delta_minutes) >= 15 && full) {
    cues.push({ group: 'time', delta: delta_minutes, ms: 3650 })
  } else if (rainy) {
    cues.push({ group: 'rainListen', ms: 3300 })
  } else if (recall) {
    cues.push({ ...recall, ms: 4050 })
  }
  const cake = !promise && ctx.furniture.some(f => f.code === 'wooden_table') &&
    ctx.status.memories.some(m => ['food','cook'].includes(m.kind) && m.key.endsWith('plum_cake'))
  const ask = full || random() < .35
  cues.push({
    group: rainy && !promise ? cake ? 'rainCake' : 'rainChair' : 'stage' + ctx.status.stage,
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

export const stationActivity: Record<FurnitureCode, string> = {
  plum_screen: 'screen',
  goldfish_bowl: 'fish',
  music_box: 'music',
  incense_burner: 'incense',
  plum_cushion: 'cushion',
  ink_stand: 'poem',
  wind_chime: 'chime',
  snack_cabinet: 'snack',
  rug: 'nap', bed: 'sleep', bookshelf: 'read', wooden_table: 'write',
  red_lantern: 'lamp', plum_bonsai: 'plum', chair: 'sit', tea_table: 'tea',
}

export function rememberActivity(recent: string[], name: string) {
  return [name, ...recent.filter(item => item !== name)].slice(0, 3)
}

export function chooseActivity(ctx: RoomContext, previous: string | string[], random = Math.random) {
  const { stats, furniture, atmosphere, poses, status } = ctx
  const recent = typeof previous === 'string' ? [previous] : previous.slice(0, 3)
  const candidates: { name: string; weight: number; cue: Cue }[] = []
  const night = atmosphere.period === 'late'
  function family(name: string) {
    if (name === 'nap' || name === 'sleep' || (night && name === 'clock')) return 'rest'
    if (name === 'quiet' || name === 'window') return 'look'
    if (name === 'read' || name === 'write') return 'books'
    return name
  }
  const previousFamily = family(recent[0])
  function add(name: string, weight: number, cue: Cue) {
    if (!recent.includes(name) && family(name) !== previousFamily) candidates.push({ name, weight, cue })
  }
  const { weather, period } = atmosphere
  const location = { x: 10 + random() * 80, y: 64 + random() * 29 }
  if ((stats.energy < 30 || night) && !furniture.some(f => f.code === 'bed' || f.code === 'rug')) add('nap', 10, { action: 'doze', group: stats.energy < 30 ? 'tired' : 'nap', ms: 15000, point: bed(ctx) })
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
      case 'plum_screen': add('screen', 3, { action: 'reach', point, ms: 4800 }); break
      case 'goldfish_bowl': add('fish', period === 'morning' ? 8 : 4, { action: 'reach', point, ms: 4800 }); break
      case 'music_box': add('music', stats.mood < 40 ? 8 : 3, { action: 'reach', point, ms: 4800 }); break
      case 'incense_burner': add('incense', night ? 8 : 3, { action: 'sit', point, ms: 4800 }); break
      case 'plum_cushion': add('cushion', weather === 'rain' ? 14 : 4, { action: 'sit', point, ms: 4800 }); break
      case 'ink_stand': add('poem', period === 'evening' ? 7 : 4, { action: 'reach', point, ms: 4800 }); break
      case 'wind_chime': add('chime', weather === 'rain' ? 8 : 3, { action: 'tiptoe', point, ms: 4800 }); break
      case 'snack_cabinet': add('snack', stats.hunger < 35 ? 28 : 2, { action: 'tiptoe', point, ms: 4800 }); break
      case 'bookshelf': add('read', 5, { action: 'read', group: 'read', point, ms: 14000 }); break
      case 'wooden_table': add('write', period === 'evening' ? 8 : 5, { action: 'write', group: 'write', point, ms: 13000 }); break
      case 'plum_bonsai': add('plum', period === 'morning' ? 8 : 4, { group: 'plum', action: 'window', point, flipped: item.x > point.x, ms: 8000 }); break
      case 'red_lantern': add('lamp', period === 'evening' ? 9 : night ? 6 : 3, { group: 'lamp', action: 'window', point, flipped: item.x > point.x, ms: 7800 }); break
      case 'rug': add('nap', stats.energy < 30 ? 14 : period === 'afternoon' ? 7 : 4,
        { group: stats.energy < 30 ? 'tired' : 'nap', action: 'doze', point, ms: 12500 }); break
      case 'bed': add('sleep', stats.energy < 30 ? 30 : night ? 18 : 2,
        { group: stats.energy < 30 ? 'tired' : night ? 'late' : 'nap', action: 'lie', point, ms: 18000 }); break
      case 'chair': add('sit', 6, { group: 'quiet', action: 'sit', point, ms: 3900 }); break
      case 'tea_table': add('tea', period === 'afternoon' ? 10 : 4,
        { group: period, action: 'sip', point, ms: 4200 }); break
    }
  }
  // The four permanent activities have distinct families. At most three are
  // excluded by the previous family and two other recent activities.
  let pick = random() * candidates.reduce((sum, item) => sum + item.weight, 0)
  let index = 0
  while (index < candidates.length - 1 && pick >= candidates[index].weight) {
    pick -= candidates[index].weight
    index++
  }
  return candidates[index]
}

export function furnitureScript(item: Furnishing, ctx: RoomContext, manual = false): Cue[] {
  const beats = stationScript(item, ctx, manual)
  beats[0].furnitureIntro = manual
  beats[1].line = furnitureLine(item.code, ctx.atmosphere.period, ctx.stats.mood)
  return beats
}

function stationScript(item: Furnishing, ctx: RoomContext, manual: boolean): Cue[] {
  function at(target: Furnishing, action: RoomAction, ms: number, wisp?: Cue['wisp']): Cue {
    return { action, ms, point: approach(target), furniture: target.code, flipped: target.flipped, wisp }
  }
  const use = (action: RoomAction, ms: number, wisp?: Cue['wisp']) => at(item, action, ms, wisp)
  const chair = ctx.furniture.find(f => f.code === 'chair')
  const leave = { action: 'rise', ms: 1050 } as const
  switch (item.code) {
    case 'plum_screen': return [use('reach', 1450, 'follow'), use('glance', manual ? 3700 : 6700, 'peek'), leave]
    case 'goldfish_bowl': return [use('reach', 1450, 'follow'), use('glance', manual ? 3700 : 6700, 'orbit'), leave]
    case 'music_box': return [use('reach', 1450, 'follow'), use('swing', manual ? 3700 : 6700, 'orbit'), leave]
    case 'incense_burner': return [use('sit', 1450, 'follow'), use('sit', manual ? 3700 : 6700, 'follow'), leave]
    case 'plum_cushion': return [use('sit', 1450, 'follow'), use('sit', manual ? 3700 : 6700, 'follow'), ...(ctx.atmosphere.weather === 'rain' ? [{ ...use('window', 3800), line: ['雨点一声，屋檐应一声。', 'Raindrops call. The eaves reply.'] as [string, string] }] : []), leave]
    case 'ink_stand': return [use('reach', 1450, 'follow'), use('write', manual ? 3700 : 6700, 'table'), leave]
    case 'wind_chime': return [use('tiptoe', 1450, 'follow'), use('window', manual ? 3700 : 6700, 'orbit'), leave]
    case 'snack_cabinet': return [use('tiptoe', 1450, 'follow'), use('glance', manual ? 3700 : 6700, 'peek'), leave]
    case 'bookshelf': return [
      use('reach', 1550, 'hide'),
      { ...at(chair ?? item, 'read', manual ? 4100 : 10500, 'peek'), carry: !!chair },
      { ...use('reach', 1500, 'follow'), carry: !!chair }, leave,
    ]
    case 'wooden_table': return [use('sit', 1350), use('write', manual ? 3600 : 8100, 'table'),
      { ...use('glance', 2400, 'peek'), savedCake: ctx.status.memories.some(m =>
        ['food', 'cook'].includes(m.kind) && m.key.endsWith('plum_cake')) },
      ...(ctx.atmosphere.period === 'afternoon' ? [use('lie', 4500, 'follow')] : []), leave]
    case 'red_lantern': return [use('tiptoe', 2050), use('window', 3400, 'orbit'), use('reach', 1800), leave]
    case 'plum_bonsai': return [use('water', 3400, 'follow'), use('glance', 2500, 'peek'), use('tiptoe', 1500), leave]
    case 'rug': return [use('sit', 2700, 'orbit'), use('doze', manual ? 5000 : 12500), use('wake', 1900), leave]
    case 'bed': return [use('sit', 1500, 'follow'), use('lie', manual ? 5600 : 18000), use('wake', 2300), leave]
    case 'chair': return [use('sit', 2000, 'follow'), use('swing', 3900, 'orbit'), use('glance', 2100), leave]
    case 'tea_table': return [use('reach', 1700, 'table'), use('sip', 4200, 'peek'), use('sit', 2400, 'table'), leave]
  }
}

export function activityScript(ctx: RoomContext, activity: ReturnType<typeof chooseActivity>): Cue[] {
  const { name, cue } = activity
  const item = ctx.furniture.find(f => stationActivity[f.code] === name)
  if (item) {
    const duet = duetAt(item.code, ctx)
    if (duet) return duetScript(duet, ctx)
    const steps = furnitureScript(item, ctx)
    if (name === 'tea' || name === 'sit') {
      steps[0].line = name === 'tea' ? ['吹一吹，小心烫。', 'Give it a little puff. It’s hot!'] :
        ['脚尖离地，烦恼也离地。', 'Feet off the floor, worries out the door.']
    } else steps[0].group = cue.group
    return steps
  }
  const glance: Cue = { action: 'glance', ms: 1700, wisp: 'follow' }
  switch (name) {
    case 'clock': {
      const bed = ctx.furniture.find(f => f.code === 'bed')
      if (ctx.atmosphere.period !== 'morning') return [glance, cue]
      return [{ ...cue, point: bed && approach(bed), furniture: bed?.code, action: 'wake' },
        { action: 'reach', furniture: bed?.code, ms: 1800 }, windowCue(ctx)]
    }
    case 'window': return [cue, { action: 'tiptoe', ms: 2400, wisp: 'peek' }, glance]
    case 'quiet': return [{ ...cue, action: 'sit', point: { x: 84, y: 89 }, wisp: 'peek' }, glance]
    case 'hungry': return [{ ...glance, point: { x: 22, y: 80 }, wisp: 'hide' }, { ...cue, action: 'welcome' }]
    case 'nap': return [cue, { action: 'wake', ms: 2100 }]
    case 'walk': return [{ ...cue, action: 'glance', wisp: 'orbit' }, { action: 'tiptoe', ms: 1900 }]
    default: return [glance, { ...cue, wisp: 'follow' }]
  }
}
