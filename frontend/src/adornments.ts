import type { BackgroundId, OutfitId } from './api'
import type { Piece } from './curios'

export const accessories = ['blossom', 'crown', 'monocle', 'goggles', 'tassel', 'scarf'] as const
export const auras = ['butterflies', 'moon', 'petals', 'cranes', 'fireflies', 'pixel'] as const
export type Accessory = typeof accessories[number]
export type Aura = typeof auras[number]
export type Trinket = Accessory | Aura
export interface Styling { accessory?: Accessory | null; aura?: Aura | null }
export interface Look extends Styling {
  slot: number; revision: number; name: string; outfit: OutfitId; background: BackgroundId; carry: Piece | null
}
export interface Style extends Styling {
  owned: Trinket[]
  prices: Partial<Record<Trinket, number>>
  gifts: Partial<Record<Trinket, string>>
  revision: number
  plans: Look[]
}
export const trinkets: Record<Trinket, [string, string]> = {
  blossom: ['绯红梅花发冠', 'Scarlet Plum Comb'],
  crown: ['鎏金小皇冠', 'Gilded Tiara'],
  monocle: ['单片侦探眼镜', 'Detective’s Monocle'],
  goggles: ['赛博霓虹护目镜', 'Neon Goggles'],
  tassel: ['流苏红梅耳坠', 'Plum Tassel Earring'],
  scarf: ['飘逸暖红围巾', 'Warm Crimson Scarf'],
  butterflies: ['护摩赤蝶环绕', 'Ember Butterflies'],
  moon: ['金色星月光晕', 'Moon and Stars'],
  petals: ['飘舞落梅花瓣', 'Drifting Plum Petals'],
  cranes: ['浮空折纸小鹤', 'Paper Cranes'],
  fireflies: ['暖灯萤火光尘', 'Lantern Fireflies'],
  pixel: ['像素小猫光斑', 'Pixel Kittens'],
}
export function isAccessory(key: Trinket): key is Accessory {
  return accessories.some(item => key === item)
}
