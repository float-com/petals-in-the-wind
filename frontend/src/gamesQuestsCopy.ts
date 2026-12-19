import type { Language } from './copy'
import type { GameType, Move, Outcome } from './gamesQuests'

interface GameCardCopy {
  name: string
  rules: string
  points: string
}

interface ArcadeCopy {
  title: string
  subtitle: string
  games: Record<GameType, GameCardCopy>
  moves: Record<Move, string>
  outcomes: Record<Outcome, string>
  left: (remaining: string, limit: string) => string
  wait: (time: string) => string
  usedUp: string
  start: string
  starting: string
  loading: string
  target: Record<'ghost' | 'blossom', string>
  liveHint: Record<'ghost' | 'blossom', string>
  hitLines: Record<'ghost' | 'blossom', string[]>
  clock: string
  score: string
  points: string
  movesPrompt: string
  counting: string
  challenge: string
  you: string
  nextHand: string
  challengeWon: string
  challengeLost: string
  challengeHint: string
  combo: string
  best: string
  comboHint: string
  card: string
  matched: string
  flip: string
  pairs: string
  miss: string
  match: string
  settling: string
  settlementFailed: string
  result: string
  yourMove: string
  herMove: string
  coins: string
  exp: string
  fullness: string
  playAgain: string
  backToGames: string
  reply: Record<Outcome, string>
  questTitle: string
  questIntro: string
  questLoading: string
  questSummary: (complete: string, total: string) => string
  questProgress: (current: string, goal: string) => string
  questClaim: string
  questClaiming: string
  questClaimed: string
  questInProgress: string
  questGo: string
}

