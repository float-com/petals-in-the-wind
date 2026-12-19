export const poetryText = {
  zh: {
    verse: '堂主对诗', riddle: '猜灯谜', book: '随身打油诗集',
    topics: '诗与灯谜', close: '合上', loading: '正在翻找诗笺…',
    verseIntro: '我出上句，你接下句。看谁先把阿飘逗笑！',
    riddleIntro: '两盏灯，两道谜。猜出一对，我就把它们写成一首小诗。',
    verseFirst: '接得妙！再来一句。', riddleFirst: '猜中了！再点一盏灯。',
    wrong: '还差一点，给你个线索。', hint: '线索', first: '上一答',
    added: '新诗已收入随身打油诗集。', again: '这首小诗你还记得呀！',
    empty: '诗笺还是空的。接对两句诗，或猜中一对灯谜，就能收录第一首。',
    next: '下一首', previous: '上一首', continue: '再来一组', saved: '已收录', refresh: '刷新题目',
  },
  en: {
    verse: 'Trade rhymes', riddle: 'Lantern riddles', book: 'Pocket poetry',
    topics: 'Poetry and riddles', close: 'Close', loading: 'Finding the right page…',
    verseIntro: 'I’ll give you the first line. You finish the rhyme. Let’s make Wisp laugh!',
    riddleIntro: 'Two lanterns, two riddles. Solve both and I’ll turn your answers into a poem.',
    verseFirst: 'Nicely done! One more line.', riddleFirst: 'That’s it! Light the next lantern.',
    wrong: 'Nearly there. Here’s a clue.', hint: 'Clue', first: 'Last answer',
    added: 'A new poem for your pocket book.', again: 'You remembered this one!',
    empty: 'The pages are still blank. Finish two rhymes or solve a pair of riddles to add your first poem.',
    next: 'Next poem', previous: 'Previous poem', continue: 'Another pair', saved: 'Collected', refresh: 'Refresh question',
  },
}

export type Bilingual<T = string> = { en: T; zh: T }
export interface Poem {
  id: string
  title: Bilingual
  lines: Bilingual<string[]>
}
export type Topic = 'verse' | 'riddle'
export type Answer = { kind: Topic; turn: number; choice: number }
export interface Challenge {
  turn: number
  part: number
  prompt: Bilingual
  choices: Bilingual[]
  first: Bilingual | null
  hint: Bilingual | null
}
export type PoetryBook = Record<Topic, Challenge> & { poems: Poem[]; total: number }
export type PoetryResult = PoetryBook & { result: { correct: boolean; page: string | null; added: boolean } }
