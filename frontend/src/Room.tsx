import { useQuestTarget } from './useQuestTarget'
import { requestId } from './requestId'
import { useEffect, useRef, useState } from 'react'
import { Armchair, BookOpen, CalendarHeart, ChevronRight, CloudRain, Coffee, Gift, Image, Mail, MapPin, Sparkles } from 'lucide-react'
import { RoomInvite } from './RoomInvite'
import { roomLetter } from './letterBook'
import { Link, useLocation } from 'react-router-dom'
import { CarePanel } from './CarePanel'
import { RoomStatus } from './RoomStatus'
import { PlumBranch } from './PlumBranch'
import { PromisePanel, PromiseScenery } from './PromisePanel'
import { SeasonOrnament, drawLantern } from './Seasons'
import { BondEntry } from './BondEntry'
import { useCompanion, type LifeStatus } from './companion'
import { sceneCopy, useRoomLife } from './useRoomLife'
import { LifeAnswers } from './LifeAnswers'
import { post, type Action, type Character, type DailyEvent } from './api'
import { teaCopy } from './firstTea'
import { TeaPanel } from './TeaPanel'
import type { GameControls } from './App'
import { CharacterArt, usePresentedPose, type CharacterPose } from './art/CharacterArt'
import { warmOutfit } from './art/poseDecode'
import { MiniControls, MiniHeading } from './MiniRoom'
import { Study } from './Study'
import { studyWords } from './studyClock'
import { useSound } from './Sound'
import { useLanguage } from './i18n'
import type { Language } from './copy'
import { useLocalizedData, type RoomLayout, type ShopCatalog } from './expansion'
import { expansionCopy } from './expansionCopy'
import { DecorationPanel, FurnitureDuets, RoomFurniture, useRoomFurniture } from './RoomFurniture'
import { QuestSummary } from './Quests'

import { useV2 } from './v2'
import { Almanac, timeLines, WeatherLayer } from './Life'
import { GhostCorner, type Pet } from './GhostCorner'
import { CameraButton } from './CameraButton'
import { PoseRibbon, useRoomWalk, WalkFloor, WalkHint } from './RoomMovement'
import { getRoomActions, type RoomAction } from './roomActions'
import { dock } from './roomGeometry'
import { CottageBackdrop } from './RoomAtmosphere'
import { useWispFlight } from './useWispFlight'
import './cottage.css'

const motes = Array.from({ length: 9 }, (_, index) => <i key={index} />)

type Dialogue = number | Action | 'levelUp' | 'letter' | { message: string; language: Language }
type ReactionPose = Exclude<CharacterPose, 'idle'>
const actionPoses: Record<Action, ReactionPose> = {
  feed: 'shy',
  pet: 'heart',
  play: 'wave',
  rest: 'sleep',
}

export interface RoomBootstrap {
  character: Character
  layout: RoomLayout
  life: LifeStatus
  title: { code: string; zh: string; en: string } | null
  ghost: Pet
  event: DailyEvent
}

interface RoomProps {
  bootstrap?: RoomBootstrap
  game: GameControls
  event: DailyEvent | null
  eventError: string
  reloadEvent: () => Promise<void>
}

