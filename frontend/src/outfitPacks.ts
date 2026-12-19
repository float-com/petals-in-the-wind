import type { OutfitId } from './api'
import { stride } from './roomActions.ts'

export type PackPose = 'idle' | 'sit' | 'sip' | 'lie' | typeof stride[number]
export interface OutfitPack {
  id: string
  anchor: OutfitId
  name: { zh: string; en: string }
  frames: Partial<Record<PackPose, string>> & { idle: string }
}
const allowed = new Set<string>(['idle', 'sip', 'sit', 'lie', ...stride])

function label(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 48
    && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value)
}

// Manifests never supply file paths. Only Vite's local WebP map can resolve a frame.
export function readPack(path: string, raw: string, assets: Readonly<Record<string, string>>, builtins: readonly string[]): OutfitPack {
  const entry = /^\.\/outfit-packs\/([a-z][a-z0-9_-]{0,39})\/pack\.json$/.exec(path)
  const id = entry?.[1]
  if (!id || builtins.includes(id) || raw.length > 4096) throw Error('Invalid or reserved outfit directory')
  const manifest = JSON.parse(raw)
  if (!manifest || manifest.version !== 1 || Object.keys(manifest).sort().join() !== 'anchor,name,poses,version'
      || !builtins.includes(manifest.anchor) || !label(manifest.name?.zh) || !label(manifest.name?.en)
      || Object.keys(manifest.name).sort().join() !== 'en,zh') throw Error('Invalid outfit manifest')
  const poses: unknown[] = manifest.poses
  if (!Array.isArray(poses) || poses.length > allowed.size || !poses.includes('idle')
      || new Set(poses).size !== poses.length || !poses.every(p => typeof p === 'string' && allowed.has(p))
      || ![0, stride.length].includes(stride.filter(key => poses.includes(key)).length)) throw Error('Invalid pose list')
  const frames = Object.fromEntries(poses.map(key => {
    const file = './outfit-packs/' + id + '/' + key + '.webp'
    if (!Object.hasOwn(assets, file) || !assets[file]) throw Error('Missing local WebP frame')
    return [key, assets[file]]
  })) as OutfitPack['frames']
  return { id, name: manifest.name, anchor: manifest.anchor, frames }
}
