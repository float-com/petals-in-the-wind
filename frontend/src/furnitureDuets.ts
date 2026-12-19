import type { FurnitureCode } from './expansion'
import type { Cue, Furnishing, RoomContext } from './lifeScene'
import { approach } from './roomGeometry.ts'

export const duetTypes = ['tea', 'reading'] as const
export type Duet = typeof duetTypes[number]

export const pairedPieces = {
  tea: ['tea_table', 'plum_bonsai'],
  reading: ['bookshelf', 'wooden_table'],
} as const satisfies Record<Duet, readonly [FurnitureCode, FurnitureCode]>

export const duetText = {
  zh: {
    stage: '家具小剧场', tea: '品茶赏梅', reading: '点灯夜读', replay: '重演',
    hint: '把圆茶几和梅花盆栽，或小书架和木桌摆进屋里。退出装修就能在家具小剧场点播。',
  },
  en: {
    stage: 'Room scenes', tea: 'Tea by the blossoms', reading: 'Read by lamplight', replay: 'Replay',
    hint: 'Pair a tea table with a potted plum blossom, or a bookshelf with a wooden table. Leave decorating mode to play their scenes.',
  },
}

export function pairFor<T extends Pick<Furnishing, 'code'> & { placed?: boolean }>(duet: Duet, items: readonly T[]) {
  const [first, second] = pairedPieces[duet].map(code => items.find(item => item.code === code && item.placed !== false))
  return first && second ? [first, second] as const : undefined
}

export function duetAt(item: FurnitureCode, ctx: RoomContext, manual = false): Duet | undefined {
  const { period } = ctx.atmosphere
  if (item === 'tea_table' && (manual || period === 'afternoon') && pairFor('tea', ctx.furniture)) return 'tea'
  if (item === 'bookshelf' && (period === 'evening' || period === 'late') && pairFor('reading', ctx.furniture)) return 'reading'
}

// Each beat uses the live layout. Both the approach and the artwork respect a flipped piece.
export function duetScript(duet: Duet, ctx: RoomContext): Cue[] {
  const pair = pairFor(duet, ctx.furniture)
  if (!pair) return []
  const [first, second] = pair
  const title: [string, string] = duet === 'tea' ? ['梅下茶', 'Plum Tea'] : ['一灯一卷', 'Night Read']
  function at(item: Furnishing, action: Cue['action'], ms: number, wisp: Cue['wisp'], line: [string, string]): Cue {
    return {
      duet, title, line, action, ms, wisp, furniture: item.code,
      point: approach(item), flipped: item.flipped,
    }
  }
  if (duet === 'tea') {
    return [
      at(first, 'reach', 2900, 'table', ['茶还烫，先去瞧瞧那朵梅花。', 'The tea’s hot. Let’s check on that bud.']),
      at(second, 'glance', 3700, 'follow', ['咦，泡茶的工夫，它就开了！', 'It bloomed while the tea was brewing!']),
      at(first, 'sip', 4000, 'peek', ['唔，茶里也有梅花的香气。', 'Mmm… I can taste the blossoms in my tea.']),
      at(first, 'sit', 3900, 'table', ['别捞，花瓣还想在杯里划会儿船呢。', 'Let that petal sail around the cup a little longer.']),
    ]
  }
  return [
    at(first, 'reach', 2900, 'hide', ['找到了！上次正读到小鬼敲门。', 'Found it! We left off at a ghostly knock.']),
    { ...at(second, 'reach', 3100, 'follow', ['挑亮灯芯，你也凑近点。', 'I’ll turn up the wick. Come closer.']), carry: true, lampLit: true },
    { ...at(second, 'read', 4100, 'follow', ['「笃、笃。」咦？书上只写了一声呀。', '“Knock, knock.” Huh? There’s only one knock on the page.']), lampLit: true },
    { ...at(second, 'glance', 3900, 'peek', ['好哇，第二声是{ghost}敲的！', 'Aha! That second knock was {ghost}!']), lampLit: true },
    { ...at(first, 'reach', 3200, 'follow', ['夹好书签，下回换你来敲。', 'Bookmark in. Next time you get to knock.']), carry: true },
  ]
}
