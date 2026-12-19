import { useEffect, useRef, useState } from 'react'
import { Check, Coins, Image, LockKeyhole, Play, Shirt, X } from 'lucide-react'
import { type Background, type Outfit, errorMessage, request } from './api'
import type { GameControls } from './App'
import { CharacterArt, usePresentedPose } from './art/CharacterArt'
import { PoseRibbon } from './RoomMovement'
import type { RoomAction } from './roomActions'
import { outfitArt, outfitCollages } from './expansion'
import { expansionCopy } from './expansionCopy'
import type { Language } from './copy'
import { useLanguage } from './i18n'
import './wardrobe.css'

interface Catalog {
  outfits: Outfit[]
  backgrounds: Background[]
}

function PreviewArt({ outfit, action }: { outfit: Outfit; action?: RoomAction }) {
  const pose = usePresentedPose(outfit.id, 'idle', action, false)
  return <CharacterArt {...pose} />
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
  const [loaded, setLoaded] = useState<{ catalog: Catalog; language: Language } | null>(null)
  const [failure, setFailure] = useState<{ error: unknown; language: Language } | null>(null)
  const [catalogRevision, setCatalogRevision] = useState(0)
  const catalog = loaded?.language === language ? loaded.catalog : null
  const error = failure?.language === language ? errorMessage(failure.error, language) : ''
  const { character, pending } = game
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, setPreview] = useState<Outfit>()
  const [action, setAction] = useState<RoomAction>()

  useEffect(() => {
    const controller = new AbortController()
    request<Catalog>('/outfits', { signal: controller.signal, language })
      .then(value => {
        if (controller.signal.aborted) return
        setLoaded({ catalog: value, language })
        setFailure(null)
      })
      .catch(error => { if (!controller.signal.aborted) setFailure({ error, language }) })
    return () => controller.abort()
  }, [language, catalogRevision])

  async function chooseOutfit(outfit: Outfit) {
    if (outfit.owned) {
      await game.mutate('/outfits/equip', { outfit: outfit.id })
      return
    }
    const next = await game.mutate('/outfits/unlock', { outfit: outfit.id })
    if (next) {
      setLoaded(current => current && ({
        ...current,
        catalog: { ...current.catalog, outfits: current.catalog.outfits.map(item => item.id === outfit.id ? { ...item, owned: true } : item) },
      }))
      setCatalogRevision(revision => revision + 1)
    }
  }

  return (
    <>
      <div className="room-heading"><div><h1>{wardrobe.title}</h1><p>{wardrobe.subtitle}</p></div></div>
      {error && <p className="inline-error" role="alert">{error}</p>}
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
        <section className="wardrobe-backgrounds" aria-labelledby="backgrounds-heading">
          <div className="section-heading"><h2 id="backgrounds-heading"><Image size={20} aria-hidden="true" /> {wardrobe.backgrounds}</h2></div>
          <div className="background-grid">
            {catalog.backgrounds.map(background => {
              const selected = character?.background === background.id
              return (
                <article className="surface background-card" key={background.id}>
                  <img src={'/art/cottage/' + background.id + '.webp'} alt="" loading="lazy" decoding="async" />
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
            <PreviewArt outfit={preview} action={action} />
          </div>
          <PoseRibbon outfit={preview.id} active={action} perform={id => setAction(current => current === id ? undefined : id)} />
        </div>}
      </dialog>
    </>
  )
}
