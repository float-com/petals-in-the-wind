import { cottageImage } from './panoramas'
import { useRef, useState } from 'react'
import type { Styling } from './adornments'
import { Link, useLocation } from 'react-router-dom'
import { Check, Coins, Image, LockKeyhole, Play, Shirt, X } from 'lucide-react'
import { type Background, type Outfit } from './api'
import type { GameControls } from './App'
import { CharacterArt, usePresentedPose } from './art/CharacterArt'
import { PoseRibbon } from './RoomMovement'
import type { RoomAction } from './roomActions'
import { outfitArt, outfitCollages, useLocalizedData } from './expansion'
import { expansionCopy } from './expansionCopy'
import { useQuestTarget } from './useQuestTarget'
import { useLanguage } from './i18n'
import './wardrobe.css'

interface Catalog {
  outfits: Outfit[]
  backgrounds: Background[]
}

function PreviewArt({ outfit, action, styling }: { outfit: Outfit; action?: RoomAction; styling?: Styling }) {
  const pose = usePresentedPose(outfit.id, 'idle', action, false)
  return <CharacterArt {...pose} accessory={styling?.accessory} aura={styling?.aura}/>
}

function OutfitPortrait({ outfit }: { outfit: Outfit }) {
  return <span className="wardrobe-portrait" aria-hidden="true">
    {outfit.id === 'default'
      ? <CharacterArt className="outfit-illustration" />
      : <img className="outfit-illustration" src={outfitArt[outfit.id]} alt="" loading="lazy" decoding="async" />}
  </span>
}

export default function Wardrobe({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const wardrobe = copy.wardrobe
  const { data: catalog, error, replace, refresh } = useLocalizedData<Catalog>('/outfits')
  const showBackgrounds = useLocation().hash === '#backgrounds'
  useQuestTarget(!!catalog)
  const { character, pending } = game
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, setPreview] = useState<Outfit>()
  const [action, setAction] = useState<RoomAction>()

  async function chooseOutfit(outfit: Outfit) {
    if (outfit.owned) {
      await game.mutate('/outfits/equip', { outfit: outfit.id })
      return
    }
    const next = await game.mutate('/outfits/unlock', { outfit: outfit.id })
    if (next && catalog) replace({
      ...catalog,
      outfits: catalog.outfits.map(item => item.id === outfit.id ? { ...item, owned: true } : item),
    })
  }

  return (
    <>
      <div className="room-heading has-looking-glass"><div><h1>{wardrobe.title}</h1><p>{wardrobe.subtitle}</p></div>
        <div className="catalog-links"><Link className="primary-button" to="/wardrobe#looks">
          <Shirt size={16}/>{language === 'zh' ? '配饰与穿搭方案' : 'Accessories & saved looks'}
        </Link></div>
      </div>
      {error && <p className="inline-error" role="alert">{error} <button type="button" onClick={refresh}>{copy.common.retry}</button></p>}
      {!catalog && !error && <p role="status">{wardrobe.loading}</p>}
      {catalog && <>
        <section aria-labelledby="outfits-heading">
          <div className="section-heading"><h2 id="outfits-heading"><Shirt size={20} aria-hidden="true" /> {wardrobe.outfits}</h2></div>
          <div className="outfit-grid">
            {catalog.outfits.map(outfit => {
              const equipped = outfit.id === character?.outfit
              const locked = !outfit.owned && !!character && outfit.level > character.level
              return (
                <article className={'surface outfit-card outfit-' + outfit.id} key={outfit.id}>
                  <button type="button" className="outfit-art" aria-haspopup="dialog" aria-label={wardrobe.previewFor(outfit.name)}
                    onClick={() => {
                      setPreview(outfit)
                      setAction(undefined)
                      dialog.current?.showModal()
                    }}>
                    {equipped && <span className="equipped-chip"><Check size={14} aria-hidden="true" /> {wardrobe.equipped}</span>}
                    <OutfitPortrait outfit={outfit} />
                    <span className="outfit-try"><Play size={12} fill="currentColor" aria-hidden="true" />{wardrobe.preview}</span>
                  </button>
                  <div className="catalog-content">
                    <h3>{outfit.name}</h3>
                    <p>{outfit.description}</p>
                    <button type="button" className={outfit.owned ? 'secondary-button' : 'primary-button'} disabled={equipped || locked || !!pending || !character || (!outfit.owned && outfit.price > character.coins)} onClick={() => void chooseOutfit(outfit)}>
                      {equipped ? wardrobe.alreadyEquipped : outfit.owned ? wardrobe.equip : locked ? <><LockKeyhole size={14} aria-hidden="true" /> {wardrobe.levelLock(number(outfit.level))}</> : <><Coins size={15} aria-hidden="true" /> {wardrobe.unlock(number(outfit.price), outfit.price === 1)}</>}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <section id="backgrounds" tabIndex={-1} className="wardrobe-backgrounds" aria-labelledby="backgrounds-heading">
          <div className="section-heading"><h2 id="backgrounds-heading"><Image size={20} aria-hidden="true" /> {wardrobe.backgrounds}</h2></div>
          <div className="background-grid">
            {catalog.backgrounds.map(background => {
              const selected = character?.background === background.id
              return (
                <article className="surface background-card" key={background.id}>
                  <img src={cottageImage(background.id)} alt=""
                    loading={showBackgrounds ? 'eager' : 'lazy'} decoding="async" />
                  <div className="catalog-content">
                    <h3>{background.name}</h3>
                    <p>{background.description}</p>
                    <button type="button" className="secondary-button" disabled={selected || !!pending || !character} onClick={() => void game.mutate('/outfits/equip', { background: background.id })}>
                      {selected ? <><Check size={15} aria-hidden="true" /> {wardrobe.selected}</> : wardrobe.changeBackground}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <section className="wardrobe-backgrounds" aria-labelledby="outfit-art-heading">
          <div className="section-heading"><h2 id="outfit-art-heading"><Image size={20} aria-hidden="true" />{expansionCopy[language].gallery}</h2></div>
          <div className="outfit-gallery">
            {catalog.outfits.map(outfit => {
              const src = outfitCollages[outfit.id]
              return src && <figure className="surface outfit-gallery-card" key={outfit.id}>
                <img src={src} alt="" loading="lazy" />
                <figcaption>{outfit.name}</figcaption>
              </figure>
            })}
          </div>
        </section>
      </>}
      <dialog ref={dialog} className="pose-preview" aria-labelledby="preview-title" onClose={() => setPreview(undefined)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
        {preview && <div className={'outfit-' + preview.id}>
          <div className="outfit-art preview-stage">
            <h2 id="preview-title">{preview.name}</h2>
            <button type="button" className="preview-close" aria-label={wardrobe.closePreview} onClick={() => dialog.current?.close()}>
              <X size={20} aria-hidden="true" />
            </button>
            <PreviewArt outfit={preview} action={action} styling={character?.style}/>
          </div>
          <PoseRibbon outfit={preview.id} active={action} perform={id => setAction(current => current === id ? undefined : id)} />
        </div>}
      </dialog>
    </>
  )
}
