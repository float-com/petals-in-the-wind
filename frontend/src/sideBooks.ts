import type { Language } from './copy'
import type { Choice, LetterState, Line, Note, Paths } from './letterBook'

export interface Trail extends LetterState {
  revision: number
  ready: boolean
  true_ending: boolean
}
export interface BookAct { title: string; place: string; intro: Line[]; note: Note; paths: Paths }
export interface SideBook {
  title: string
  teaser: string
  start: string
  clue: string
  episodes: Record<number, BookAct>
  finale: { title: string; place: string; intro: Line[] }
}

export function script(language: Language) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const voice = (speaker: Line['speaker']) => (zh: string, en: string): Line => ({ speaker, text: t(zh, en) })
  return { t, h: voice('hutao'), y: voice('you'), n: voice('scene') }
}

export function bookUI(language: Language) {
  const { t } = script(language)
  return {
    acts: [t('第一幕', 'Act I'), t('第二幕', 'Act II'), t('第三幕', 'Act III'), t('第四幕', 'Act IV')],
    trail: t('山路手记', 'Trail journal'),
    harbor: t('渡口灯册', 'Quayside ledger'),
    part: t('外传', 'Side story'), finish: t('记下这个结局', 'Keep this ending'),
    saved: t('结局已记下', 'Ending saved'), hidden: t('真结局', 'True ending'),
    ready: t('线索接上了，读完第四幕揭晓真结局。', 'The clues fit. Finish Act IV to reveal the true ending.'),
    missing: t('在前三幕的画里找齐三件信物。按信物的提示重选路线，第四幕会听见你的答案。', 'Find the three keepsakes in the paintings. Follow their hints to change Act IV.'),
    route: t('重选路线', 'Revisit a choice'), collect: t('画中信物', 'Keepsakes'),
    swipe: t('左右滑动或按方向键翻页', 'Swipe or use the arrow keys to turn pages'),
  }
}

export function clueText(book: SideBook, state: Trail, language: Language) {
  const ui = bookUI(language)
  if (state.true_ending) return ui.hidden + ' · ' + book.finale.title
  if (state.ready) return ui.ready
  return state.secrets.length === 3 ? book.clue : ui.missing
}
