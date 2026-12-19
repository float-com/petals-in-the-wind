import { useCallback, useEffect, useRef, useState } from 'react'
import { checkService, disconnected, reconnected } from './connectivity'

export function useConnection() {
  const [lost, setLost] = useState(() => !navigator.onLine)
  const [checking, setChecking] = useState(false)
  const [restored, setRestored] = useState(false)
  const probe = useRef<AbortController>()

  const check = useCallback(async () => {
    if (probe.current) return
    const controller = new AbortController()
    probe.current = controller
    setChecking(true)
    const timer = window.setTimeout(() => controller.abort(), 6000)
    const reachable = await checkService(controller.signal)
    window.clearTimeout(timer)
    if (probe.current !== controller) return
    probe.current = undefined
    setChecking(false)
    if (reachable) {
      setLost(false)
      setRestored(true)
      window.dispatchEvent(new Event(reconnected))
    }
  }, [])

  useEffect(() => {
    function fail() {
      probe.current?.abort()
      probe.current = undefined
      setChecking(false)
      setLost(true)
      setRestored(false)
    }
    window.addEventListener('offline', fail)
    window.addEventListener(disconnected, fail)
    return () => {
      window.removeEventListener('offline', fail)
      window.removeEventListener(disconnected, fail)
      probe.current?.abort()
      probe.current = undefined
    }
  }, [])

  useEffect(() => {
    if (!lost) return
    window.addEventListener('online', check)
    const timer = window.setInterval(() => {
      if (navigator.onLine && !document.hidden) void check()
    }, 15000)
    return () => {
      window.removeEventListener('online', check)
      window.clearInterval(timer)
    }
  }, [lost, check])

  useEffect(() => {
    if (!restored) return
    const timer = window.setTimeout(() => setRestored(false), 6000)
    return () => window.clearTimeout(timer)
  }, [restored])
  return { lost, checking, restored, check }
}

// A lost write can commit even if the preceding read succeeded. Revalidate
// visible snapshots after a health check, without replaying the action.
export function useReconnect(refresh: () => void) {
  useEffect(() => {
    window.addEventListener(reconnected, refresh)
    return () => window.removeEventListener(reconnected, refresh)
  }, [refresh])
}