export default function Room({ game, bootstrap, event, eventError, reloadEvent }: RoomProps) {
  const { copy, language, date } = useLanguage()
  const { play } = useSound()
  const pack = useV2()
  const room = copy.room
  const extra = expansionCopy[language].room
  const { hash } = useLocation()
  const compact = hash === '#mini'
  useQuestTarget(hash !== '#event' || !!event || !!eventError)
  const { character, pending } = game
  const companion = useCompanion(character, language, game.isActive, bootstrap?.life)
  const tea = teaCopy[language]
  const [teaSettled, setTeaSettled] = useState(false)
  const [teaSave, setTeaSave] = useState<'saving' | 'failed'>()
  const teaSaving = useRef(false)
  const offerTea = !!companion.status?.first_tea_pending && !teaSettled
  const [ghostLevel, setGhostLevel] = useState(bootstrap?.ghost.level ?? 1)
  const [ghostName, setGhostName] = useState('')
  const catalog = useLocalizedData<ShopCatalog>('/shop', game.character)
  const availableFood = catalog.data?.items.filter(item => item.item_type === 'food' && item.owned > 0) ?? []
  const layout = useRoomFurniture(game, bootstrap?.layout)
  const [studying, setStudying] = useState(false)
  const [studyDay, setStudyDay] = useState<string>()
  const [decorating, setDecorating] = useState(hash === '#decorate')
  const snacks = useRef<HTMLElement>(null)
  const [choosingFood, setChoosingFood] = useState(hash === '#snacks')
  const [dialogue, setDialogue] = useState<Dialogue>(0)
  const [speaking, setSpeaking] = useState(false)
  const [reaction, setReaction] = useState<{ pose: CharacterPose; sequence: number }>({ pose: 'idle', sequence: 0 })
  const [performance, setPerformance] = useState<{ id: RoomAction }>()
  const manual = useRef(() => {})
  const walk = useRoomWalk(studying || decorating || !character, () => {
    manual.current()
    setPerformance(undefined)
    setReaction(current => current.pose === 'idle' ? current : { ...current, pose: 'idle' })
  }, true, layout.placed)
  const [choosing, setChoosing] = useState(false)
  const taps = useRef(0)
  const eventCard = useRef<HTMLElement>(null)
  const sceneElement = useRef<HTMLElement>(null)
  const scene = character?.background || 'hall'
  const a = character?.atmosphere
  const life = useRoomLife({
    context: character && companion.status && a && !layout.loading ? {
      outfit: character.outfit, scene, atmosphere: a, stats: character,
      justStudied: studyDay === a.day, framed: !!(layout.wall?.left || layout.wall?.right),
      flowerTable: layout.bouquet?.table, ghostLevel,
      furniture: layout.placed, status: { ...companion.status, first_tea_pending: offerTea },
      poses: getRoomActions(character.outfit, language).map(p => p.id),
    } : undefined,
    arrival: companion.arrival, activeVisit: companion.activeVisit, walk, respond: companion.respond, saveScope: game.saveScope,
    finishTea: () => void finishTea(),
    blocked: studying || decorating || choosingFood || choosing || !!pending || !!layout.pending,
  })
  manual.current = life.interrupt
  const cue = life.frame?.cue
  const havingTea = life.source === 'tea'
  const sceneAction = performance?.id ?? cue?.action
  const station = !walk.walking && cue?.furniture ? layout.placed.find(item => item.code === cue.furniture) : undefined
  const mounted = station && ['bed', 'chair', 'wooden_table', 'tea_table', 'plum_cushion', 'ink_stand'].includes(station.code)
  const anchor = mounted ? dock(station) : walk.place
  const flight = useWispFlight(anchor, layout.placed, !!companion.status?.autonomy && !decorating, cue)
  const actorStyle = mounted ? {
    ...walk.style, '--walk-x': anchor.x + 'cqw', '--walk-y': anchor.y + '%',
    zIndex: station.y * 10 + 10,
  } : walk.style
  const outfit = character?.outfit
  useEffect(() => outfit && warmOutfit(outfit), [outfit])
  const actor = usePresentedPose(outfit ?? 'default', reaction.pose, sceneAction, walk.walking)
  useEffect(() => {
    if (!actor.walking && (actor.action === 'sip' || actor.action === 'tea')) play('tea')
  }, [actor.walking, actor.action, play])
  const hugging = !actor.walking && (actor.action === 'doze' || actor.action === 'hug')
  // The five original portraits already include their own Wisp.
  const portraitWisp = !actor.walking && actor.outfit === 'default' && !actor.action
  const question = !!cue?.ask && !walk.walking
  const originalLines = (character?.level || 1) >= 2 ? [...room.idleLines, ...room.levelLines] : room.idleLines
  const dayIndex = a ? Number(a.day.slice(-2)) : 0
  const extras = a ? timeLines(pack, a) : []
  const tapLines = a ? [a.period === "late" ? pack.time.late[(dayIndex+1)%5] : pack.season[a.season][dayIndex%10], ...extras, ...originalLines] : originalLines
  const line = typeof dialogue === 'number'
    ? tapLines[dialogue] ?? tapLines[0]
    : typeof dialogue === 'object'
      ? dialogue.language === language ? dialogue.message : tapLines[0]
      : dialogue === 'letter' ? roomLetter[language].line
      : dialogue === 'levelUp' ? room.levelUp : room.actions[dialogue].line

  const words = life.source === 'manual' && station && cue?.furnitureIntro ? extra.reactions[station.code] :
    life.frame ? life.text(language, ghostName) : (speaking || !companion.status?.autonomy) ? line : ''

  function takeControl(target: EventTarget) {
    if (target instanceof Element && !target.closest('[data-life-control], .camera-shutter, .character-button, .wisp-corner')) life.interrupt()
  }

  useEffect(() => {
    if (compact) {
      setDecorating(false)
      setChoosingFood(false)
    }
    if (hash === '#decorate') setDecorating(true)
    if (hash === '#snacks') setChoosingFood(true)
  }, [hash])

  useEffect(() => {
    if (reaction.pose === 'idle') return
    const duration = reaction.pose === 'sleep' ? 4000 : 1400
    const timer = window.setTimeout(() => {
      setReaction(current => current.sequence === reaction.sequence ? { ...current, pose: 'idle' } : current)
    }, duration)
    return () => window.clearTimeout(timer)
  }, [reaction])

  useEffect(() => {
    if (!performance) return
    const timer = window.setTimeout(() => setPerformance(undefined), 2400)
    return () => window.clearTimeout(timer)
  }, [performance])

  useEffect(() => {
    if (!speaking) return
    const timeout = window.setTimeout(() => setSpeaking(false), 5500)
    return () => window.clearTimeout(timeout)
  }, [speaking, reaction.sequence])

  function perform(id: RoomAction) {
    walk.stop()
    setReaction(current => ({ pose: 'idle', sequence: current.sequence + 1 }))
    setPerformance({ id })
  }

  function startStudy() {
    life.interrupt()
    walk.stop()
    setStudying(true)
  }

  const shortcut = game.shortcut
  useEffect(() => {
    if (!shortcut || compact || pending || layout.pending) return
    if (havingTea) life.interrupt()
    setDecorating(false)
    setChoosingFood(shortcut.id === 'feed')
    if (shortcut.id === 'study' && shortcut.take()) startStudy()
    if (shortcut.id === 'feed' && choosingFood && snacks.current && shortcut.take()) {
      life.interrupt()
    }
  }, [shortcut, compact, pending, layout.pending, havingTea, choosingFood])

  useEffect(() => {
    if (!choosingFood || !snacks.current) return
    snacks.current.focus({ preventScroll: true })
    snacks.current.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [choosingFood])

  function startTea() {
    setPerformance(undefined)
    setReaction(current => ({ ...current, pose: 'idle' }))
    if (!layout.placed.some(item => item.code === 'tea_table')) play('tea')
    life.startTea()
  }

  async function finishTea() {
    if (!game.isActive() || !offerTea || teaSaving.current) return
    teaSaving.current = true
    setTeaSave('saving')
    try {
      await post('/life/first-tea/finish', undefined, language)
      setTeaSettled(true)
      setTeaSave(undefined)
    } catch {
      setTeaSave('failed')
    } finally {
      teaSaving.current = false
    }
  }

  function skipTea() {
    if (havingTea) life.interrupt()
    void finishTea()
  }

  function showReaction(next: Dialogue, pose: ReactionPose) {
    setPerformance(undefined)
    setSpeaking(true)
    setDialogue(next)
    setReaction(current => ({ pose, sequence: current.sequence + 1 }))
  }

  function tapCharacter() {
    life.interrupt()
    walk.stop()
    taps.current = (taps.current + 1) % (tapLines.length + 1)
    const tap = taps.current
    showReaction(tap === 3 ? 'letter' : tap > 3 ? tap - 1 : tap, 'wave')
  }

  async function interact(action: Action) {
    if (action === 'feed' && !choosingFood && (!catalog.data || catalog.error || availableFood.length)) {
      setChoosingFood(true)
      return
    }
    const next = await game.mutate('/character/' + action)
    if (!next) return
    walk.stop()
    if (action === 'pet') play('pet')
    if (action === 'feed') setChoosingFood(false)
    showReaction(next.level > (character?.level || 1) ? 'levelUp' : action, actionPoses[action])
  }

  async function feedPurchasedFood(code: string) {
    const result = await game.mutateWithResult<{ character: Character }>('/shop/use', { code, request_id: requestId() })
    if (!result) return
    walk.stop()
    catalog.refresh()
    setChoosingFood(false)
    showReaction(result.character.message ? { message: result.character.message, language } : 'feed', 'shy')
  }

  async function choose(choice: string) {
    setChoosing(true)
    try {
      const next = await game.mutate('/events/choose', { choice })
      if (next) await reloadEvent()
    } finally {
      setChoosing(false)
    }
  }

  return (
    <div className="room-page" data-tea={havingTea || undefined}
      onPointerDownCapture={e => { if (!havingTea) takeControl(e.target) }}
      onClickCapture={e => { if (!e.detail || havingTea) takeControl(e.target) }}>
      {studying && <Study game={game} ghostLevel={ghostLevel} close={complete => {
        if (complete) setStudyDay(a?.day)
        setStudying(false)
      }} />}
      {compact ? <MiniHeading/> : <section className="room-heading">
        <div>
          <h1>{room.title}<span className="heading-flower" aria-hidden="true">✦</span></h1>
          <p>{a ? pack.time[a.period][dayIndex % 5] : room.welcome}</p>
        </div>
        {character && <time className="room-date" dateTime={character.game_date}>{date(character.game_date)}</time>}
        <div className="room-heading-tools">
          <button type="button" className="rain-link study-open" disabled={decorating || !!pending || choosingFood}
            onClick={startStudy}>
            <BookOpen size={16} aria-hidden="true"/>{studyWords[language].open}
          </button>
          <Link to="/#rainy-night" className="rain-link" replace preventScrollReset><CloudRain size={16} />{sceneCopy[language].preview}</Link>
          {character && companion.status && !offerTea && !havingTea && !decorating &&
            <button type="button" className="rain-link tea-replay" data-life-control disabled={layout.loading || !!pending || choosingFood} onClick={startTea}>
              <Coffee size={16} aria-hidden="true" />{tea.replay}
            </button>}
          {event && !event.choice && <button className="event-shortcut" type="button" aria-label={room.eventShortcut} onClick={() => eventCard.current?.scrollIntoView({ block: 'center' })}>
            <CalendarHeart size={15} aria-hidden="true" />
            <span>{room.eventShortcut}</span><span className="short-event-label">{language === 'zh' ? '今日插曲' : 'Today'}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>}
        </div>
      </section>}

      <div className="room-grid">
        {!compact && <Almanac game={game} />}
        <div className="cottage-view">
          <section ref={sceneElement} className={'room-scene cottage stage-' + scene + (hugging ? ' is-hugging' : '')}
            data-framed={!!(layout.wall?.left || layout.wall?.right) || undefined}
            data-scene={scene} data-period={a?.period} data-portrait-wisp={portraitWisp || undefined}
            data-tale={cue?.title?.[1]} data-using={station?.code}
            data-life={life.frame ? cue?.action ?? 'listening' : undefined}
            aria-label={room.sceneLabel(room.sceneNames[scene])}>
            <CottageBackdrop scene={scene}/>
            <div className="scene-shading" aria-hidden="true" />
            <div className="scene-motes" aria-hidden="true">{motes}</div>
            <WalkFloor walk={walk} disabled={decorating || !character} />
            <RoomFurniture petals={scene === 'hall'} display={character?.curios?.display} secondary={character?.curios?.secondary} outfit={character?.outfit} night={a?.period === 'evening' || a?.period === 'late'}
              onCurio={message => {
                life.interrupt()
                walk.stop()
                showReaction({ message, language }, 'wave')
              }}
              scope={game.saveScope} duet={cue?.duet} lampLit={cue?.lampLit} layout={layout} decorating={decorating} savedCake={cue?.savedCake} activeCode={station?.code}
              onReact={code => {
                if (!compact && code === 'tea_table' && offerTea && !teaSave) {
                  if (!havingTea) startTea()
                  return
                }
                const item = layout.placed.find(f => f.code === code)
                if (!item) return
                setPerformance(undefined)
                setReaction(prev => ({ ...prev, pose: 'idle' }))
                if (code === 'red_lantern' && (a?.period === 'evening' || a?.period === 'late')) drawLantern()
                if (code === 'wind_chime') play('bell')
                if (code === 'music_box') play('music')
                life.interactWith(item)
              }} />
            <PromiseScenery scene={cue?.promiseScene} />
            <SeasonOrnament reserved={layout.bouquet?.table} game={game} furniture={layout.placed}/>
            <WeatherLayer a={a} scene={scene} cottage />
            <GhostCorner seed={bootstrap?.ghost} game={game} onName={setGhostName} flight={flight} onLevel={setGhostLevel} cue={cue}/>
            {cue?.title && <div className="tale-caption"><Sparkles size={13}/>{cue.title[language === 'zh' ? 0 : 1]}</div>}
            {cue?.invitation && !walk.walking && !offerTea && !decorating &&
              <RoomInvite kind={cue.invitation} key={life.frame?.serial} finish={life.next}/>}
            <div className="actor-plane" style={actorStyle}>
              {walk.walking && <div className="walk-destination" aria-hidden="true" />}
              {!havingTea && !walk.walking && !decorating && words && <div className="character-dialogue" key={words} aria-live="polite">{words}</div>}
              <button type="button" className="character-button" data-facing={!walk.walking && (station && ['plum_bonsai','goldfish_bowl','snack_cabinet','music_box','incense_burner','plum_screen'].includes(station.code) ? station.x > anchor.x : cue?.flipped ?? station?.flipped) ? 'left' : walk.facing}
                disabled={decorating || !character} onClick={tapCharacter} aria-label={room.tap}>
                <span className="scene-contact-shadow" aria-hidden="true" />
                <span className="actor-feet" aria-hidden="true" ref={walk.feet} />
                <span className="actor-facing">
                  <CharacterArt
                    {...actor}
                    accessory={character?.style?.accessory}
                    aura={character?.style?.aura}
                    replay={reaction.sequence}
                    carryingBook={cue?.carry}
                    jumping={!actor.action && actor.pose !== 'idle' && actor.pose !== 'sleep'}
                    className="room-character"
                  />
                </span>
              </button>
            </div>
            {!havingTea && question && <LifeAnswers answer={life.answer} state={life.answerState} />}
          </section>
          {!compact && <div className="cottage-tools">
            <div className="cottage-summary">
              <div className="scene-label" title={room.sceneNames[scene]}>
                <MapPin size={14} aria-hidden="true" />
                <span className="wide-label">{room.sceneNames[scene]}</span>
                <span className="short-label">{room.shortScenes[scene]}</span>
              </div>
              {!havingTea && !question && !decorating && <WalkHint />}
            </div>
            {!havingTea && !question && <Link to="/wardrobe#backgrounds" className="scene-wardrobe" title={room.changeBackground} aria-label={room.changeBackground}>
              <Image size={16} aria-hidden="true" />
              <span className="wide-label">{language === 'zh' ? '换景' : 'Change room'}</span>
              <span className="short-label">{language === 'zh' ? '换景' : 'Backdrop'}</span>
            </Link>}
            <button type="button" className="scene-decorate" aria-label={decorating ? extra.done : extra.decorate}
              aria-expanded={decorating} aria-controls={decorating ? 'decorate' : undefined}
              onClick={() => setDecorating(value => !value)}>
              <Armchair size={16} aria-hidden="true" />
              <span className="wide-label">{decorating ? extra.done : extra.decorate}</span>
              <span className="short-label">{decorating ? extra.doneShort : extra.decorate}</span>
            </button>
            <CameraButton game={game} stage={sceneElement} onSynced={layout.refresh}/>
          </div>}
        </div>

        {!compact && offerTea && !havingTea && !decorating && <section className="surface first-tea-invite" aria-label={tea.title} data-life-control>
          <span className="first-tea-icon"><Coffee size={20} aria-hidden="true" /></span>
          <div>
            <strong>{tea.title}</strong>
            <p role="status">{teaSave === 'failed' ? tea.failed : teaSave === 'saving' ? tea.saving : tea.invite}</p>
          </div>
          <div className="first-tea-actions">
            {teaSave === 'failed'
              ? <button type="button" className="primary-button" onClick={() => void finishTea()}>{tea.retry}</button>
              : <button type="button" className="primary-button" disabled={layout.loading || !!pending || choosingFood || teaSave === 'saving'} onClick={startTea}>{tea.start}</button>}
            <button type="button" className="secondary-button" disabled={teaSave === 'saving'} onClick={skipTea}>{tea.skip}</button>
          </div>
        </section>}
        {cue?.tea && <TeaPanel scene={sceneElement} beat={cue.tea} words={words} ghost={ghostName || sceneCopy[language].ghost}
          walking={walk.walking} paused={life.teaPaused} pause={life.setTeaPaused} advance={life.advanceTea} skip={skipTea} />}

        {compact ? !havingTea && <MiniControls game={game} study={startStudy} care={interact}/> : <>
        <div className="room-action-zone">
          {decorating && <DecorationPanel layout={layout} />}
          {!decorating && dialogue === 'letter' && <Link className="room-letter" to="/story?letter=6">
            <Mail size={18} />{roomLetter[language].link}<ChevronRight size={16} />
          </Link>}
          {character && !decorating && !havingTea && <FurnitureDuets layout={layout} active={cue?.duet} onPlay={duet => {
            setPerformance(undefined)
            setReaction(prev => ({ ...prev, pose: 'idle' }))
            life.playDuet(duet)
          }} />}
          {character && !decorating && <PoseRibbon outfit={character.outfit} active={performance?.id} perform={perform} />}

          <CarePanel game={game} snacks={snacks} choosingFood={choosingFood} closeFood={() => setChoosingFood(false)}
            availableFood={availableFood} hasCatalog={!!catalog.data} error={catalog.error} retry={catalog.refresh}
            interact={interact} feedPurchasedFood={feedPurchasedFood}/>
        </div>

        <div className="room-side">
          <RoomStatus character={character} title={bootstrap?.title ?? null}/>
          {game.saveScope && !havingTea && !decorating && <PlumBranch game={game} />}
          {companion.status && !havingTea && !decorating &&
            <PromisePanel shortcut={game.shortcut} status={companion.status} makePromise={companion.makePromise} />}
          {companion.error ? <button type="button" className="secondary-button" onClick={companion.retry}>
            {companion.error} · {room.eventRetry}
          </button> : companion.status && <BondEntry status={companion.status} />}
          <QuestSummary game={game} />
        </div></>}
      </div>

      {!compact && (event || eventError) && (
        <section ref={eventCard} tabIndex={-1} id="event" className="event-card surface" aria-labelledby="event-heading">
          <span className="event-icon"><Gift size={23} aria-hidden="true" /></span>
          <div className="event-body">
            <h2 id="event-heading">{event?.title || room.event}</h2>
            <p>{event?.result || event?.description || eventError}</p>
            {eventError && <div className="event-choices"><button type="button" className="secondary-button" onClick={() => void reloadEvent()}>{room.eventRetry}</button></div>}
            {event && !event.choice && <div className="event-choices">
              {event.choices.map(choice => <button key={choice.id} type="button" className="secondary-button" disabled={!!pending || choosing || !character} onClick={() => void choose(choice.id)}>{choice.label}</button>)}
            </div>}
          </div>
        </section>
      )}
    </div>
  )
}
