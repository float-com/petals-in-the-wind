import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Apple, Coins, Sparkles, X } from 'lucide-react'
import type { GameControls } from './App'
import type { Action } from './api'
import { RoomSticker } from './art/RoomStickers'
import type { ShopItem } from './expansion'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'

const actions = [
  { id: 'feed', tone: 'rose' },
  { id: 'pet', tone: 'orange' },
  { id: 'play', tone: 'violet' },
  { id: 'chat', tone: 'pink' },
  { id: 'rest', tone: 'blue' },
] as const

interface Props {
  game: GameControls
  snacks: RefObject<HTMLElement>
  choosingFood: boolean
  closeFood: () => void
  availableFood: ShopItem[]
  hasCatalog: boolean
  error?: string
  retry: () => void
  interact: (action: Action) => Promise<void>
  feedPurchasedFood: (code: string) => Promise<void>
}

export function CarePanel({
  game, snacks, choosingFood, closeFood, availableFood, hasCatalog, error, retry, interact, feedPurchasedFood,
}: Props) {
  const { character, pending, cooldown } = game
  const { copy, language, number } = useLanguage()
  const room = copy.room
  const extra = expansionCopy[language].room
  const feedBlocked = !character || !!pending || cooldown('feed') > 0

  return <>
    <section id="care" tabIndex={-1} className="interaction-section" aria-labelledby="interaction-heading">
      <div className="section-heading"><h2 id="interaction-heading"><Sparkles size={20} aria-hidden="true" /> {room.interactions}</h2></div>
      <div className="action-grid">
        {actions.map(({ id, tone }) => {
          const { label, note } = room.actions[id]
          const seconds = id === 'chat' ? 0 : cooldown(id)
          const content = <>
            <span className="action-icon"><RoomSticker action={id} /></span>
            <span className="action-info"><strong>{label}</strong><small>{note}</small></span>
            {id === 'feed' && hasCatalog && !error && !seconds && !availableFood.length && <span className="action-cost" title={copy.common.coinAmount(number(10), false)}><Coins size={13} aria-hidden="true" /> {number(10)}</span>}
            {seconds > 0 && <span className="action-timer" aria-label={room.cooldown(number(seconds), seconds === 1)}>{copy.common.secondsShort(number(seconds))}</span>}
          </>
          return id === 'chat'
            ? <Link key={id} to="/chat" className={'action-card surface tone-' + tone}>{content}</Link>
            : <button key={id} type="button" className={'action-card surface tone-' + tone} disabled={!character || !!pending || seconds > 0} onClick={() => {
              if (id === 'feed' && choosingFood) closeFood()
              else void interact(id)
            }}>{content}</button>
        })}
      </div>
    </section>
    {choosingFood && <section ref={snacks} tabIndex={-1} className="surface room-tray" id="snacks" aria-labelledby="snack-heading">
      <div className="room-tray-header">
        <h2 id="snack-heading"><Apple size={20} aria-hidden="true" />{extra.feedTitle}</h2>
        <button type="button" className="secondary-button tray-close" aria-label={copy.common.dismiss} onClick={() => closeFood()}><X size={18} /></button>
      </div>
      {error && <p className="inline-error" role="alert">{error} <button className="secondary-button" onClick={retry}>{copy.common.retry}</button></p>}
      {!hasCatalog && !error && <p role="status">{expansionCopy[language].shop.checking}</p>}
      {hasCatalog && !availableFood.length && <p>{extra.noFood} <Link to="/shop">{extra.visitShop}</Link></p>}
      <div className="room-tray-items">
        <button type="button" className="secondary-button" disabled={feedBlocked || !character || character.coins < 10} onClick={() => void interact('feed')}>
          {extra.basicSnack(copy.common.coinAmount(number(10), false))}
        </button>
        {availableFood.map(item => <button type="button" key={item.code} className="secondary-button" title={item.description} disabled={feedBlocked} onClick={() => void feedPurchasedFood(item.code)}>
          {item.name} <span className="stock-count">×{number(item.owned)}</span>
        </button>)}
      </div>
    </section>}
  </>
}
