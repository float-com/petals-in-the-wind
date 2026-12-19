import type { OutfitId } from './api'

export const pieces = ['homa', 'bell', 'haw', 'lamp', 'fan', 'broom', 'paw'] as const
export type Piece = typeof pieces[number]
export interface Cabinet {
  owned: Partial<Record<Piece, string>>
  prices: Record<Piece, number>
  display: Piece | null
  carry: Piece | null
  revision: number
}

// A shelf is 16% wide, at most 14.6% tall. Below the beam (15.75%),
// inside the two side frames and above the bookcase (33.75%).
export function shelfHook(lantern?: { x: number }) {
  return { x: lantern && lantern.x < 50 ? 67 : 33, y: 17.6 }
}
export const names = {
  zh: { homa: '护摩之杖', bell: '招魂小铜铃', haw: '糖葫芦长枪', lamp: '幽幽提灯杖',
    fan: '乾坤泰卦纸折扇', broom: '星夜魔法扫帚', paw: '霓虹像素猫爪棒' },
  en: { homa: 'Staff of Homa', bell: 'Little Spirit Bell', haw: 'Tanghulu Lance', lamp: 'Wisp Lantern Staff',
    fan: 'Heaven & Earth Fan', broom: 'Starlit Broom', paw: 'Neon Pixel Paw' },
}
export const stories = {
  zh: {
    homa: ['别吹！灯芯里睡着一只红蝴蝶。', '它在前面引路，红光刚好照亮两双鞋。', '每亮一只红蝶，就算我给你鼓一次掌！'],
    bell: ['叮！听见没？檐角那只也回了一声。', '隔着一座桥，我也认得你的铃声。', '开场铃，收场铃，中间的全是喝彩！'],
    haw: ['数好了，五颗山楂。嗯？怎么只剩四颗？', '走到巷口的糖摊，咱们给它添一颗！', '猜对了分你一颗，猜错了？分你两颗！'],
    lamp: ['阿飘，飞慢些！灯影都转晕啦。', '你提灯，我捉影子，阿飘负责数星星。', '阿飘举起小灯，偷偷照亮了下一步。'],
    fan: ['乾在下，坤在上，扇出一阵好春风。', '借一扇风，把梅香送到山那头。', '一扇开，花雨来！看准了再接。'],
    broom: ['扫下来的星屑，留给你写信。', '今天不走近路，咱们绕月亮一圈。', '扫帚竖好啦，终点线就画在这儿。'],
    paw: ['按一下肉垫，屋里多了一小格粉色。', '猫爪印一闪一闪，带咱们钻进霓虹小巷。', '三、二、一，猫爪给你一个击掌！'],
  },
  en: {
    homa: ['Shh! A red butterfly is asleep in the wick.', 'A little red glow lights the way for two pairs of shoes.', 'Each red butterfly is a tiny round of applause!'],
    bell: ['Ting! Did you hear the bell on the eaves answer?', 'I’d know your bell from across the bridge.', 'One ring to start, one to finish. The rest are cheers!'],
    haw: ['Five hawthorns. Wait, who ate the fifth?', 'Let’s stop at the candy stall and add one more.', 'One berry if you guess right. Wrong? Take two!'],
    lamp: ['Easy, Wisp! Your shadow is getting dizzy.', 'You take the lamp. I’ll catch shadows. Wisp can count stars.', 'Wisp lifts the lantern to show you the next move.'],
    fan: ['Heaven below, earth above. A little breeze brings spring.', 'One flick sends plum perfume over the hill.', 'A flick of my fan and the petals fall. Ready?'],
    broom: ['Save the stardust for your next letter.', 'No shortcuts today. Let’s go around the moon.', 'I’ve set the broom down to mark the finish line.'],
    paw: ['Press the pad for a little square of pink.', 'Follow those blinking paw prints into the neon alley.', 'Three, two, one. A high five from the paw!'],
  },
}

export function remark(code: Piece, language: 'zh' | 'en', moment: 0 | 1 | 2, outfit?: OutfitId) {
  if (code === 'haw' && moment === 0 && outfit === 'patisserie') return language === 'zh' ? '围裙系好了，第一颗送给今天的小帮厨！' : 'Apron tied! The first berry goes to my kitchen helper.'
  if (code === 'broom' && outfit === 'witch') return language === 'zh' ? '帽檐压好，今夜的魔女带你追流星！' : 'Hats down! Your witch is taking you after a shooting star.'
  if (code === 'paw' && outfit === 'neon') return language === 'zh' ? '我的霓虹裙摆和猫爪，刚好闪成一对！' : 'My neon skirt and this paw blink in perfect time!'
  return stories[language][code][moment]
}
