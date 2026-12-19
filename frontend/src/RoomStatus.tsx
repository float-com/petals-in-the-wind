import { Apple, Heart, Smile, Sparkles, Zap } from 'lucide-react'
import type { Character } from './api'
import { CharacterArt } from './art/CharacterArt'
import { useLanguage } from './i18n'
import { PlayerTitle } from './PlayerTitle'
import type { RoomBootstrap } from './Room'

const stats = [
  { id: 'mood', Icon: Smile, tone: 'rose' },
  { id: 'hunger', Icon: Apple, tone: 'orange' },
  { id: 'energy', Icon: Zap, tone: 'gold' },
  { id: 'intimacy', Icon: Heart, tone: 'violet' },
] as const

function Meter({ label, value }: { label: string; value?: number }) {
  const { number } = useLanguage()
  return <div className="meter" role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
    aria-valuetext={value === undefined ? undefined : number(value) + ' / ' + number(100)}>
    <div style={{ width: (value ?? 0) + '%' }}/>
  </div>
}

export function RoomStatus({ character, title }: { character: Character | null; title: RoomBootstrap['title'] }) {
  const { copy, number } = useLanguage()
  const room = copy.room
  const total = (value?: number) => <strong>{value === undefined ? '—' : number(value)}<small> / {number(100)}</small></strong>
  return <section className="surface status-panel" aria-label={room.statsLabel}>
    <div className="status-name">
      <div className="avatar avatar-small" aria-hidden="true"><CharacterArt outfit={character?.outfit || 'default'} /></div>
      <div><h2>{copy.characterName}</h2><span>{room.status}</span></div>
      <span className="level-badge"><Sparkles size={13} aria-hidden="true" />{copy.common.level(character ? number(character.level) : '—')}</span>
    </div>
    <PlayerTitle title={title}/>
    <div className="stats">
      {stats.map(({ id, Icon, tone }) => {
        const value = character?.[id]
        const label = room.stats[id]
        return <div className={'stat-row tone-' + tone} key={id}>
          <div className="room-stat-emblem"><Icon size={16} aria-hidden="true" /></div>
          <div className="room-stat-body">
            <div className="stat-label"><span>{label}</span>{total(value)}</div>
            <Meter label={label} value={value}/>
          </div>
        </div>
      })}
    </div>
    <div className="exp-row tone-gold">
      <div className="stat-label"><span><Sparkles size={15} aria-hidden="true" />{room.stats.exp}</span>{total(character?.exp)}</div>
      <Meter label={room.stats.exp} value={character?.exp}/>
    </div>
  </section>
}
