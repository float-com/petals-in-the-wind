export type Favorite = { zh: string; en: string; count: number }
export type Digest = {
  days: { date: string; together: boolean }[]
  messages: number
  games: number
  awards: number
  photos: number
  food: Favorite | null
  outfit: Favorite | null
  highlight: { date: string; id: number; favorite: boolean } | null
}

export const totals = [
  { key: 'messages', zh: '我的留言', en: 'Messages sent' },
  { key: 'games', zh: '游戏局数', en: 'Games played' },
  { key: 'awards', zh: '新成就', en: 'New badges' },
  { key: 'photos', zh: '留存相片', en: 'Photos kept' },
] as const

export const picks = [
  { key: 'food', zh: '最常喂的食物', en: 'Favorite food' },
  { key: 'outfit', zh: '最常换上的衣服', en: 'Favorite outfit' },
] as const

export function favoriteText(pick: Favorite | null, lang: 'zh' | 'en') {
  return pick ? pick[lang] + ' × ' + pick.count : lang === 'zh' ? '尚无记录' : 'No entries yet'
}

export function weekSummary(digest: Digest) {
  const days = digest.days.filter(d => d.together).length
  const label = digest.days[0].date + '  —  ' + digest.days[6].date
  return {
    days, label,
    zh: '相伴 ' + days + ' 天',
    en: days === 1 ? '1 day together' : days + ' days together',
  }
}
