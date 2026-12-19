import type { FurnitureCode } from './expansion'
import type { Cue, Furnishing, RoomContext } from './lifeScene'
import { approach } from './roomGeometry.ts'

export const duetTypes = ['tea', 'reading', 'verse', 'pond'] as const
export type Duet = typeof duetTypes[number]

export const pairedPieces = {
  verse: ['ink_stand', 'bookshelf'],
  pond: ['goldfish_bowl', 'plum_cushion'],
  tea: ['tea_table', 'plum_bonsai'],
  reading: ['bookshelf', 'wooden_table'],
} as const satisfies Record<Duet, readonly [FurnitureCode, FurnitureCode]>

export const duetText = {
  zh: {
    stage: '家具小剧场', tea: '品茶赏梅', reading: '点灯夜读', replay: '重演',
    verse: '展卷题诗', pond: '枕梅观鱼',
    hint: '圆茶几配梅树、书架配木桌、书画案配书架或木桌、鱼缸配蒲团。退出装修就能点播。',
  },
  en: {
    stage: 'Room scenes', tea: 'Tea by the blossoms', reading: 'Read by lamplight', replay: 'Replay',
    verse: 'A shared verse', pond: 'The third fish',
    hint: 'Pair tea with plum, books with table, a desk with books or table, or fish with cushion. Finish decorating to play.',
  },
}

export function pairFor<T extends Pick<Furnishing, 'code'> & { placed?: boolean }>(duet: Duet, items: readonly T[]) {
  const [first, match] = pairedPieces[duet].map(code => items.find(item => item.code === code && item.placed !== false))
  const second = match ?? (duet === 'verse' ? items.find(item => item.code === 'wooden_table' && item.placed !== false) : undefined)
  return first && second ? [first, second] as const : undefined
}

export function duetAt(item: FurnitureCode, ctx: RoomContext, manual = false): Duet | undefined {
  const { period } = ctx.atmosphere
  if (item === 'ink_stand' && (manual || period === 'evening') && pairFor('verse', ctx.furniture)) return 'verse'
  if (item === 'goldfish_bowl' && (manual || period === 'morning') && pairFor('pond', ctx.furniture)) return 'pond'
  if (item === 'tea_table' && (manual || period === 'afternoon') && pairFor('tea', ctx.furniture)) return 'tea'
  if (item === 'bookshelf' && (period === 'evening' || period === 'late') && pairFor('reading', ctx.furniture)) return 'reading'
}

// Each beat uses the live layout. Both the approach and the artwork respect a flipped piece.
export function duetScript(duet: Duet, ctx: RoomContext): Cue[] {
  const pair = pairFor(duet, ctx.furniture)
  if (!pair) return []
  const [first, second] = pair
  const title: [string, string] = duet === 'verse' ? ['展卷题诗', 'A shared verse'] : duet === 'pond' ? ['枕梅观鱼', 'The third fish'] : duet === 'tea' ? ['梅下茶', 'Plum Tea'] : ['一灯一卷', 'Night Read']
  function at(item: Furnishing, action: Cue['action'], ms: number, wisp: Cue['wisp'], line: [string, string]): Cue {
    return {
      duet, title, line, action, ms, wisp, furniture: item.code,
      point: approach(item), flipped: item.flipped,
    }
  }
  if (duet === 'verse') return [
    at(second, 'reach', 3650, 'follow', ['借一卷旧诗，我只看上半句。', 'I’ll borrow just the first line from this old scroll.']),
    at(first, 'write', 4000, 'table', ['「窗前一枝梅」……下一句呢？', '“One plum branch at the window…” Your turn.']),
    at(first, 'glance', 3100, 'peek', ['呀，墨点落到纸上啦！', 'Oh! A splash of ink on the page!']),
    at(first, 'write', 3600, 'follow', ['添两笔，正好「枝头一只雀」。', 'Two strokes more… “One sparrow on the branch.”']),
  ]
  if (duet === 'pond') return [
    at(second, 'sit', 3100, 'follow', ['从这里看，缸里有三条鱼。', 'I count three fish from this cushion.']),
    at(first, 'glance', 3600, 'peek', ['一条金，一条红，还有条白的！', 'One gold, one red and one white!']),
    at(first, 'reach', 3500, 'orbit', ['白的会飞！原来是{ghost}的倒影。', 'The white one flies! It’s {ghost}’s reflection.']),
    at(second, 'sit', 3200, 'follow', ['嘘，再等它游回来。', 'Shh. Let’s wait for it to swim back.']),
  ]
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
