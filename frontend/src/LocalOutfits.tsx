import { useState } from 'react'
import { type Styling } from './adornments'
import { AccessoryLayer, AuraLayer } from './art/TrinketArt'
import { outfitArt } from './expansion'
import { useLanguage } from './i18n'
import { readPack, type OutfitPack } from './outfitPacks'
import { stride } from './roomActions'

const frames = import.meta.glob<string>('./outfit-packs/*/*.webp', { eager: true, query: '?url', import: 'default' })
const manifests = import.meta.glob<string>('./outfit-packs/*/pack.json', { eager: true, query: '?raw', import: 'default' })
const packs: OutfitPack[] = []
for (const [path, raw] of Object.entries(manifests)) {
  try {
    packs.push(readPack(path, raw, frames, Object.keys(outfitArt)))
  } catch {
    console.warn('Skipped invalid local outfit pack', path)
  }
}

const labels = {
  idle: ['站立', 'Stand'], sit: ['坐下', 'Sit'], sip: ['喝茶', 'Tea'], lie: ['躺下', 'Lie down'], walk: ['散步', 'Walk'],
}
type Pose = keyof typeof labels

// Deliberately separate from owned inventory. Only the current preview styling crosses this boundary.
function Swatch({ pack, accessory, aura }: Styling & { pack: OutfitPack }) {
  const { language } = useLanguage()
  const [pose, change] = useState<Pose>('idle')
  const [broken, mark] = useState(false)
  const name = pack.name[language]
  return <article data-outfit-pack={pack.id}>
    <h3>{name}</h3>
    {broken ? <p role="status">{language === 'zh' ? '请检查本地 WebP 图片。' : 'Check the local WebP files.'}</p>
      : <svg className="hutao-art" viewBox="0 0 320 350" role="img" aria-label={name}>
        <AuraLayer code={aura}/>
        {pose === 'walk' ? <g className="stride">
          {stride.map((frame,i) => <g className="stride-frame" key={frame} style={{ animationDelay: '-' + (6-i)*110 + 'ms' }}>
            <image href={pack.frames[frame]} y="8" width="320" height="320" onError={() => mark(true)}/>
            <AccessoryLayer code={accessory} outfit={pack.anchor} pose={frame}/>
          </g>)}
        </g> : <>
          <image href={pack.frames[pose]} y={pose === 'idle' ? 0 : 8} width="320" height={pose === 'idle' ? 350 : 320} onError={() => mark(true)}/>
          <AccessoryLayer code={accessory} outfit={pack.anchor} pose={pose}/>
        </>}
      </svg>}
    {!broken && <div className="look-poses">
      {(Object.keys(labels) as Pose[]).filter(key => pack.frames[key === 'walk' ? 'stride1' : key]).map(key =>
        <button type="button" key={key} aria-pressed={key === pose} onClick={() => change(key)}>{labels[key][language === 'zh' ? 0 : 1]}</button>)}
    </div>}
  </article>
}

export function LocalOutfits(props: Styling) {
  const { language } = useLanguage()
  const [open, toggle] = useState(false)
  if (!packs.length) return null
  return <details className="pack-preview surface" onToggle={e => toggle(e.currentTarget.open)}>
    <summary>{language === 'zh' ? '本地服装包 · 仅供试搭，不写入存档' : 'Local outfits · Preview only, excluded from saves'}</summary>
    {open && <div>{packs.map(pack => <Swatch key={pack.id} pack={pack} {...props}/>)}</div>}
  </details>
}
