export interface StudyTimer {
  token: string
  revision: number
  state: 'running' | 'paused' | 'finished' | 'stopped'
  remaining: number
  rewarded: boolean
  rewards_left: number
}

export function timeLeft(timer: StudyTimer, received: number, now: number) {
  if (timer.state !== 'running') return timer.remaining
  return Math.max(0, timer.remaining - Math.floor(Math.max(0, now - received) / 1000))
}

export function displayClock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

export const studyWords = {
  zh: {
    open: '一起自习', compact: '迷你自习', expand: '完整自习', title: '专注小屋', start: '翻到新的一页…', pause: '暂停', resume: '继续',
    stop: '结束自习', close: '回到房间', paused: '歇一会儿，书签替你守着这一行。',
    reading: '你读你的，我看我的。阿飘，轻一点儿。', writing: '只听见两支笔，一支写你的事，一支写我的诗。',
    done: '二十五分钟，一笔一画，攒成了你的本事。去伸个懒腰吧！',
    reward: '心情 +3 · 经验 +5', limit: '今天的三份奖励都拿到啦。',
    rule: '每次 25 分钟 · 每天前 3 次完成有奖励', retry: '重试保存', reconnect: '重新打开',
  },
  en: {
    open: 'Study together', compact: 'Mini study', expand: 'Full study', title: 'Study cottage', start: 'Turning to a fresh page…', pause: 'Pause', resume: 'Resume',
    stop: 'End session', close: 'Back to the room', paused: 'Take a break. Your bookmark will hold this line.',
    reading: 'You read yours, I’ll read mine. Quietly now, Wisp.', writing: 'Two pens scratching away. Your notes on one page, my poem on the other.',
    done: 'Twenty-five minutes, one line at a time. Look how far you’ve come! Time for a stretch.',
    reward: 'Mood +3 · XP +5', limit: 'All three rewards collected today.',
    rule: '25 minutes · Rewards for the first 3 sessions completed each day', retry: 'Retry save', reconnect: 'Reopen',
  },
}
