import type { OutfitId } from './api'

export const pieces = ['homa', 'bell', 'haw', 'lamp', 'fan', 'broom', 'paw',
  'dragon', 'crimson', 'jade', 'bamboo', 'frost', 'spyglass', 'watch'] as const
export type Piece = typeof pieces[number]
export interface Cabinet {
  owned: Partial<Record<Piece, string>>
  prices: Record<Piece, number>
  display: Piece | null
  secondary: Piece | null
  care_days: number
  polished: boolean
  carry: Piece | null
  revision: number
}

// A shelf is 16% wide, at most 14.6% tall. Below the beam (15.75%),
// inside the two side frames and above the bookcase (33.75%).
export function shelfHook(lantern?: { x: number }) {
  return { x: lantern && lantern.x < 50 ? 67 : 33, y: 17.6 }
}
// Keep the full height of both frames clear, even when a lantern moves a photo
// onto its alternate rail. Work in half-percent increments as the piece is dragged.
export function shelfPositions(count: number, lantern?: { x: number }, chime?: { x: number }) {
  if (count === 0) return []
  if (count === 1 && !chime) return [{ ...shelfHook(lantern), width: 16 }]
  for (const width of [16, 14, 12]) {
    const half = width / 2
    const free: number[] = []
    for (let x = 14.5 + half; x <= 85.5 - half; x += .5) {
      if (lantern && Math.abs(lantern.x - x) < 6.6 + half) continue
      if (chime && Math.abs(chime.x - x) < 4.25 + half) continue
      free.push(x)
    }
    if (!free.length) continue
    const closest = (target: number, options: number[]) => options.reduce((best, x) =>
      Math.abs(target - x) < Math.abs(target - best) ? x : best)
    const place = (x: number) => ({ x, y: 17.6, width })
    if (count === 1) return [place(closest(shelfHook(lantern).x, free))]
    const left = free.filter(x => x + width + .8 <= free[free.length - 1])
    if (left.length) {
      const first = closest(32, left)
      return [place(first), place(closest(68, free.filter(x => x >= first + width + .8)))]
    }
  }
  return []
}

export const polishNotes = {
  homa: ['杖头这只蝴蝶，擦亮了就要飞啦！', 'Another rub and this butterfly might fly away!'],
  bell: ['铃里还藏了一声叮。', 'There’s one more chime tucked inside.'],
  haw: ['轻一点，糖壳比琉璃还亮。', 'Gently. That glaze shines like glass.'],
  lamp: ['灯罩亮了，阿飘有两道影子啦。', 'Now Wisp casts two shadows.'],
  fan: ['沿着扇骨，一道一道来。', 'One fold at a time, along the ribs.'],
  broom: ['星星抖干净了，留一颗给你。', 'All dusted. I saved one star for you.'],
  paw: ['这块肉垫还会给我亮个爱心。', 'This little paw pad lit up a heart.'],
  dragon: ['鳞片要顺着擦，瞧，连龙须都亮了！', 'With the grain of the scales. Even the whiskers shine!'],
  crimson: ['金箍亮了，流苏也梳齐了。', 'Bright bands and neatly combed tassels.'],
  jade: ['水纹更清啦，里面像藏着座小山。', 'Clear as water. There’s a hill in there!'],
  bamboo: ['擦去竹节上的泥，还有昨夜的草香。', 'Under the mud it still smells of grass.'],
  frost: ['我呵了口气，冰晶居然开花了。', 'I breathed on it and the crystal bloomed.'],
  spyglass: ['镜头上那粒盐，是上次散步带回来的吧。', 'One grain of sea salt from our last walk.'],
  watch: ['镜片干净了，指针多走一步我都知道。', 'The glass is so clear I can see each tick.'],
} satisfies Record<Piece, [string, string]>

