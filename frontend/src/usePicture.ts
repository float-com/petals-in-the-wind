import { useEffect, useState } from 'react'
import { request } from './api'

export function usePicture(art: string, photo?: { id: number }) {
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{ key: string; image: HTMLImageElement | null }>()
  const id = photo?.id
  const key = (id ? 'photo-' + id : art) + ':' + retry
  useEffect(() => {
    if (!id && !art) return
    const controller = new AbortController()
    const { signal } = controller
    async function read() {
      let url: string | undefined
      try {
        const image = new Image()
        if (id) {
          const file = await request('/photos/' + id + '/image', { signal, responseType: 'blob' })
          if (signal.aborted) return
          url = URL.createObjectURL(file)
        }
        image.src = url ?? art
        await image.decode()
        if (!signal.aborted) setResult({ key, image })
      } catch {
        if (!signal.aborted) setResult({ key, image: null })
      } finally {
        if (url) URL.revokeObjectURL(url)
      }
    }
    void read()
    return () => controller.abort()
  }, [key, id, art])
  return { image: result?.key === key ? result.image : undefined, reload: () => setRetry(n => n + 1) }
}
