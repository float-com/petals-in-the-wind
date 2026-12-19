import { saveStorageKey } from './saveStorage.ts'

export interface Counts { diaries: number; chats: number; photos: number; originals: number }
export interface ArchiveStatus extends Counts { snapshot: boolean; version: string; supported?: string[]; limit: number }
export interface Review extends Counts {
  version: string; level: number; created_at: string; sha256: string; confirmation: string
}

export const archiveHeaders = { 'X-Hutao-Archive': 'local' }

export function checkFile(file: Pick<File, 'name' | 'size'>, limit: number) {
  if (!/\.zip$/i.test(file.name) || !file.size) return 'format'
  return file.size > limit ? 'size' : null
}

export function uploadArchive(file: File, confirmation?: string) {
  return {
    method: 'POST',
    headers: {
      ...archiveHeaders, 'Content-Type': 'application/zip',
      ...(confirmation ? { 'X-Hutao-Confirm': confirmation } : {}),
    },
    body: file,
  }
}

export function archiveName(snapshot: boolean, now = new Date()) {
  const time = now.toISOString().slice(0, 19).replace(/[T:]/g, '-') + 'Z'
  return 'petals-' + (snapshot ? 'before-restore-' : 'save-') + time + '.zip'
}

// A previous game's opt-ins and transient input must not follow a restored save.
export function resetLocalSession() {
  try {
    for (const name of ['prefer-ai', 'chat-voice', 'round.ghost', 'round.blossom']) {
      sessionStorage.removeItem(saveStorageKey(name, null))
    }
    localStorage.removeItem(saveStorageKey('cottage.tales', null))
  } catch { /* private storage may be disabled */ }
}