export const names = {
  zh: { homa: '护摩之杖', bell: '招魂小铜铃', haw: '糖葫芦长枪', lamp: '幽幽提灯杖',
    fan: '乾坤泰卦纸折扇', broom: '星夜魔法扫帚', paw: '霓虹像素猫爪棒',
    dragon: '匣里灭辰',
    crimson: '绯红仪仗枪',
    jade: '和璞青玉灵枪',
    bamboo: '竹影游侠杖',
    frost: '霜雪冰晶魔杖',
    spyglass: '海风千纸鹤望远镜',
    watch: '月兔怀表放大镜',
  },
  en: { homa: 'Staff of Homa', bell: 'Little Spirit Bell', haw: 'Tanghulu Lance', lamp: 'Wisp Lantern Staff',
    fan: 'Heaven & Earth Fan', broom: 'Starlit Broom', paw: 'Neon Pixel Paw',
    dragon: 'Ember Dragon',
    crimson: 'Vermilion Standard',
    jade: 'Spirit Jade',
    bamboo: 'Wanderer’s Bamboo',
    frost: 'Frost Prism',
    spyglass: 'Paper Crane Spyglass',
    watch: 'Moon Hare Loupe',
  },
}
export const stories = {
  zh: {
    homa: ['别吹！灯芯里睡着一只红蝴蝶。', '它在前面引路，红光刚好照亮两双鞋。', '每亮一只红蝶，就算我给你鼓一次掌！'],
    bell: ['叮！听见没？檐角那只也回了一声。', '隔着一座桥，我也认得你的铃声。', '开场铃，收场铃，中间的全是喝彩！'],
    haw: ['数好了，五颗山楂。嗯？怎么只剩四颗？', '走到巷口的糖摊，咱们给它添一颗！', '猜对了分你一颗，猜错了？分你两颗！'],
    lamp: ['阿飘，飞慢些！灯影都转晕啦。', '你提灯，我捉影子，阿飘负责数星星。', '阿飘举起小灯，偷偷照亮了下一步。'],
    fan: ['乾在下，坤在上，扇出一阵好春风。', '借一扇风，把梅香送到山那头。', '一扇开，花雨来！看准了再接。'],
    broom: ['扫下来的星屑，留给你写信。', '今天不走近路，咱们绕月亮一圈。', '扫帚竖好啦，终点线就画在这儿。'],
    dragon: ['金鳞底下，藏着半簇龙焰。', '这回让龙火给夜路掌灯。', '龙尾一摆，正好划出起跑线。'],
    crimson: ['一抖红缨，巡游就要开始啦。', '红绸跟在风后面认路。', '听鼓点，红绸落下就出发。'],
    jade: ['听，玉里的山泉刚刚醒了。', '玉光照见一条苔青的小径。', '玉叶落地之前，要接住哦。'],
    bamboo: ['葫芦装的是酸梅汤。要来一口吗？', '一路竹影，我拿杖子打拍子。', '听见葫芦响了？轮到你啦！'],
    frost: ['接好，六角的雪花糖！', '一脚一朵霜花，回来的路不会忘。', '小心，星星落在手心会化。'],
    spyglass: ['纸鹤找到了远处的白帆。', '海平线抬高一点，就能看见家了。', '看准啦，下一朵云像只船。'],
    watch: ['分针走过的地方，有一串兔爪印。', '放大镜下，每粒沙都是一座岛。', '滴答，下一秒就是破案时间！'],
    paw: ['按一下肉垫，屋里多了一小格粉色。', '猫爪印一闪一闪，带咱们钻进霓虹小巷。', '三、二、一，猫爪给你一个击掌！'],
  },
  en: {
    homa: ['Shh! A red butterfly is asleep in the wick.', 'A little red glow lights the way for two pairs of shoes.', 'Each red butterfly is a tiny round of applause!'],
    bell: ['Ting! Did you hear the bell on the eaves answer?', 'I’d know your bell from across the bridge.', 'One ring to start, one to finish. The rest are cheers!'],
    haw: ['Five hawthorns. Wait, who ate the fifth?', 'Let’s stop at the candy stall and add one more.', 'One berry if you guess right. Wrong? Take two!'],
    lamp: ['Easy, Wisp! Your shadow is getting dizzy.', 'You take the lamp. I’ll catch shadows. Wisp can count stars.', 'Wisp lifts the lantern to show you the next move.'],
    fan: ['Heaven below, earth above. A little breeze brings spring.', 'One flick sends plum perfume over the hill.', 'A flick of my fan and the petals fall. Ready?'],
    broom: ['Save the stardust for your next letter.', 'No shortcuts today. Let’s go around the moon.', 'I’ve set the broom down to mark the finish line.'],
    dragon: ['A little flame sleeps under each golden scale.', 'Let dragon fire light our path.', 'One tail flick marks the starting line.'],
    crimson: ['One flutter of red and the parade begins.', 'The red silk follows the breeze.', 'Go when the ribbon drops on the beat.'],
    jade: ['Hear that? A spring woke inside the jade.', 'Green light reveals a mossy path.', 'Catch the jade leaves before they fall.'],
    bamboo: ['Plum juice in the gourd. A sip?', 'I’ll tap out a rhythm in the bamboo shade.', 'The gourd rattled. Your turn!'],
    frost: ['Catch a six-pointed snow candy!', 'Frost flowers mark our steps home.', 'Stars melt in your hand. Be quick!'],
    spyglass: ['The paper crane spotted a white sail.', 'Lift it a little. There’s home beyond the waves.', 'Aim high. The next cloud is a ship.'],
    watch: ['Paw prints follow the minute hand.', 'Each grain of sand becomes an island.', 'Tick tock. One second to solve it!'],
    paw: ['Press the pad for a little square of pink.', 'Follow those blinking paw prints into the neon alley.', 'Three, two, one. A high five from the paw!'],
  },
}

export function remark(code: Piece, language: 'zh' | 'en', moment: 0 | 1 | 2, outfit?: OutfitId) {
  if (code === 'frost' && outfit === 'techwear') return language === 'zh' ? '你看，红披肩上多了一圈雪花滚边！' : 'Look! My red cape has a new trim of snowflakes!'
  if (code === 'frost' && outfit === 'reindeer') return language === 'zh' ? '小鹿铃一响，杖尖落下一场初雪！' : 'One sleigh bell and the first snow falls!'
  if (code === 'spyglass' && outfit === 'sailor') return language === 'zh' ? '这封海风来信，我从镜筒里读到了。' : 'I can read the sea breeze’s letter through this lens.'
  if (code === 'watch' && outfit === 'detective') return language === 'zh' ? '案发时间？兔脚印停在了三点一刻！' : 'Time of the crime? The tracks stop at a quarter past three!'
  if (code === 'watch' && outfit === 'bunny') return language === 'zh' ? '嘘，我的兔耳朵听见表里的月亮在跳。' : 'My long ears hear a moon ticking inside the watch.'
  if (code === 'haw' && moment === 0 && outfit === 'patisserie') return language === 'zh' ? '围裙系好了，第一颗送给今天的小帮厨！' : 'Apron tied! The first berry goes to my kitchen helper.'
  if (code === 'broom' && outfit === 'witch') return language === 'zh' ? '帽檐压好，今夜的魔女带你追流星！' : 'Hats down! Your witch is taking you after a shooting star.'
  if (code === 'paw' && outfit === 'neon') return language === 'zh' ? '我的霓虹裙摆和猫爪，刚好闪成一对！' : 'My neon skirt and this paw blink in perfect time!'
  return stories[language][code][moment]
}
