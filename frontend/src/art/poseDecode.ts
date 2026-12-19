import type { OutfitId } from '../api'
import { lifePoses, roomPoseImage, stride } from '../roomActions.ts'

// A bounded cache keeps the current walk and everyday poses ready. Failed
// decodes are evicted so a later interaction can retry after reconnecting.
const images = new Map<string, { image: HTMLImageElement; ready: Promise<void> }>()

export function decodePose(src: string, priority: 'low' | 'auto' = 'auto') {
  let entry = images.get(src)
  if (entry) {
    if (priority === 'auto') entry.image.fetchPriority = priority
    images.delete(src)
  } else {
    const image = new Image()
    image.fetchPriority = priority
    image.decoding = 'async'
    image.src = src
    const ready = image.decode().catch(error => {
      if (images.get(src)?.image === image) images.delete(src)
      throw error
    })
    entry = { image, ready }
  }
  images.set(src, entry)
  if (images.size > 18) images.delete(images.keys().next().value!)
  return entry.ready
}

export function everydayImages(outfit: OutfitId, reduced: boolean) {
  const poses = [...(reduced ? [] : stride), ...lifePoses, 'sit', 'sip', 'lie'] as const
  return poses.map(pose => roomPoseImage(outfit, pose))
}

export function warmOutfit(outfit: OutfitId) {
  const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (network?.saveData) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const urls = everydayImages(outfit, reduced)
  let index = 0
  let stopped = false
  let idle: number | undefined
  // Decode one image per idle slot, giving foreground requests priority.
  async function next() {
    if (stopped || index === urls.length) return
    if (document.hidden) {
      document.addEventListener('visibilitychange', schedule, { once: true })
      return
    }
    try { await decodePose(urls[index++], 'low') } catch { /* Optional warmup. */ }
    if (!stopped && index < urls.length) schedule()
  }
  function schedule() {
    if (window.requestIdleCallback) idle = window.requestIdleCallback(next, { timeout: 500 })
    else timer = window.setTimeout(next, 90)
  }
  let timer = window.setTimeout(schedule, 450)
  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', schedule)
    window.clearTimeout(timer)
    if (idle !== undefined) window.cancelIdleCallback(idle)
  }
}
