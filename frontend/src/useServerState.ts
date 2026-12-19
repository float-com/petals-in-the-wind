import { useReconnect } from './useConnection'
import { useCallback, useEffect, useRef, useState } from 'react'
import { request, errorMessage } from './api'
import { useLanguage } from './i18n'

export function useServerState<T>(path: string, date?: string, seed?: T) {
  const { language } = useLanguage()
  const [data, setData] = useState<T | undefined>(seed)
  const initial = useRef({ date, language, seed })
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const version = useRef(0)
  const [received, setReceived] = useState(seed ? Date.now : 0)
  function sync(value: T) {
    version.current++
    setData(value)
    setReceived(Date.now())
    setError('')
  }
  const refresh = useCallback(() => setReload(value => value + 1), [])
  useReconnect(refresh)
  useEffect(() => {
    if (initial.current.seed && initial.current.date === date && initial.current.language === language && !reload) return
    initial.current.seed = undefined
    const id = ++version.current
    const controller = new AbortController()
    request<T>(path, { language, signal: controller.signal })
      .then(result => { if (id === version.current) sync(result) })
      .catch(error => { if (!controller.signal.aborted && id === version.current) setError(errorMessage(error, language)) })
    return () => controller.abort()
  }, [path, date, language, reload])
  return { data, sync, error, received, refresh }
}

export function useSeconds(received: number, seconds = 0) {
  const [now, setNow] = useState(Date.now)
  const end = received + seconds * 1000
  useEffect(() => {
    if (end <= Date.now()) {
      setNow(Date.now())
      return
    }
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= end) window.clearInterval(timer)
    }, 250)
    return () => window.clearInterval(timer)
  }, [end])
  return Math.max(0, Math.ceil((end - Math.max(now, received)) / 1000))
}
