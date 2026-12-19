import type { Atmosphere } from './api'
import type { Cue } from './lifeScene'

export type WispAct = 'lantern' | 'petal'
type Period = Atmosphere['period'] | undefined

export const wispText = {
  zh: {
    lantern: '提灯伴读',
    petal: '衔来梅瓣',
    lanternLines: ['灯往左一点？好啦，你的影子压不到字了！', '你翻一页，我就跟着灯影挪一小步。'],
    petalLines: ['唔，先接住花瓣……好啦，终于能开口啦！', '这片梅花瓣最像小船，送给你当书签。'],
    reading: '我来提灯，你慢慢读。',
    bookmark: '我衔了片梅花瓣，替你记着这一页。',
  },
  en: {
    lantern: 'Reading light',
    petal: 'Fetch a petal',
    lanternLines: ['A bit to the left? There! Your shadow is off the page.', 'Every time you turn a page, I follow the light one tiny step.'],
    petalLines: ['Mmph, take the petal first… There! I can talk again!', 'This plum petal looks like a little boat. It’s your new bookmark.'],
    reading: 'I’ll hold the light. Take your time.',
    bookmark: 'I brought a plum petal to mark your page.',
  },
}

export function unlockedActs(level: number): WispAct[] {
  return level >= 5 ? ['lantern', 'petal'] : level >= 4 ? ['lantern'] : []
}

function night(period: Period) {
  return period === 'evening' || period === 'late'
}

export function readingWisp(level: number, period: Period, bookmark = false): WispAct | undefined {
  if (level >= 5 && (bookmark || !night(period))) return 'petal'
  if (level >= 4 && night(period)) return 'lantern'
}

export function roomWisp(level: number, period: Period, cue?: Cue): WispAct | undefined {
  if (!cue || cue.tea) return
  if (cue.action === 'read' || cue.action === 'write') return readingWisp(level, period)
  if (level >= 5 && (cue.action === 'welcome' || cue.furniture === 'plum_bonsai' || cue.group === 'plum')) {
    return 'petal'
  }
}
