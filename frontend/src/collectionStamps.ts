export type Group = 'outfit' | 'food' | 'ghost' | 'encounter'
export const categories: Group[] = ['outfit', 'food', 'ghost', 'encounter']

export type Stamp = {
  name: string
  target: number
  coins: number
  earned_at: string | null
  claimed_on: string | null
  line: string | null
}

export function ready(stamp: Stamp) {
  return !!stamp.earned_at && !stamp.claimed_on
}

export function featured(stamps: Stamp[]) {
  return stamps.find(ready) ?? stamps.find(stamp => !stamp.earned_at) ?? stamps[stamps.length - 1]
}

export const guide = {
  outfit: '/wardrobe', food: '/kitchen', ghost: '/', encounter: '/outing',
}

export const stampText = {
  zh: {
    stamps: '纪念印', ready: '可领取', claimed: '已领取', loading: '正在翻开图鉴…',
    earned: '集齐于', locked: '未解锁', claim: '领取', gift: '金币',
    more: '再收集 {n} 项即可盖印', entries: '图鉴条目',
    hints: {
      outfit: '解锁不同的衣裳，初见时的那套也算一件。',
      food: '在小铺买点心，也可以在厨房做出四种家常甜点。',
      ghost: '回到小屋喂阿飘吃饼干或梅花糕，每次升级都能记录新模样，直到 5 级。',
      encounter: '外出时邂逅八段奇遇，再留意每天可能出现的四季小故事。',
    },
    actions: { outfit: '去衣柜', food: '去厨房', ghost: '回小屋', encounter: '出去走走' },
  },
  en: {
    stamps: 'Keepsake stamps', ready: 'Ready', claimed: 'Claimed', loading: 'Opening your collection…',
    earned: 'Earned', locked: 'Locked', claim: 'Claim', gift: 'coins',
    more: 'Collect {n} more to earn this stamp', entries: 'Collection entries',
    hints: {
      outfit: 'Unlock different outfits. Your very first outfit counts, too.',
      food: 'Buy treats at the shop or make four homemade treats in the kitchen.',
      ghost: 'Feed Wisp cookies or plum cakes at home. Each level up to 5 adds a new form.',
      encounter: 'Find eight encounters on outings and watch for a different daily story each season.',
    },
    actions: { outfit: 'Open wardrobe', food: 'Visit kitchen', ghost: 'Go home', encounter: 'Take a walk' },
  },
}
