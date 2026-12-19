import type { Language } from './copy'

export const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ']

export function bookCopy(language: Language) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  return {
    title: t('我们的回忆', 'Our memories'),
    bond: t('羁绊', 'Our bond'),
    toggle: t('展开回忆册', 'Open scrapbook'),
    fold: t('合上回忆册', 'Close scrapbook'),
    preview: t('重温「雨夜归人」', 'Watch A Rainy Homecoming'),
    tabs: {
      stages: t('羁绊足迹', 'Milestones'),
      moments: t('共同经历', 'Moments'),
      card: t('梅花诗笺', 'Cards'),
      settings: t('陪伴设置', 'Settings'),
    },
    stages: [
      t('初次相遇', 'Our First Hello'), t('渐渐熟悉', 'Familiar Footsteps'),
      t('老朋友', 'Old Friends'), t('心有灵犀', 'In Tune'),
      t('灯火相伴', 'A Light Left On'), t('梅下之约', 'Under the Plum Tree'),
      t('岁岁相逢', 'Year After Year'), t('风中落梅', 'Petals in the Wind'),
    ],
    rewards: [
      t('初见小记', 'A first impression'), t('熟悉的问候', 'A familiar greeting'),
      t('专属称呼与悄悄话', 'A name and a secret'), t('默契的迎接', 'A greeting of our own'),
      t('写给你的第一封信', 'My first letter to you'), t('梅树下的午后', 'An afternoon in bloom'),
      t('藏在袖口的故事', 'The story up my sleeve'), t('特别终章', 'Our epilogue'),
    ],
    counts: (d: string, k: string) => t('相伴 ' + d + ' 天 · ' + k + ' 种经历', d + (d === '1' ? ' day' : ' days') + ' together · ' + k + (k === '1' ? ' activity' : ' activities')),
    dayCount: (d: string) => t('相伴 ' + d + ' 天', d + (d === '1' ? ' day' : ' days') + ' together'),
    needs: t('解锁条件', 'To unlock'),
    note: t('每天一起玩一次，或在房间陪她一分钟，就算相伴一天。无需连续，已点亮的花不会熄灭。',
      'Play together or spend one minute in the room to count a day. Days needn’t be consecutive. Once a flower opens, it stays open.'),
    categories: [t('照顾', 'Care'), t('聊天', 'Chat'), t('送礼', 'Gifts'), t('料理', 'Cooking'), t('散步', 'Outings'), t('剧情', 'Stories'), t('拍照', 'Photos')],
    unlocked: t('已解锁', 'Unlocked'), locked: t('未解锁', 'Locked'),
    reward: t('纪念徽章 · 风中落梅', 'Keepsake · Petals in the Wind'),
    firstGift: t('第一份礼物', 'Your first gift'),
    memoryTypes: {
      gift: t('送给她的礼物', 'A gift for her'), food: t('投喂', 'A treat'), cook: t('亲手做的', 'Homemade'),
      outfit: t('换上新衣', 'Dressing up'), outing: t('一起去过', 'A walk together'), encounter: t('散步奇遇', 'A chance encounter'),
      story: t('主线故事', 'A chapter together'), letter: t('信里的故事', 'Inside the letter'),
      photo: t('镜头里的她', 'A snapshot'), reply: t('回家时的话', 'A homecoming'), milestone: t('纪念日', 'A special date'),
      promise: t('兑现的约定', 'A promise kept'),
    } as Record<string, string>,
    empty: t('等下一次散步、送礼或拍照，这里就会多一段回忆。', 'Our next walk, gift or photo will leave a memory here.'),
    more: t('翻看更多', 'Show more'),
    first: t('最初', 'First'), recent: t('最近', 'Latest'),
    name: t('希望她怎么称呼你？', 'What should she call you?'),
    aliasHelp: t('最多 16 个字符，可以随时清除。成为「老朋友」后，她会在日常问候里叫你的名字。', 'Up to 16 characters. Clear it anytime. She’ll use it in greetings from Old Friends onward.'),
    placeholder: t('填一个你喜欢的昵称', 'Your nickname'),
    clear: t('清除昵称', 'Clear nickname'), save: t('保存设置', 'Save settings'),
    saving: t('正在保存…', 'Saving…'), saved: t('已保存，回到房间即可生效。', 'Saved. You’ll see your changes back in the room.'),
    invalid: t('昵称不能超过 16 个字符。', 'Use at most 16 characters.'),
    autonomy: t('自主生活', 'Life around the room'),
    autonomyHint: t('空闲时，她会自己走动、看书或小睡。', 'Let her wander, read or nap while you’re idle.'),
    greetings: t('回家迎接', 'Welcome me home'),
    greetingHint: t('离开一阵再回来，她会走近你，聊上几句。', 'She’ll greet you when you return after a while.'),
    loading: t('正在翻开回忆册…', 'Opening the scrapbook…'),
  }
}
