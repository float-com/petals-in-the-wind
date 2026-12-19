import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { BookOpen, BookOpenText, CalendarCheck, ClipboardList, Coins, Gamepad2, House, LogOut, Menu, MessageCircle, Shirt, Store, X } from 'lucide-react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { errorMessage, RequestError } from './api'
import { AchievementBadge } from './art/AchievementBadge'
import { languageLabels } from './copy'
import { LanguageProvider, useLanguage } from './i18n'
import { networkWords } from './connectivity'
import { useConnection } from './useConnection'
import { AccessGate } from './AccessGate'
import { BetaFeedback } from './BetaFeedback'
import Quests from './Quests'
import Room from './Room'

import { useCommandMenu } from './CommandMenu'
import { usePlayerState, type GameControls } from './usePlayerState'
import { LifeNav } from './Life'
import { LightingTrigger } from './Appearance'
import { MiniLink } from './MiniRoom'
import { SoundControls, SoundProvider } from './Sound'

// A friend may leave the room open through an update. Let them reload only
// when they choose to, if an old page bundle is no longer on the server.
function PageUnavailable() {
  const { language } = useLanguage()
  return <section className="empty-state" role="alert">
    <p>{language === 'zh' ? '这个页面没能打开，请检查网络或刷新以获取新版本。' : 'Could not open this page. Check your connection or reload for the latest version.'}</p>
    <button className="secondary-button" onClick={() => window.location.reload()}>{language === 'zh' ? '刷新页面' : 'Reload page'}</button>
  </section>
}

function loadPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(() => load().catch(() => ({ default: PageUnavailable })))
}

const RainPreview = loadPage(async () => ({ default: (await import('./RainPreview')).RainPreview }))
const AlbumPage = loadPage(async () => ({ default: (await import('./Album')).AlbumPage }))
const OutingPage = loadPage(async () => ({ default: (await import('./Trips')).OutingPage }))
const CollectionPage = loadPage(async () => ({ default: (await import('./Collection')).CollectionPage }))
const Chat = loadPage(() => import('./Chat'))
const LooksPage = loadPage(() => import('./LooksPage'))
const Wardrobe = loadPage(() => import('./Wardrobe'))
const Diary = loadPage(() => import('./Diary'))
const Games = loadPage(() => import('./Games'))
const Story = loadPage(() => import('./Story'))
const Shop = loadPage(() => import('./Shop'))
const GardenPage = loadPage(async () => ({ default: (await import('./GardenWork')).GardenPage }))
const KitchenPage = loadPage(async () => ({ default: (await import('./GardenWork')).KitchenPage }))
const WorkPage = loadPage(async () => ({ default: (await import('./GardenWork')).WorkPage }))

const links = [
  { to: '/', label: 'room', Icon: House },
  { to: '/chat', label: 'chat', Icon: MessageCircle },
  { to: '/games', label: 'games', Icon: Gamepad2 },
  { to: '/quests', label: 'quests', Icon: ClipboardList },
  { to: '/story', label: 'story', Icon: BookOpenText },
  { to: '/shop', label: 'shop', Icon: Store },
  { to: '/wardrobe', label: 'wardrobe', Icon: Shirt },
  { to: '/diary', label: 'diary', Icon: BookOpen },
] as const

export type { GameControls } from './usePlayerState'

export default function App() {
  const { pathname, hash } = useLocation()
  // A shared preview link must not load the save or trigger a daily event.
  if (pathname === '/' && hash === '#rainy-night') {
    return <LanguageProvider key="preview" localOnly><Suspense fallback={null}><RainPreview /></Suspense></LanguageProvider>
  }
  return <AccessGate>{props =>
    <SoundProvider key={props.saveScope} scope={props.saveScope}><Game {...props} /></SoundProvider>
  }</AccessGate>
}

