export const commands = [
  { id: 'feed', zh: '喂食', en: 'Feed', detail: ['挑一份点心', 'Pick a snack'], tags: '投喂 食物 food snack' },
  { id: 'wardrobe', zh: '换装', en: 'Change outfit', detail: ['打开衣柜', 'Open the wardrobe'], tags: '服装 衣服 衣柜 wardrobe dress' },
  { id: 'rhythm', zh: '节拍灯笼', en: 'Lantern Rhythm', detail: ['选择音游难度', 'Choose a tempo'], tags: '音游 音乐 节奏 song music game' },
  { id: 'study', zh: '一起自习', en: 'Study together', detail: ['开始或继续 25 分钟', 'Start or resume 25 minutes'], tags: '专注 计时 focus timer' },
  { id: 'promise', zh: '立约定', en: 'Make a promise', detail: ['打开约定笺', 'Open your promise note'], tags: '明天 约好 tomorrow plan' },
  { id: 'camera', zh: '拍照', en: 'Take a photo', detail: ['对好取景再按快门', 'Frame the shot, then press the shutter'], tags: '相机 照片 相片 camera shutter' },
  { id: 'light', zh: '切换主题', en: 'Switch theme', detail: ['暖纸、烛光或自动', 'Paper, candlelight or auto'], tags: '灯光 日间 夜读 暗色 lighting dark light' },
] as const

export type ActionId = typeof commands[number]['id']
export type Shortcut = { id: ActionId; token: string; take: () => boolean }

export function findCommands(input: string) {
  const terms = input.trim().normalize('NFKC').toLowerCase().split(/\s+/)
  return commands.filter(c => {
    const text = [c.zh, c.en, ...c.detail, c.tags].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })
}

export function nextCommand(index: number, delta: number, count: number) {
  return count ? (index + delta + count) % count : 0
}
