import type { OutfitId } from './api'
import type { Language } from './copy'

export const movementCopy = {
  en: { move: 'Tap the floor to walk', keys: 'Arrow keys or WASD', poses: 'Outfit poses' },
  zh: { move: '点地面走动', keys: '方向键或 WASD', poses: '服装动作' },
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
} as const satisfies Record<OutfitId, ReadonlyArray<readonly [string, string, string]>>

export type RoomAction = (typeof repertoire)[OutfitId][number][0]

export function roomPoseImage(outfit: OutfitId, pose: RoomAction | 'walk' | 'walk-pass') {
  return '/assets/hutao/actions/' + outfit + '/' + pose + '.webp'
}

export function getRoomActions(outfit: OutfitId, language: Language) {
  return repertoire[outfit].map(([id, zh, en]) => ({
    id, label: language === 'zh' ? zh : en, src: roomPoseImage(outfit, id),
  }))
}