function Game({ saveScope, isActive, logout }: Pick<GameControls, 'saveScope' | 'isActive'> & { logout?: () => void }) {
  const { language, setLanguage, copy, number } = useLanguage()
  const connection = useConnection()
  const network = networkWords[language]
  const location = useLocation()
  const { pathname } = location
  const [navigationLocation, setNavigationLocation] = useState<string>()
  const menuButton = useRef<HTMLButtonElement>(null)
  const navigationOpen = navigationLocation === location.key
  const inRoom = pathname === '/'
  const compact = inRoom && location.hash === '#mini'
  const commands = useCommandMenu(() => setNavigationLocation(undefined), () => menuButton.current?.focus())
  const {
    game, bootstrap, dailyEvent, eventError, loadEvent, loadError, loading, reload,
    notice, setNotice, awards, setAwards,
  } = usePlayerState({ saveScope, isActive, shortcut: commands.shortcut }, inRoom, pathname === '/chat')
  const { character, pending, mutate } = game
  const checkIn = inRoom && location.hash === '#checkin' && !!character && !character.signed_in_today
  const focusedCheckIn = useRef<string>()
  useEffect(() => {
    focusedCheckIn.current = undefined
    setNavigationLocation(checkIn && menuButton.current?.getClientRects().length ? location.key : undefined)
  }, [location.key, checkIn])
  useEffect(() => {
    // The mobile button is hidden until React has committed the open menu.
    if (!checkIn || focusedCheckIn.current === location.key || pending) return
    if (menuButton.current?.getClientRects().length && !navigationOpen) return
    const target = document.getElementById('checkin')
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    focusedCheckIn.current = location.key
  }, [location.key, checkIn, navigationOpen, pending])
  useEffect(() => { setNotice(null) }, [pathname, setNotice])
  const awardDialog = useRef<HTMLDialogElement>(null)
  const { hasAwards } = game
  useEffect(() => {
    if (!hasAwards) return
    const dialog = awardDialog.current!
    dialog.showModal()
    return () => dialog.close()
  }, [hasAwards])

  const logoutLabel = language === 'zh' ? '退出存档' : 'Sign out'
  const menuLabel = language === 'zh' ? '菜单' : 'Menu'
  const closeNavigation = () => setNavigationLocation(undefined)
  const coinBalance = <span className="coin-pill" title={copy.common.coins}>
    <Coins size={17} aria-hidden="true" />
    <span>{character ? number(character.coins) : '—'}</span>
  </span>
  const signedIn = character?.signed_in_today
  const noticeText = notice && ('error' in notice ? errorMessage(notice.error, language) : notice.language === language ? notice.message : '')
  const isErrorNotice = !!notice && 'error' in notice
  const networkNotice = isErrorNotice && notice.error instanceof RequestError && notice.error.key === 'connection'

  return (
    <>
      <a className="skip-link" href="#game-main" onClick={event => {
        event.preventDefault()
        document.getElementById('game-main')?.focus()
      }}>{language === 'zh' ? '跳到游戏内容' : 'Skip to the game'}</a>
      {!compact && <><header className="site-header" onKeyDown={event => {
        if (event.key === 'Escape' && navigationOpen && menuButton.current?.getClientRects().length) {
          closeNavigation()
          menuButton.current.focus()
        }
      }}>
        <div className="site-header-inner">
          <NavLink to="/" end className="brand" aria-label={copy.header.home} onClick={closeNavigation}>
            <span className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none">
                <rect x="5.5" y="5.5" width="25" height="25" rx="7.5" stroke="currentColor" opacity=".5" />
                <g fill="currentColor">
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(72 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(144 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(216 18 18)" />
                  <ellipse cx="18" cy="13" rx="3.5" ry="4.5" transform="rotate(288 18 18)" />
                </g>
                <circle cx="18" cy="18" r="2.2" fill="#9a5261" />
              </svg>
            </span>
            <span>{copy.brand}</span>
          </NavLink>
          <div className="mobile-header-tools">
            {coinBalance}
            <MiniLink/>
            <LightingTrigger/>
            <button ref={menuButton} className="mobile-menu-toggle" type="button" aria-expanded={navigationOpen} aria-controls="site-navigation-panel" onClick={() => setNavigationLocation(navigationOpen ? undefined : location.key)}>
              {navigationOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
              {menuLabel}
            </button>
          </div>
          <div id="site-navigation-panel" className="site-navigation-panel" data-open={navigationOpen}>
            <nav className="site-nav" aria-label={copy.header.navigation}>
              {links.map(({ to, label, Icon }) => (
                <NavLink end={to === '/'} to={to} key={to} onClick={closeNavigation}>
                  <Icon size={17} strokeWidth={2} aria-hidden="true" />
                  <span>{copy.nav[label]}</span>
                </NavLink>
              ))}
            </nav>
            <LifeNav mobile onNavigate={closeNavigation} commands={commands.launch}/>
            <div className="header-tools">
              {coinBalance}
              <LightingTrigger/>
              <MiniLink/>
              <SoundControls compact />
              <button id="checkin" className="signin-button" type="button" disabled={signedIn || !!pending || !character} onClick={() => void mutate('/character/signin')} title={character?.streak ? copy.header.streak(number(character.streak), character.streak === 1) : copy.header.daily}>
                <CalendarCheck size={17} aria-hidden="true" />
                <span>{signedIn ? copy.header.checkedIn : copy.header.checkIn}</span>
              </button>
              <button className="language-switch" type="button" aria-label={copy.header.switchLanguage} title={copy.header.switchLanguage} onClick={() => {
                setLanguage(language === 'en' ? 'zh' : 'en')
                closeNavigation()
              }}>
                <span lang="en" className={language === 'en' ? 'language-active' : undefined}>{languageLabels.en}</span>
                <span aria-hidden="true">/</span>
                <span lang="zh-CN" className={language === 'zh' ? 'language-active' : undefined}>{languageLabels.zh}</span>
              </button>
              {logout && <button className="language-switch access-logout" type="button" aria-label={logoutLabel} title={logoutLabel} onClick={logout}><LogOut size={17} aria-hidden="true" /><span className="mobile-logout-label">{logoutLabel}</span></button>}
              {logout && <BetaFeedback pathname={pathname} onOpen={closeNavigation} restoreFocus={() => menuButton.current?.focus()} />}
            </div>
          </div>
        </div>
      </header>
      <LifeNav commands={commands.launch}/></>}
      {commands.menu}

      <main id="game-main" tabIndex={-1} className={compact ? 'page-shell page-shell--nook' : inRoom ? 'page-shell page-shell--room' : 'page-shell'}>
        {connection.lost ? (
          <div className="connection-banner" role="status" data-state="lost">
            <span>{network.offline}</span>
            <button type="button" disabled={connection.checking} onClick={connection.check}>
              {connection.checking ? network.checking : network.check}
            </button>
          </div>
        ) : loadError ? (
          <div className="connection-banner" role="status">
            <span>{errorMessage(loadError.error, language)}</span>
            <button type="button" disabled={loading} onClick={() => void reload()}>{copy.common.retry}</button>
          </div>
        ) : connection.restored && <p role="status" className="connection-banner" data-state="restored">{network.saved}</p>}
        <Suspense fallback={<p className="empty-state" role="status">{language === 'zh' ? '稍等一下，马上就好…' : 'Just a moment…'}</p>}>
          <Routes>
            <Route path="/" element={!character || !bootstrap ? <p className="empty-state" role="status">{language === 'zh' ? '正在沏茶…' : 'Steeping tea…'}</p> : <Room bootstrap={bootstrap} game={game} event={dailyEvent?.language === language ? dailyEvent.event : null} eventError={eventError?.language === language ? errorMessage(eventError.error, language) : ''} reloadEvent={loadEvent} />} />
            <Route path="/chat" element={<Chat game={game} />} />
            <Route path="/games" element={<Games game={game} />} />
            <Route path="/quests" element={<Quests game={game} />} />
            <Route path="/story" element={<Story game={game} />} />
            <Route path="/shop" element={location.hash === '#accessories'
              ? <LooksPage game={game} offline={connection.lost} shop/>
              : <Shop game={game} offline={connection.lost} />} />
            <Route path="/wardrobe" element={location.hash === '#looks'
              ? <LooksPage game={game} offline={connection.lost}/>
              : <Wardrobe game={game} />} />
            <Route path="/diary" element={<Diary game={game} />} />
            <Route path="/outing" element={<OutingPage game={game}/>} />
            <Route path="/garden" element={<GardenPage game={game}/>} />
            <Route path="/kitchen" element={<KitchenPage game={game}/>} />
            <Route path="/work" element={<WorkPage game={game}/>} />
            <Route path="/album" element={<AlbumPage game={game}/>} />
            <Route path="/collection" element={<CollectionPage game={game}/>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {!compact && <footer className="site-footer">
        {pathname === '/' && <p className="site-intro">{copy.room.intro}</p>}
        <span>{copy.brand}<span className="footer-star" aria-hidden="true"> ✦</span></span>
      </footer>}

      {noticeText && !networkNotice && <div className={isErrorNotice ? 'toast toast-error' : 'toast'} role={isErrorNotice ? 'alert' : 'status'}>{noticeText}<button type="button" aria-label={copy.common.dismiss} onClick={() => setNotice(null)}><X size={16} /></button></div>}
      {hasAwards && <dialog ref={awardDialog} className="award-dialog surface" role="alertdialog"
        aria-labelledby="award-heading" onCancel={() => setAwards([])} onClick={event => {
          if (event.target === event.currentTarget) setAwards([])
        }}>
        <div>
          <div className="award-icon">
            <AchievementBadge code={awards[0].award.code} />
            <svg className="award-bloom" aria-hidden="true" viewBox="0 0 224 142"
              stroke="#8b4850" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
              {[0, 1, 2, 3, 4, 5].map(i => <g key={i} transform={'translate(112 71) rotate(' + (i * 60 + 4) + ')'}>
                <g>
                  <path fill={i % 2 ? '#ffb6a5' : '#ed8a8d'} d="M0-52Q-15-61-6-67Q0-70 0-64Q3-70 8-65Q14-58 0-52Z"/>
                  <path d="M0-54L-2-59" fill="none"/>
                  <path transform="rotate(26) translate(0 -16)" fill="#ffda7f" stroke="#a36043" d="M0-50Q1-42 6-42Q1-41 0-34Q-1-41-6-42Q-1-42 0-50Z"/>
                </g>
              </g>)}
            </svg>
          </div>
          <h2 id="award-heading">{copy.diary.unlocked}</h2>
          {awards.filter(item => item.language === language).map(({ award }) => <p key={award.code}>{award.name}{award.reward ? ' · +' + copy.common.coinAmount(number(award.reward), award.reward === 1) : ''}</p>)}
          <button type="button" className="primary-button" onClick={() => setAwards([])}>{copy.diary.accept}</button>
        </div>
      </dialog>}
    </>
  )
}
