import { CabinetPage, CurioLink } from './CurioCabinet'
import { useLocation } from 'react-router-dom'
import { requestId } from './requestId'
import { useState } from 'react'
import { Apple, Armchair, Sprout, Coins, Gift, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { GameControls } from './App'
import type { Character } from './api'
import { WorkshopArt, isWorkshop } from './art/WorkshopArt'
import { furnitureImage, useLocalizedData, type ShopCatalog, type ItemType } from './expansion'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import { ItemArt } from './art/ItemArt'

const categories = [
  { id: 'ingredient', Icon: Sprout },
  { id: 'food', Icon: Apple },
  { id: 'gift', Icon: Gift },
  { id: 'furniture', Icon: Armchair },
] as const

export default function Shop({ game, offline }: { game: GameControls; offline: boolean }) {
  const { copy, language, number } = useLanguage()
  const text = expansionCopy[language]
  const shop = text.shop
  const { gardenUI } = useV2()
  const { data, error, refresh, syncing } = useLocalizedData<ShopCatalog>('/shop')

  const blocked = !!game.pending || offline || syncing || !!error
  const [lastReceipt, setLastReceipt] = useState<{ code: string; before: number }>()

  async function transact(action: 'buy' | 'use', code: string, before: number) {
    if (blocked) return
    setLastReceipt({ code, before })
    const result = await game.mutateWithResult<{ character: Character }>('/shop/' + action, { code, request_id: requestId() })
    if (result) refresh()
  }

  const relatedLink: Partial<Record<ItemType, { url: string; label: string }>> = {
    ingredient: { url: '/kitchen', label: gardenUI.kitchen },
    food: { url: '/#snacks', label: shop.useFood },
    furniture: { url: '/#decorate', label: shop.placeFurniture },
  }

  const { hash } = useLocation()
  if (hash === '#curios') return <CabinetPage game={game} offline={offline}/>
  return (
    <>
      <div className="room-heading has-looking-glass"><div><h1>{shop.title}</h1><p>{shop.subtitle}</p></div>
        <div className="catalog-links"><CurioLink/>
          <Link className="secondary-button" to="/shop#accessories">{language === 'zh' ? '配饰与光效' : 'Accessories & auras'}</Link>
        </div>
      </div>
      {error && <p className="inline-error" role="alert">{error} <button type="button" onClick={refresh}>{copy.common.retry}</button></p>}
      {!data && !error && <p role="status">{text.loading}</p>}
      {data && categories.map(({ id, Icon }) => {
        const link = relatedLink[id]
        return (
          <section key={id} className="shop-section" aria-labelledby={'shop-' + id}>
            <div className="section-heading shop-section-heading">
              <h2 id={'shop-' + id}><Icon size={20} aria-hidden="true" />{id === 'ingredient' ? gardenUI.ingredient : shop.categories[id]}</h2>
              {link && <div>
                {id === 'ingredient' && <Link to="/garden">{gardenUI.garden}</Link>}
                <Link to={link.url}>{link.label}</Link>
              </div>}
            </div>
            <div className="feature-grid">
              {data.items.filter(item => item.item_type === id && (item.price > 0 || id === 'furniture')).map(item => {
                const uncertain = lastReceipt?.code === item.code && (offline || syncing || !!error)
                const updated = !uncertain && lastReceipt?.code === item.code && item.owned !== lastReceipt.before
                const furnitureOwned = id === 'furniture' && item.owned > 0
                const affordable = !!game.character && game.character.coins >= item.price
                const price = copy.common.coinAmount(number(item.price), item.price === 1)
                return (
                  <article key={item.code} className="surface feature-card shop-card">
                    <div className={'shop-preview preview-' + item.code}>
                      {id === 'furniture' ? isWorkshop(item.code) ? <WorkshopArt code={item.code}/> : <img src={furnitureImage(item.code)} alt="" loading="lazy" />
                        : <ItemArt code={item.code}/>}
                    </div>
                    <div className="shop-card-heading">
                      <h3>{item.name}</h3>
                      {item.price === 0
                        ? <span className="shop-price"><Gift size={15} aria-hidden="true" />{shop.included}</span>
                        : <span className="shop-price" title={price}><Coins size={15} aria-hidden="true" />{number(item.price)}</span>}
                    </div>
                    <p className="feature-description">{item.description}</p>
                    <p className="shop-owned" aria-busy={syncing} data-updated={updated} aria-live="polite" aria-atomic="true">
                      {updated && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                      {uncertain ? offline || error ? shop.unconfirmed : shop.checking : shop.owned(number(item.owned))}
                    </p>
                    <div className="shop-card-actions">
                      <button type="button" className="primary-button" disabled={blocked || furnitureOwned || !affordable} onClick={() => void transact('buy', item.code, item.owned)}>
                        {furnitureOwned ? shop.bought : affordable ? shop.buy(price) : shop.unaffordable}
                      </button>
                      {id === 'gift' && item.owned > 0 && <button type="button" className="secondary-button" disabled={blocked} onClick={() => void transact('use', item.code, item.owned)}>{shop.gift}</button>}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}
    </>
  )
}
