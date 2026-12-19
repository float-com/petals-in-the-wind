import { useReconnect } from './useConnection'
import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, request, type Character, type OutfitId } from './api'
import type { Language } from './copy'
import { roomPoseImage } from './roomActions'
import { useLanguage } from './i18n'

import portrait from './art/web/hutao-portrait.webp'
import shy from './art/web/hutao-shy.webp'
import sleep from './art/web/hutao-sleep.webp'
import shrine from './art/web/shrine-maiden.webp'
import magical from './art/web/magical-girl.webp'
import christmas from './art/web/christmas.webp'
import shrineCollage from './art/web/hutao-shrine.webp'
import magicalCollage from './art/web/hutao-magical.webp'
import christmasCollage from './art/web/hutao-christmas.webp'

export const storyArt = {
  default: portrait, shy, sleep,
}

export const outfitArt: Record<OutfitId, string> = {
  default: storyArt.default,
  pajamas: shrine,
  gothic: magical,
  techwear: christmas,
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
  pajamas: shrineCollage,
  gothic: magicalCollage,
  techwear: christmasCollage,
}

export type ItemType = 'food' | 'gift' | 'furniture' | 'ingredient'
export type Effect = 'hunger' | 'mood' | 'intimacy'
export type FurnitureCode = import('./art/WorkshopArt').WorkshopCode | 'wooden_table' | 'red_lantern' | 'plum_bonsai' | 'bookshelf' | 'rug' | 'bed' | 'chair' | 'tea_table'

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

export interface Plan { slot: number; name: string; revision: number; count: number }
export interface RoomLayout {
  presets: Plan[]
  furniture: Furniture[]
  wall: import('./wall').Wall
  bouquet: { pair: import('./art/Bouquet').Pair; table: 'tea_table' | 'wooden_table' } | null
}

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

export function useLocalizedData<T>(path: string, revision?: unknown, seed?: T) {
  const { language } = useLanguage()
  type Snapshot = { data: T; language: Language; version: number }
  const [value, setValue] = useState<Snapshot | undefined>(seed ? { data: seed, language, version: 0 } : undefined)
  const generation = useRef(0)
  const initial = useRef({ seed, language })
  const [failure, setFailure] = useState<{ error: unknown; language: Language }>()
  const [version, setVersion] = useState(0)
  const refresh = useCallback(() => setVersion(current => current + 1), [])

  useReconnect(refresh)
  useEffect(() => {
    if (initial.current.seed && language === initial.current.language && !version) return
    initial.current.seed = undefined
    const forRead = ++generation.current
    const controller = new AbortController()
    request<T>(path, { language, signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted || generation.current !== forRead) return
        setValue({ data, language, version })
        setFailure(undefined)
      })
      .catch(error => {
        if (!controller.signal.aborted && generation.current === forRead) setFailure({ error, language })
      })
    return () => controller.abort()
  }, [path, language, version, revision])

  const readAtRender = generation.current
  return {
    data: value?.language === language ? value.data : undefined,
    lastData: value?.data,
    syncing: value?.version !== version,
    replace(data: T) {
      // A completed write is newer than any read already under way.
      if (generation.current === readAtRender) {
        generation.current++
        setValue({ data, language, version })
        setFailure(undefined)
      } else refresh()
    },
    error: failure?.language === language ? errorMessage(failure.error, language) : '',
    refresh,
  }
}
