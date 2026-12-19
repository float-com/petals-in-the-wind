import type { OutfitId } from './api'
import type { Language } from './copy'

export const movementCopy = {
  en: { move: 'Tap the floor to walk', shortMove: 'Tap floor', keys: 'Arrow keys or WASD', poses: 'Outfit poses', daily: 'Everyday moments',
    labels: ['Nap', 'Wake up', 'Read', 'Write a poem', 'Look outside', 'Welcome'] },
  zh: { move: '点地面走动', shortMove: '点地面走动', keys: '方向键或 WASD', poses: '服装动作', daily: '生活动作',
    labels: ['抱着打盹', '揉揉眼睛', '翻一本书', '提笔写诗', '望向窗外', '迎你回家'] },
}

// Each entry refers to a separate full-body illustration in the outfit's asset folder.
const repertoire = {
  default: [
    ['wave', '招招手', 'Wave hello'], ['heart', '指尖比心', 'Make a heart'],
    ['peek', '扮鬼脸', 'Make a face'], ['hug', '抱抱小幽灵', 'Hug the ghost'],
    ['sleep', '打个盹', 'Take a nap'],
  ],
  pajamas: [
    ['pray', '合掌祈福', 'Say a prayer'], ['bell', '摇神乐铃', 'Ring the bells'],
    ['sweep', '扫扫庭院', 'Sweep the yard'], ['fortune', '抽支御签', 'Draw a fortune'],
    ['bow', '鞠个躬', 'Take a bow'],
  ],
  gothic: [
    ['cast', '挥杖施法', 'Cast a spell'], ['moon', '拥抱月亮', 'Hug the moon'],
    ['twirl', '提裙转圈', 'Twirl the skirt'], ['star', '托起星星', 'Lift a star'],
    ['wink', '眨眼敬礼', 'Wink and salute'],
  ],
  techwear: [
    ['gift', '递上礼物', 'Give a present'], ['cocoa', '喝口可可', 'Sip cocoa'],
    ['snowman', '抱抱雪人', 'Hug a snowman'], ['stocking', '举起圣诞袜', 'Lift a stocking'],
    ['cheer', '拍手欢呼', 'Give a cheer'],
  ],
  reindeer: [
    ['ring', '摇响金铃', 'Jingle the bell'], ['wreath', '举起花环', 'Show the wreath'],
    ['cane', '抱拐杖糖', 'Hug a candy cane'], ['tree', '捧圣诞树', 'Hold a tiny tree'],
    ['cookie', '姜饼贴贴', 'Cuddle a cookie'],
  ],
  jade: [
    ['parasol', '撑起纸伞', 'Open the parasol'], ['fan', '团扇掩笑', 'Hide a smile'],
    ['lotus', '送你一朵莲', 'Offer a lotus'], ['dance', '水袖轻舞', 'Dance in silk'],
    ['tea', '品一口茶', 'Sip tea'],
  ],
  detective: [
    ['inspect', '寻找线索', 'Look for clues'], ['notes', '记下疑点', 'Take notes'],
    ['clue', '找到钥匙', 'Find the key'], ['case', '真相大白', 'Solve the case'],
    ['mail', '递上密信', 'Pass a secret note'],
  ],
  sailor: [
    ['salute', '向你敬礼', 'Salute'], ['boat', '放纸船', 'Launch a paper boat'],
    ['scope', '眺望远方', 'Scan the horizon'], ['shell', '听海的声音', 'Listen to a shell'],
    ['buoy', '抱救生圈', 'Grab a life ring'],
  ],
  patisserie: [
    ['whisk', '打发奶油', 'Whip cream'], ['cake', '端上蛋糕', 'Serve the cake'],
    ['pipe', '挤朵奶油花', 'Pipe a swirl'], ['berry', '抱抱草莓', 'Hug a berry'],
    ['taste', '偷偷尝一口', 'Sneak a taste'],
  ],
  witch: [
    ['broom', '骑扫帚', 'Ride a broom'], ['potion', '调制魔药', 'Brew a potion'],
    ['spell', '翻开魔法书', 'Read a spell'], ['crystal', '水晶球占卜', 'Read the orb'],
    ['cat', '抱抱黑猫', 'Cuddle a kitten'],
  ],
  neon: [
    ['playpad', '开一局', 'Start a game'], ['peace', '眨眼比耶', 'Flash a V'],
    ['beat', '跟着节拍', 'Feel the beat'], ['holo', '召唤像素猫', 'Summon a pixel cat'],
    ['paw', '猫爪出击', 'Paws up'],
  ],
  bunny: [
    ['pillow', '抱月入梦', 'Hug the moon'], ['yawn', '打个哈欠', 'Yawn'],
    ['stretch', '伸个懒腰', 'Stretch'], ['milk', '喝杯牛奶', 'Drink milk'],
    ['rabbit', '抱抱小兔', 'Snuggle a bunny'],
  ],
} as const satisfies Record<OutfitId, ReadonlyArray<readonly [string, string, string]>>

