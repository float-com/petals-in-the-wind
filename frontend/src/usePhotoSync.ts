import { useEffect, useState } from 'react'
import type { GameControls } from './App'
import { hasLocalPhotos, syncPhotos, type Photo } from './albumFiles'
import { request } from './api'
import { useLanguage } from './i18n'

export function usePhotoSync({ saveScope, isActive }: GameControls, album?: {
  photos?: Photo[]; refresh?: () => void; onSynced?: () => void
}) {
  const { language } = useLanguage()
  const { photos, refresh, onSynced } = album ?? {}
  const [syncing, setSyncing] = useState(false)
  const [failure, setFailure] = useState<unknown>()
  useEffect(() => {
    setSyncing(false)
    setFailure(undefined)
    // On room entry there is no extra network request for new saves.
    if ((refresh && !photos) || !hasLocalPhotos(saveScope)) return
    const controller = new AbortController()
    const { signal } = controller
    const active = () => !signal.aborted && isActive()
    async function restore() {
      if (!active()) return
      setSyncing(true)
      const cards = photos ?? (await request<{ photos: Photo[] }>('/photos/list', { language, signal })).photos
      const result = await syncPhotos(cards, saveScope,
        (id, body) => request<Photo>('/photos/' + id + '/image', { language, signal, method: 'PUT', body }), active)
      if (!active()) return
      if (result.changed) (refresh ?? onSynced)?.()
      setFailure(result.failure)
    }
    void restore().catch(error => { if (active()) setFailure(error) })
      .finally(() => { if (active()) setSyncing(false) })
    return () => controller.abort()
  }, [saveScope, isActive, language, photos, refresh, onSynced])
  return { syncing, syncFailure: failure }
}
