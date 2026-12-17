export function saveStorageKey(key: string, scope?: string | null) {
  return scope ? `hutao.save.${scope}.${key}` : `hutao.${key}`
}