export const lifePoses = ['doze', 'wake', 'read', 'write', 'window', 'welcome'] as const
export type LifePose = typeof lifePoses[number]
export const cottagePoses = ['sit', 'sip', 'lie', 'glance', 'tiptoe', 'water', 'rise', 'reach', 'swing'] as const
export const stride = ['stride1', 'stride2', 'stride3', 'stride4', 'stride5', 'stride6'] as const
export type RoomAction = typeof cottagePoses[number] | (typeof repertoire)[OutfitId][number][0] | LifePose
type DressedOutfit = Exclude<OutfitId, 'default'>

// Keep reaction sprites in the same outfit, including in games and on outings.
export const dressedReactions = {
  pajamas: { wave: 'bell', shy: 'bow', heart: 'pray', sleep: 'doze' },
  gothic: { wave: 'cast', shy: 'wink', heart: 'moon', sleep: 'doze' },
  techwear: { wave: 'cheer', shy: 'cocoa', heart: 'snowman', sleep: 'doze' },
  reindeer: { wave: 'ring', shy: 'cookie', heart: 'wreath', sleep: 'sleep' },
  jade: { wave: 'dance', shy: 'fan', heart: 'lotus', sleep: 'sleep' },
  detective: { wave: 'case', shy: 'inspect', heart: 'mail', sleep: 'sleep' },
  sailor: { wave: 'salute', shy: 'shell', heart: 'boat', sleep: 'sleep' },
  patisserie: { wave: 'whisk', shy: 'taste', heart: 'cake', sleep: 'sleep' },
  witch: { wave: 'broom', shy: 'crystal', heart: 'cat', sleep: 'sleep' },
  neon: { wave: 'peace', shy: 'paw', heart: 'holo', sleep: 'sleep' },
  bunny: { wave: 'stretch', shy: 'yawn', heart: 'rabbit', sleep: 'sleep' },
} as const satisfies {
  [K in DressedOutfit]: Record<'wave' | 'heart' | 'shy', (typeof repertoire)[K][number][0]>
    & { sleep: 'sleep' | 'doze' }
}

export function roomPoseImage(outfit: OutfitId, pose: RoomAction | typeof stride[number] | 'idle' | 'walk' | 'walk-pass') {
  const sprite = pose === 'swing' ? 'sit' :
    pose === 'glance' || pose === 'water' ? 'window' : pose === 'rise' ? 'wake' :
    pose === 'tiptoe' || pose === 'reach' ? 'welcome' :
    pose === 'sleep' && outfit !== 'default' ? dressedReactions[outfit].sleep : pose
  return '/assets/hutao/actions/' + outfit + '/' + sprite + '.webp'
}

export function getRoomActions(outfit: OutfitId, language: Language) {
  return repertoire[outfit].map(([id, zh, en]) => ({
    id, label: language === 'zh' ? zh : en, src: roomPoseImage(outfit, id),
  }))
}
