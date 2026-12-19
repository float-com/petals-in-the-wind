import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Coins, RotateCcw, Shirt, Sparkles } from 'lucide-react'
import type { GameControls } from './App'
import type { Background, Character, Outfit } from './api'
import { accessories, auras, isAccessory, trinkets, type Look, type Style, type Trinket } from './adornments'
import { CharacterArt, usePresentedPose } from './art/CharacterArt'
import { CurioArt } from './art/CurioArt'
import { TrinketArt } from './art/TrinketArt'
import { names, pieces, type Piece } from './curios'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { cottageImage } from './panoramas'
import { LocalOutfits } from './LocalOutfits'
import { PresetShelf } from './PlanTray'
import { requestId } from './requestId'
import './looks.css'

interface Catalog { outfits: Outfit[]; backgrounds: Background[] }
interface Props { game: GameControls; shop?: boolean; offline: boolean }
type Selection = Omit<Look, 'name' | 'slot' | 'revision'>
const poses = ['idle', 'walk', 'sit', 'sip', 'lie'] as const
type Pose = typeof poses[number]

export default function LooksPage({ game, offline, shop }: Props) {
  const { language, copy } = useLanguage()
  const { data, error, refresh, syncing } = useLocalizedData<Catalog>('/outfits')
  const zh = language === 'zh'
  const player = game.character
  return <>
    <div className="room-heading has-looking-glass">
      <div><h1>{zh ? '妆奁与穿搭' : 'Dressing table'}</h1>
        <p>{zh ? '任意试搭一件配饰和一种光效，喜欢再解锁。' : 'Try one accessory and one aura for free before unlocking them.'}</p>
      </div>
      <div className="catalog-links">
        <Link className="secondary-button" to={shop ? '/shop' : '/wardrobe'}>
          <ArrowLeft size={16}/>{shop ? (zh ? '回商店' : 'Shop') : copy.wardrobe.title}
        </Link>
        <Link className="secondary-button" to="/">{zh ? '回小屋' : 'Cottage'}</Link>
      </div>
    </div>
    {error && <p className="inline-error" role="alert">{error} <button type="button" onClick={refresh}>{copy.common.retry}</button></p>}
    {data && player?.style
      ? <Fitting game={game} player={player} catalog={data} style={player.style} offline={offline || syncing || !!error}/>
      : !error && <p role="status">{copy.wardrobe.loading}</p>}
  </>
}

