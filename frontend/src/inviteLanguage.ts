import type { Language } from './copy'

const pendingLanguageKey = 'hutao.pendingInviteLanguage'

export function createInviteLanguageChoice(storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {
  let pending: Language | null = null

  return {
    select(language: Language) {
      pending = language
      try { storage().setItem(pendingLanguageKey, language) } catch { /* keep the in-memory choice */ }
    },
    consume(): Language | null {
      let selected = pending
      pending = null
      try {
        const stored = storage().getItem(pendingLanguageKey)
        storage().removeItem(pendingLanguageKey)
        if (!selected && (stored === 'en' || stored === 'zh')) selected = stored
      } catch { /* use the in-memory choice */ }
      return selected
    },
  }
}
