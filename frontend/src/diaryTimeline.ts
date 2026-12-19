import type { DiaryEntry } from './api'
import type { Memory } from './companion'

const kinds: Record<string, string> = {
  food: 'care', outfit: 'care', gift: 'gift', cook: 'cook', reply: 'chat', photo: 'photo',
  outing: 'outing', encounter: 'outing', story: 'story', letter: 'story',
}

export interface Moment {
  id: string
  label: string
  kind: string
  activity?: string
  edge?: 'first' | 'recent'
  count: number
}

export interface Day {
  date: string
  content: string
  activities: string[]
  moments: Moment[]
}

export function timeline(entries: DiaryEntry[], memories: Memory[], localDay: (stamp: string) => string) {
  const days = new Map<string, Day>()
  for (const entry of entries) days.set(entry.date, { ...entry, activities: entry.activities ?? [], moments: [] })
  for (const memory of memories) {
    const { kind, key, label, count } = memory
    const first = localDay(memory.first_at)
    const last = localDay(memory.last_at)
    // Aggregated memories do not carry timestamps for intervening occurrences.
    for (const date of new Set([last, first])) {
      const day: Day = days.get(date) ?? { date, activities: [], content: '', moments: [] }
      day.moments.push({
        id: kind + '/' + key, label, kind, count, activity: kinds[kind],
        edge: first === last ? undefined : date === first ? 'first' : 'recent',
      })
      days.set(date, day)
    }
  }
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date))
}

export function filterDays(days: Day[], month: string, activity: string, keyword: string, labels: Record<string, string>) {
  const fold = (value: string) => value.normalize('NFKC').toLowerCase()
  const query = fold(keyword.trim())
  const matches = (value: string) => !query || fold(value).includes(query)
  return days.flatMap(day => {
    if (!day.date.startsWith(month)) return []
    const moments = day.moments.filter(m =>
      (!activity || activity === m.activity) && (matches(m.label) || matches(labels[m.kind] ?? '')))
    const diaryHit = !!day.content && (!activity || day.activities.includes(activity)) && matches(day.content)
    if (!diaryHit && !moments.length) return []
    return [{ ...day, moments, content: diaryHit ? day.content : '' }]
  })
}
