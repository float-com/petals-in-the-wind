export const disconnected = 'hutao:disconnected'
export const reconnected = 'hutao:reconnected'

export const networkWords = {
  zh: {
    offline: '连接中断。请留在本页，等恢复后核对进度再操作。',
    checking: '正在检查连接…', check: '检查连接',
    saved: '连接已恢复。请核对进度，只重试未保存的操作。',
    retry: '重试上次摆放', discard: '放弃这次调整',
  },
  en: {
    offline: 'Connection lost. Stay here and check your progress before trying again.',
    checking: 'Checking connection…', check: 'Check connection',
    saved: 'Back online. Check your progress and retry any missing changes.',
    retry: 'Retry last placement', discard: 'Discard change',
  },
}

export function temporaryFailure(status?: number) {
  return status === undefined || [502, 503, 504].includes(status)
}

export async function checkService(signal: AbortSignal): Promise<boolean> {
  // Probe the database as well as the web server. Never replay a game request.
  try {
    const response = await fetch('/api/health', { cache: 'no-store', signal })
    return response.ok && (await response.json())?.status === 'ok' && !signal.aborted
  } catch {
    return false
  }
}
