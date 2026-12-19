import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { questLinks } from './questLinks'

const targets = new Set(Object.values(questLinks).filter(link => link.includes('#')))

// React mounts the destination after a lazy chunk or API response. Resolve the
// anchor then, once per navigation, instead of moving focus during later refreshes.
export function useQuestTarget(ready = true) {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (!ready || !targets.has(pathname + hash) || hash === '#snacks' || hash === '#checkin') return
    const section = document.getElementById(hash.slice(1))
    section?.focus({ preventScroll: true })
    section?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [ready, pathname, hash, key])
}
