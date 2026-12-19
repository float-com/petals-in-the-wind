import type { Language } from './copy'

export type Phrase = Record<Language, string>
export type BranchBoard = {
  motifs: Record<string, Phrase>
  wishes: Record<string, Phrase>
  notes: Phrase[]
  remaining: number
  seconds: number
}

export const branchText = {
  zh: {
    title: '门前梅枝寄语', open: '给好友留张签', close: '收起寄语',
    privacy: '所有持码好友都能看到这张双语签。只展示祝福，不署名。',
    rules: '每天最多 3 张，间隔至少 5 分钟。', left: '今天还可挂', wait: '下张签还需',
    motif: '选个开头', wish: '添一句祝福', send: '挂上梅枝', sending: '正在挂签…', retry: '重试挂签',
    saved: '已经挂上梅枝啦。', full: '今天的签已用完，明天再来吧。',
    recent: '好友的祝福', recentHint: '近 7 天内最新的 12 张', refresh: '刷新寄语',
    empty: '枝头还空着，来挂第一张吧。', loading: '正在展开寄语…',
  },
  en: {
    title: 'Plum branch wishes', open: 'Leave a wish for friends', close: 'Close wishes',
    privacy: 'All invited friends can read this bilingual slip. Only the wish appears, with no signature.',
    rules: 'Up to 3 slips a day, at least 5 minutes apart.', left: 'Left today', wait: 'Next slip in',
    motif: 'Pick an opening', wish: 'Add a wish', send: 'Hang on the branch', sending: 'Hanging…', retry: 'Try again',
    saved: 'Your wish is on the branch.', full: 'All slips used today. Come back tomorrow.',
    recent: 'Wishes from friends', recentHint: 'Latest 12 from the past 7 days', refresh: 'Refresh wishes',
    empty: 'The branch is empty. Leave the first wish!', loading: 'Unfolding the slips…',
  },
}

export function composeNote(motif: Phrase, wish: Phrase): Phrase {
  return { zh: motif.zh + wish.zh, en: motif.en + wish.en }
}

export type Draft = { motif: string; wish: string; request_id: string }

export function noteForSubmission(motif: string, wish: string, pending?: Draft): Draft {
  if (pending?.motif === motif && pending.wish === wish) return pending
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const request_id = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
  return { motif, wish, request_id }
}
