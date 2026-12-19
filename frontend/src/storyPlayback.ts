export function swipeStep(dx: number, dy: number, time: number) {
  if (time > 850 || time < 0 || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return 0
  return dx < 0 ? 1 : -1
}

export function readerKey(key: string, pos: number, length: number) {
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  if (['ArrowRight', 'PageDown', ' '].includes(key)) return Math.min(length - 1, pos + 1)
  if (['ArrowLeft', 'PageUp'].includes(key)) return Math.max(0, pos - 1)
  return undefined
}

type Playback = {
  enabled: boolean
  blocked: boolean
  last: boolean
  deciding: boolean
  claimable: boolean
  finishRequested: boolean
  hasNext: boolean
}

export function storyPlaybackAction(state: Playback) {
  if (!state.enabled || state.blocked) return null
  if (!state.last) return 'step'
  if (state.deciding) return null
  if (state.claimable) return state.finishRequested ? null : 'finish'
  return state.hasNext ? 'next' : null
}

export function storyLineDelay(text: string, language: 'en' | 'zh', speed: number) {
  const readingTime = language === 'zh'
    ? Array.from(text).length * 105
    : text.trim().split(/\s+/).length * 290
  return Math.round(Math.min(6000, Math.max(2000, readingTime + 950)) / speed)
}