function Fitting({ game, player, catalog, style, offline }: Props & { player: Character; catalog: Catalog; style: Style }) {
  const { language, number } = useLanguage()
  const zh = language === 'zh'
  const t = (cn: string, en: string) => zh ? cn : en
  const posesText = zh ? ['站立','散步','坐下','喝茶','躺下'] : ['Stand','Walk','Sit','Tea','Lie down']
  const name = (key: Trinket) => trinkets[key][zh ? 0 : 1]
  const [slot, choose] = useState<'accessory' | 'aura'>('accessory')
  const [pose, turn] = useState<Pose>('idle')
  const [draft, edit] = useState<Partial<Selection>>({})
  const [note, announce] = useState('')
  const rack = player.curios
  const worn: Selection = {
    outfit: player.outfit, background: player.background, carry: rack?.carry ?? null,
    accessory: style.accessory ?? null, aura: style.aura ?? null,
  }
  const selection = { ...worn, ...draft }
  const { outfit, background, carry, accessory, aura } = selection
  const active = selection[slot]
  const pending = !!game.pending || offline
  const presented = usePresentedPose(outfit, 'idle', pose === 'idle' || pose === 'walk' ? undefined : pose, pose === 'walk')
  const unowned = (key: Trinket) => !style.owned.includes(key)
  const missing = [accessory, aura].find(key => key && unowned(key))
  const locked = !catalog.outfits.find(item => item.id === outfit)?.owned
  const changed = (Object.keys(worn) as (keyof Selection)[]).some(key => worn[key] !== selection[key])
  const update = (values: Partial<Selection>) => {
    announce('')
    edit({ ...draft, ...values })
  }
  const gain = (code: Trinket) => style.gifts[code] === 'wardrobe4'
    ? t('收集 4 套衣装', 'Collect 4 outfits') : t('拍摄 10 张照片', 'Take 10 photos')
  const price = active && unowned(active) ? style.prices[active] : undefined
  const buy = async (code: Trinket) => {
    announce('')
    const next = await game.mutate('/outfits/adorn', { slot, code, action: 'buy', revision: style.revision, request_id: requestId() })
    if (next) announce(t('已收好 · ', 'Unlocked · ') + name(code))
  }
  const wear = async () => {
    announce('')
    const next = await game.mutate('/outfits/wear', { ...selection, revision: style.revision, rack_revision: rack?.revision ?? 0 })
    if (next) {
      edit({})
      announce(t('换好啦！', 'Look applied!'))
    }
  }
  const describe = (index: number) => {
    const look = style.plans.find(item => item.slot === index)!
    return [catalog.outfits.find(item => item.id === look.outfit)?.name,
      look.accessory && name(look.accessory), look.aura && name(look.aura),
      look.carry && names[language][look.carry], catalog.backgrounds.find(item => item.id === look.background)?.name,
    ].filter(Boolean).join(' · ')
  }
  return <div className="looks-page">
    <section className="surface dressing-table" aria-label={t('试搭', 'Preview')}>
      <div className="look-mirror">
        <div className="look-stage">
          <img className="look-backdrop" src={cottageImage(background)} alt=""/>
          <CharacterArt {...presented} accessory={accessory} aura={aura}/>
          {carry && <span className="look-traveler" title={names[language][carry]}><CurioArt code={carry}/></span>}
        </div>
        <div className="look-poses" role="group" aria-label={t('试动作', 'Try a pose')}>
          {poses.map((p,i) => <button key={p} type="button" data-try={p} aria-pressed={pose === p}
            onClick={() => turn(p)}>{posesText[i]}</button>)}
        </div>
        <div className="look-selectors">
          <label>{t('衣装', 'Outfit')}
            <select data-look="outfit" value={outfit} onChange={e => update({ outfit: e.target.value as Outfit['id'] })}>
              {catalog.outfits.map(item => <option key={item.id} value={item.id}>{item.name}{item.owned ? '' : t(' · 试穿', ' · Trial')}</option>)}
            </select>
          </label>
          <label>{t('背景', 'Backdrop')}
            <select data-look="background" value={background} onChange={e => update({ background: e.target.value as Background['id'] })}>
              {catalog.backgrounds.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>{t('随行奇物', 'Travel curio')}
            <select data-look="carry" value={carry ?? ''} onChange={e => update({ carry: (e.target.value || null) as Piece | null })}>
              <option value="">{t('不携带', 'None')}</option>
              {pieces.filter(key => rack?.owned[key]).map(key => <option key={key} value={key}>{names[language][key]}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="look-drawer">
        <div className="look-tabs" role="group" aria-label={t('配饰类型', 'Category')}>
          {(['accessory','aura'] as const).map(kind =>
            <button type="button" key={kind} data-kind={kind} aria-pressed={kind === slot} onClick={() => choose(kind)}>
              {kind === 'accessory' ? t('配饰', 'Accessories') : t('光效', 'Auras')}
              <small>{selection[kind] ? name(selection[kind]) : t('未佩戴', 'None')}</small>
            </button>)}
          <button type="button" data-look="remove" disabled={!active || !!game.pending} onClick={() => update({ [slot]: null })}>
            {t('取下', 'Remove')}
          </button>
        </div>
        <div className="look-items">
          {(slot === 'accessory' ? accessories : auras).map(code => {
            const cost = style.prices[code]
            return <button type="button" key={code} data-trinket={code} aria-pressed={active === code}
              onClick={() => update(isAccessory(code) ? {accessory: code} : {aura: code})}>
              <TrinketArt code={code}/><strong>{name(code)}</strong>
              <small>{!unowned(code) ? <><Check size={13}/>{t('已拥有', 'Owned')}</>
                : cost ? <><Coins size={13}/>{number(cost)}</> : gain(code)}</small>
            </button>
          })}
        </div>
        <div className="look-checkout">
          {price && active ? <button type="button" className="primary-button" data-look="buy" disabled={pending || player.coins < price}
            onClick={() => void buy(active)}><Coins size={16}/>{number(price)} · {player.coins < price
              ? t('金币不足', 'Not enough coins') : t('解锁', 'Unlock ') + name(active)}</button>
            : active && unowned(active) ? <span><Sparkles size={16}/> {gain(active)}</span>
              : locked ? <Link to="/wardrobe">{t('到衣柜解锁这件衣装', 'Unlock this outfit in the wardrobe')}</Link>
                : missing ? <button type="button" className="secondary-button" onClick={() => choose(isAccessory(missing) ? 'accessory' : 'aura')}>
                    {t('查看解锁方式 · ', 'Unlock options · ') + name(missing)}</button>
                  : <button type="button" data-look="wear" className="primary-button" disabled={pending || !changed} onClick={() => void wear()}>
                      <Shirt size={16}/>{changed ? t('穿上整套', 'Wear look') : t('正在穿着', 'Wearing')}
                    </button>}
          <button type="button" className="secondary-button" disabled={!changed || !!game.pending} data-look="reset"
            onClick={() => { edit({}); announce('') }}><RotateCcw size={15}/>{t('还原', 'Reset')}</button>
        </div>
        <p role="status">{note || (locked || missing ? t('解锁全部单品后可以穿上或保存。', 'Unlock all items to wear or save this look.') : '')}</p>
      </div>
    </section>
    <LocalOutfits accessory={accessory} aura={aura}/>
    <PresetShelf kind="look" plans={style.plans} pending={pending} describe={describe} saveBlocked={locked || !!missing}
      submit={async (action, slot, revision, name) => {
        announce('')
        const next = await game.mutate('/outfits/plans', { action, slot, revision, name, selection: action === 'save' ? selection : undefined })
        if (next && action === 'apply') edit({})
        return !!next
      }}/>
  </div>
}
