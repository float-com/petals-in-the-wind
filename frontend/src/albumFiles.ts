import type { Styling } from './adornments'
import type { OutfitId, BackgroundId } from './api'
import { saveStorageKey } from './saveStorage.ts'

export interface Photo extends Styling {
  outfit?: OutfitId
  background?: BackgroundId
  id: number
  token: string
  created_at: string
  date: string
  favorite: boolean
  line_id: number
  has_image: boolean
}

const webp = /^data:image\/webp;base64,[a-zA-Z0-9+/]+={0,2}$/
const keyFor = (token: string, scope: string | null) => saveStorageKey('photo.' + token, scope)

export function hasLocalPhotos(scope: string | null) {
  const prefix = keyFor('', scope)
  try {
    for (let i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i)?.startsWith(prefix)) return true
    }
  } catch { /* storage disabled */ }
  return false
}

export function localPhoto(photo: Photo, scope: string | null) {
  try { return localStorage.getItem(keyFor(photo.token, scope)) } catch { return null }
}

export function forgetLocal(photo: Photo, scope: string | null) {
  try { localStorage.removeItem(keyFor(photo.token, scope)) } catch { /* storage disabled */ }
}

export function imageFor(photo: Photo, scope: string | null) {
  if (photo.has_image) return '/api/photos/' + photo.id + '/image'
  const src = localPhoto(photo, scope)
  return src && webp.test(src) ? src : null
}

// Use only tokens returned by the active save. A failed upload must never
// remove a local picture or prevent another card from being restored.
export async function syncPhotos(
  photos: Photo[], scope: string | null,
  upload: (id: number, data: Blob) => Promise<Photo>,
  active: () => boolean,
) {
  let changed = false
  let failure: unknown
  for (const photo of photos) {
    if (!active()) break
    const src = localPhoto(photo, scope)
    if (!src) continue
    try {
      if (!webp.test(src)) throw new Error()
      const raw = atob(src.slice(src.indexOf(',') + 1))
      const bytes = Uint8Array.from(raw, c => c.charCodeAt(0))
      const saved = await upload(photo.id, new Blob([bytes], { type: 'image/webp' }))
      if (!active()) break
      if (!saved.has_image || saved.token !== photo.token) throw new Error()
      if (localPhoto(photo, scope) === src) forgetLocal(photo, scope)
      changed ||= !photo.has_image
    } catch (error) {
      failure = error
    }
  }
  return { changed, failure }
}
