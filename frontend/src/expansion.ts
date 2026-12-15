import { useCallback, useEffect, useState } from 'react'
import { errorMessage, request, type Character, type OutfitId } from './api'
import type { Language } from './copy'
import { roomPoseImage } from './roomActions'
import { useLanguage } from './i18n'

const artRoot = '/assets/hutao/'

export const storyArt = {
  default: artRoot + 'hutao-portrait.png',
  shy: artRoot + 'hutao-shy.png',
  sleep: artRoot + 'hutao-sleep.png',
}

export const outfitArt: Record<OutfitId, string> = {
  default: storyArt.default,
  pajamas: artRoot + 'shrine-maiden.png',
  gothic: artRoot + 'magical-girl.png',
  techwear: artRoot + 'christmas.png',
  reindeer: roomPoseImage('reindeer', 'idle'),
  jade: roomPoseImage('jade', 'idle'),
  detective: roomPoseImage('detective', 'idle'),
  sailor: roomPoseImage('sailor', 'idle'),
  patisserie: roomPoseImage('patisserie', 'idle'),
  witch: roomPoseImage('witch', 'idle'),
  neon: roomPoseImage('neon', 'idle'),
  bunny: roomPoseImage('bunny', 'idle'),
}

export const outfitCollages: Partial<Record<OutfitId, string>> = {
  pajamas: artRoot + 'hutao-shrine.png',
  gothic: artRoot + 'hutao-magical.png',
  techwear: artRoot + 'hutao-christmas.png',
}

export type ItemType = 'food' | 'gift' | 'furniture' | 'ingredient'
export type Effect = 'hunger' | 'mood' | 'intimacy'
export type FurnitureCode = 'wooden_table' | 'red_lantern' | 'plum_bonsai' | 'bookshelf' | 'rug' | 'bed' | 'chair' | 'tea_table'

export function furnitureImage(code: string) {
  return '/assets/furniture/' + code + '.webp'
}

export interface ShopItem {
  code: string
  item_type: ItemType
  name: string
  description: string
  price: number
  owned: number
  effects: Partial<Record<Effect, number>>
}

export interface ShopCatalog { items: ShopItem[] }

export interface Furniture {
  code: FurnitureCode
  name: string
  position: string
  placed: boolean
  x: number
  y: number
  flipped: boolean
  placement: { x: number; y: number; min_x: number; max_x: number; min_y: number; max_y: number }
}

export interface RoomLayout { furniture: Furniture[] }

export interface Chapter {
  chapter: number
  title: string
  required_intimacy: number
  unlocked: boolean
  finished_at: string | null
  illustration: keyof typeof storyArt
  lines: Array<{ speaker: 'hutao' | 'you'; text: string }>
}

export interface StoryCatalog { chapters: Chapter[] }

export interface RewardResult {
  character: Character
  coins_earned: number
  exp_earned: number
}

export function useLocalizedData<T>(path: string, revision?: unknown) {
  const { language } = useLanguage()
  const [value, setValue] = useState<{ data: T; language: Language }>()
  const [failure, setFailure] = useState<{ error: unknown; language: Language }>()
  const [version, setVersion] = useState(0)
  const refresh = useCallback(() => setVersion(current => current + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    request<T>(path, { language, signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return
        setValue({ data, language })
        setFailure(undefined)
      })
      .catch(error => {
        if (!controller.signal.aborted) setFailure({ error, language })
      })
    return () => controller.abort()
  }, [path, language, version, revision])

  return {
    data: value?.language === language ? value.data : undefined,
    replace: (data: T) => setValue(current => current?.language === language ? { data, language } : current),
    error: failure?.language === language ? errorMessage(failure.error, language) : '',
    refresh,
  }
}