export const arcadeCopy: Record<Language, ArcadeCopy> = {
  en: {
    title: 'Mini Games',
    subtitle: 'Pick a game with Little Hu Tao. Wisp has hidden a pair of cards just for you.',
    games: {
      merge: { name: '2048 · Wisp Merge', rules: 'Slide matching blossoms together. Meet Wisp at 64 and light a golden lantern at 2048. Pick up your board anytime.', points: 'Top tile sets the prize · Up to 64 coins and 8 XP' },
      ghost: { name: 'Ghost Catch', rules: 'Tap the little ghosts before they hide. You have 30 seconds. Tapping an empty spot costs nothing.', points: '+5 coins and +2 XP per ghost' },
      rps: { name: 'Rock, Paper, Scissors', rules: 'Pick a hand and find out what Little Hu Tao has up her sleeve.', points: 'Win +10 coins and +3 XP · Draw +5 coins · Loss +1 XP' },
      blossom: { name: 'Plum Blossom Pick', rules: 'Gather falling blossoms for 30 seconds. Little Hu Tao is only joking when she says they’re snacks.', points: '+3 coins and +1 fullness per blossom' },
      memory: { name: 'Plum Blossom Pairs', rules: 'Find six pairs of outfits, treats and Wisp before 90 seconds or 120 flips are up.', points: '+4 coins and +1 XP per pair' },
      rhythm: { name: 'Petal Catch · Lantern Rhythm', rules: 'Tap D F J K or the four lanterns as petals meet the gold line. Pick a tempo and play with or without sound.', points: '+1 coin per hit · +1 XP per 4 Perfect · +5 coins for a full combo' },
    },
    moves: { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' },
    outcomes: { win: 'Nicely done!', loss: 'Better luck next time!', draw: 'It’s a draw!' },
    left: (remaining, limit) => remaining + ' / ' + limit + ' plays left today',
    wait: time => 'Ready again in ' + time,
    usedUp: 'No plays left today',
    start: 'Start',
    starting: 'Getting ready…',
    loading: 'Checking today’s plays…',
    target: { ghost: 'Catch little ghost', blossom: 'Pick plum blossom' },
    liveHint: { ghost: 'Psst! I think I saw one move.', blossom: 'The plum blossoms are drifting in!' },
    hitLines: {
      ghost: ['Gotcha! That ghost owes you a bow.', 'Did you see that? It nearly tickled my hat!', 'Shh… the next one won’t see you coming.'],
      blossom: ['That one goes in my prettiest basket.', 'A plum blossom for luck!', 'If you catch another, we can make a little bouquet.'],
    },
    clock: 'Time left',
    score: 'Score',
    points: 'Collected',
    movesPrompt: 'Choose your move.',
    counting: 'I’ll show mine when the countdown ends!',
    challenge: 'Best of three', you: 'You', nextHand: 'Next hand', challengeWon: 'You won the match!', challengeLost: 'Hu Tao won the match!',
    challengeHint: 'Start with at least 3 plays left. First to two wins. Draws repeat. Every hand uses one play and earns its own reward.',
    combo: 'Combo', best: 'Best combo', comboHint: 'Double coins from the third consecutive hit. Miss a target and the streak resets.',
    card: 'Card', matched: 'Matched', flip: 'Flips', pairs: 'Pairs', miss: 'Almost! Remember where they are.', match: 'A pair! Wisp saved you a petal.',
    settling: 'Counting your rewards…',
    settlementFailed: 'The round couldn’t be settled. You can retry this result.',
    result: 'Round results',
    yourMove: 'Your move',
    herMove: 'Hu Tao’s move',
    coins: 'Coins',
    exp: 'XP',
    fullness: 'Fullness',
    playAgain: 'Play again',
    backToGames: 'Back to games',
    reply: { win: 'Nice work! Shall I tell the ghosts to practice?', loss: 'Hehe, I’ll be here for the rematch.', draw: 'Same move! Did you read my mind?' },
    questTitle: 'Daily Quests',
    questIntro: 'Three new quests arrive at midnight. Finish a quest and claim its coins before the day ends.',
    questLoading: 'Opening today’s quest list…',
    questSummary: (complete, total) => complete + ' / ' + total + ' complete',
    questProgress: (current, goal) => current + ' / ' + goal,
    questClaim: 'Claim reward',
    questClaiming: 'Claiming…',
    questClaimed: 'Claimed',
    questInProgress: 'In progress', questGo: 'Go to task',
  },
  zh: {
    title: '小游戏',
    subtitle: '和小胡桃挑一局游戏吧。阿飘也悄悄藏进了两张牌里。',
    games: {
      merge: { name: '2048 · 往生幽幽合合成', rules: '滑动相同的梅花，合到 64 遇见阿飘，合到 2048 点亮金梅灯。棋盘自动保存，随时续玩。', points: '按最大合成结算，最高 64 金币和 8 经验' },
      ghost: { name: '抓小幽灵', rules: '小幽灵一冒头就点它，限时 30 秒，点到空地也没关系。', points: '每抓到 1 只，+5 金币、+2 经验' },
      rps: { name: '猜拳', rules: '选石头、剪刀或布，看看小胡桃这回打算出什么。', points: '胜 +10 金币、+3 经验 · 平 +5 金币 · 负 +1 经验' },
      blossom: { name: '梅花收集', rules: '在 30 秒内收集飘落的梅花。小胡桃说梅花能吃，只是在开玩笑。', points: '每收集 1 朵，+3 金币、+1 饱食度' },
      memory: { name: '梅花记忆翻翻乐', rules: '在 90 秒或 120 次翻牌内，找齐 6 对服装、点心和阿飘。', points: '每配成 1 对，+4 金币、+1 经验' },
      rhythm: { name: '檐下接花瓣 · 节拍灯笼', rules: '花瓣落到金线时，按 D F J K 或轻点对应灯笼。两档节奏，静音也能玩。', points: '接住一瓣 +1 金币 · 每 4 个完美 +1 经验 · 全连另奖 5 金币' },
    },
    moves: { rock: '石头', paper: '布', scissors: '剪刀' },
    outcomes: { win: '干得漂亮！', loss: '下次再来！', draw: '平局！' },
    left: (remaining, limit) => '今日剩余 ' + remaining + ' / ' + limit + ' 次',
    wait: time => time + ' 后可再玩',
    usedUp: '今天的次数用完啦',
    start: '开始',
    starting: '准备中…',
    loading: '正在查看今日剩余次数…',
    target: { ghost: '抓住小幽灵', blossom: '收集梅花' },
    liveHint: { ghost: '嘘，我刚才好像看见它动了！', blossom: '快看，梅花飘过来啦！' },
    hitLines: {
      ghost: ['抓到啦！它还欠你一个鞠躬呢。', '看见了吗？刚才它差点挠到我的帽子！', '嘘，下一只还不知道你在这儿。'],
      blossom: ['这朵要放进我最漂亮的篮子。', '送你一朵梅花，添点儿好运！', '再收一朵，我们就能扎个小花束。'],
    },
    clock: '剩余时间',
    score: '得分',
    points: '收集数',
    movesPrompt: '选一个出拳手势吧。',
    counting: '倒数结束就亮牌，先别偷看哦！',
    challenge: '三局两胜', you: '你', nextHand: '下一局', challengeWon: '挑战成功！', challengeLost: '这回小胡桃赢啦！',
    challengeHint: '至少剩 3 次才能挑战，先赢 2 局获胜。平局重比，每次出拳都消耗 1 次并单独结算奖励。',
    combo: '连击', best: '最高连击', comboHint: '连续命中第 3 个起，每次金币翻倍。漏接后重新计数。',
    card: '卡片', matched: '已配对', flip: '翻牌', pairs: '配对', miss: '差一点！记住它们的位置哦。', match: '配上啦！阿飘给你留了一片梅花瓣。',
    settling: '正在数这局的奖励…',
    settlementFailed: '这局暂时结算不了，可以重试结算。',
    result: '本局结算',
    yourMove: '你出了',
    herMove: '小胡桃出了',
    coins: '金币',
    exp: '经验',
    fullness: '饱食度',
    playAgain: '再玩一次',
    backToGames: '返回小游戏',
    reply: { win: '真有两下子，我得让小幽灵们多练练！', loss: '嘿嘿，想再比一次的话我就在这儿。', draw: '居然一样！你偷看我的小心思啦？' },
    questTitle: '每日任务',
    questIntro: '每天零点刷新三个任务。完成后记得当天领取金币。',
    questLoading: '正在打开今天的任务单…',
    questSummary: (complete, total) => '已完成 ' + complete + ' / ' + total,
    questProgress: (current, goal) => current + ' / ' + goal,
    questClaim: '领取奖励',
    questClaiming: '领取中…',
    questClaimed: '已领取',
    questInProgress: '进行中', questGo: '去完成',
  },
}
