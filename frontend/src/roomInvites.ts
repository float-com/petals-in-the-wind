export const invitations = ['hands', 'verse', 'flowers'] as const
export type Invitation = typeof invitations[number]
export const inviteWords = {
  en: {
    done: 'Back to the room', close: 'Maybe later',
    hands: {
      title: 'One quick round?', prompt: 'My hand is ready. What’s yours?',
      choices: ['Rock', 'Paper', 'Scissors'],
      replies: ['A draw! Did Wisp give me away?', 'You got me! You can have the sunny spot.', 'Ha! I win. You get the bigger half of the cake anyway.'],
    },
    verse: {
      title: 'Finish my poem?', prompt: '“One moon rests on the sill tonight…” What comes next?',
      choices: ['Two cups collect the light.', 'Three moths join the lantern’s flight.', 'A ghost steals one small bite.'],
      replies: ['Let’s sip before the moon slips out of our cups.', 'We’d better leave a gap in the curtains for them.', 'So that’s why the moon is a crescent!'],
    },
    flowers: {
      title: 'Look at the plums!', prompt: 'Three blossoms opened on one branch. Which shall we name first?',
      choices: ['The pink bud', 'The white one', 'The dark one'],
      replies: ['“Blush.” It turned pink when you looked at it.', '“First Snow.” All winter in five little petals.', '“Ink Drop.” A poem must have dripped onto the branch.'],
    },
    played: 'My hand was ',
  },
  zh: {
    done: '回到小屋', close: '下次再约',
    hands: {
      title: '猜一拳吗？', prompt: '本堂主已经想好出什么啦。你呢？',
      choices: ['石头', '布', '剪刀'],
      replies: ['平手！是不是阿飘偷偷报了信？', '哎呀，输啦！窗边晒太阳的好位子归你。', '嘿，我赢啦！不过梅花糕还是分你大半块。'],
    },
    verse: {
      title: '来对一句诗？', prompt: '“窗前一轮月”，下一句你来接！',
      choices: ['杯中两盏光', '灯下三只蛾', '阿飘咬一口'],
      replies: ['趁月亮还没从杯子里溜走，干杯！', '那咱们得给它们留一道帘缝。', '原来弯月是这么来的！'],
    },
    flowers: {
      title: '一起赏梅吧！', prompt: '一根枝上开了三朵梅，先给哪朵起名字？',
      choices: ['粉花苞', '雪白梅', '墨梅'],
      replies: ['叫“害羞”吧。你一看它，脸都红啦。', '就叫“初雪”。五片花瓣，藏了整个冬天。', '叫“墨点”。一定是谁写诗时把墨滴在了枝头。'],
    },
    played: '我出的是',
  },
}

export function inviteAnswer(kind: Invitation, choice: number, hand: number) {
  return kind === 'hands' ? (choice - hand + 3) % 3 : choice
}
