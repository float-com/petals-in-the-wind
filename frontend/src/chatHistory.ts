import type { ChatEntry } from './api'

export type Direction = 'earlier' | 'later' | 'latest'
export type History = { items: ChatEntry[]; earlier: boolean; later: boolean }
export const emptyHistory: History = { items: [], earlier: false, later: false }
const pageSize = 40
const maxRows = pageSize * 3

// One look-ahead row distinguishes an exact page boundary from the end.
export function historyQuery(direction: Direction, current: History) {
  const url = '/chat/history?limit=' + (pageSize + 1)
  if (direction === 'latest') return url
  const earlier = direction === 'earlier'
  const edge = current.items[earlier ? 0 : current.items.length - 1]
  if (typeof edge?.id !== 'number') throw new Error('Missing chat cursor')
  return url + (earlier ? '&before_id=' : '&after_id=') + edge.id
}

export function historyPage(current: History, direction: Direction, rows: ChatEntry[]): History {
  const more = rows.length > pageSize
  if (direction === 'latest') return { items: rows.slice(-pageSize), earlier: more, later: false }
  const before = direction === 'earlier'
  const items = before ? [...rows.slice(-pageSize), ...current.items] : [...current.items, ...rows.slice(0, pageSize)]
  const clipped = items.length > maxRows
  return before
    ? { items: items.slice(0, maxRows), earlier: more, later: current.later || clipped }
    : { items: items.slice(-maxRows), earlier: current.earlier || clipped, later: more }
}

export function withTurn(current: History, player: ChatEntry, answer: ChatEntry): History {
  const items = [...current.items, player, answer]
  return { items: items.slice(-maxRows), earlier: current.earlier || items.length > maxRows, later: false }
}
