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
