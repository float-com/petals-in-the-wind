import { TravelCharm } from './CurioCabinet'
import { type CSSProperties } from 'react'
import { Clock3, Coins, Grid2X2, Music2, Flower2, Gamepad2, Ghost, GalleryVerticalEnd, Sparkles, Star } from 'lucide-react'
import type { GameControls } from './App'
import { errorMessage } from './api'
import { backgrounds, CharacterArt } from './art/CharacterArt'
import { comboAt, type GameRound, type GameType, type Move, type TimedGame } from './gamesQuests'
import { LanternArt, LanternIntro, LanternGame, LanternResult } from './LanternGame'
import MergeBoard, { MergeArt, MergeResult } from './MergeBoard'
import MemoryBoard from './MemoryBoard'
import { arcadeCopy } from './gamesQuestsCopy'
import { useLanguage } from './i18n'
import { useQuestTarget } from './useQuestTarget'
import { useArcade } from './useArcade'
import './games-quests.css'

const gameIcons = { ghost: Ghost, rps: Gamepad2, blossom: Flower2, memory: GalleryVerticalEnd, rhythm: Music2, merge: Grid2X2 }
const games: GameType[] = ['rhythm', 'merge', 'ghost', 'rps', 'blossom', 'memory']
const moves: Move[] = ['rock', 'paper', 'scissors']

export default function Games({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const text = arcadeCopy[language]
  const {
    active, allowed, available, commandNotice, inProgress, loadError, now, phase, roundError, series, starting,
    choose, dismissNotice, exit, hit, nextMove, retry, settle, start, toggleSeries,
  } = useArcade(game)
  useQuestTarget(!!available)
  function shortTime(seconds: number) {
    const zero = number(0)
    return number(Math.floor(seconds / 60)).padStart(2, zero) + ':' + number(seconds % 60).padStart(2, zero)
  }

  const activeGame = phase ? text.games[phase.game] : null
  const scene = game.character?.background || 'hall'
  const combo = phase?.step === 'timed' ? comboAt(phase.round, phase.hits, now - phase.started) : 0
  const rpsLeft = allowed('rps').allowance?.remaining
  const seriesActive = !!series && Math.max(series.player, series.opponent) < 2

  return (
    <>
      <div className="room-heading">
        <div><h1>{text.title}<span className="heading-flower" aria-hidden="true">✦</span></h1><p>{text.subtitle}</p></div>
      </div>
      <TravelCharm game={game} moment={2} event={phase?.game}/>
      {commandNotice && <p className="surface empty-state" role="status">
        {inProgress ? (language === 'zh' ? '请先完成或退出当前游戏。' : 'Finish or leave the current game first.') : text.usedUp}
        <button type="button" onClick={dismissNotice}>{copy.common.dismiss}</button>
      </p>}
      {loadError && <div className="arcade-error surface"><p className="inline-error" role="alert">{errorMessage(loadError.cause, language)}</p><button className="secondary-button" type="button" onClick={retry}>{copy.common.retry}</button></div>}
      {phase && activeGame && (
        <section className={'surface arcade-play arcade-' + phase.game} aria-labelledby="arcade-active" ref={active} tabIndex={-1}>
          <header className="arcade-play-header">
            <h2 id="arcade-active">{activeGame.name}</h2>
            {phase.step === 'timed' && <div className="arcade-meters">
              <span aria-label={text.clock}><Clock3 size={15} aria-hidden="true" />{shortTime(Math.max(0, Math.ceil((phase.round.duration_seconds * 1000 - now + phase.started) / 1000)))}</span>
              <span><Star size={15} aria-hidden="true" />{phase.game === 'ghost' ? text.score : text.points} {number(phase.hits.length)}</span>
              <span className="arcade-combo">{text.combo} {number(combo)} {combo >= 3 && '×2'}</span>
            </div>}
            {phase.game === 'rps' && series && <div className="arcade-meters">
              <span>{text.challenge} · {text.you} {series.player} – {series.opponent} {copy.characterName}</span>
            </div>}
          </header>
          {phase.step === 'tune' && <LanternIntro start={difficulty => void start('rhythm', difficulty)} busy={!!starting} leave={exit}/>}
          {phase.step === 'song' && <LanternGame round={phase.round} started={phase.started} pending={!!game.pending}
            onFinish={() => void settle({ game_type: 'rhythm', round_id: phase.round.round_id })}/>}
          {phase.step === 'merge' && <MergeBoard initial={phase.round} pending={!!game.pending} leave={exit}
            finish={revision => void settle({ game_type: 'merge', round_id: phase.round.round_id, revision })}/>}
          {phase.step === 'memory' && <MemoryBoard initial={phase.round} onExit={exit} pending={!!game.pending}
            onFinish={() => void settle({ game_type: 'memory', round_id: phase.round.round_id })} />}
          {phase.step === 'timed' && (
            <TimedArena round={phase.round} now={now} started={phase.started} targetLabel={text.target[phase.game]} scene={backgrounds[scene]} gameType={phase.game} hits={phase.hits} hit={hit} />
          )}
          {phase.step === 'timed' && <div className="arcade-coach">
            <CharacterArt outfit={game.character?.outfit} pose={combo >= 3 ? 'heart' : combo ? 'wave' : phase.hits.length ? 'shy' : 'idle'} />
            <p className="arcade-reaction" aria-live="polite">
              {combo ? text.hitLines[phase.game][(phase.hits.length - 1) % text.hitLines[phase.game].length] : text.liveHint[phase.game]}
            </p>
          </div>}
          {phase.step === 'choose' && <div className="arcade-rps">
            <CharacterArt outfit={game.character?.outfit} pose="wave" className="arcade-hutao" />
            {(!series || series.player + series.opponent === 0) && <>
              <button type="button" className="secondary-button series-mode" aria-pressed={!!series}
                disabled={!series && (rpsLeft ?? 0) < 3}
                onClick={toggleSeries}>{text.challenge}</button>
              <small>{text.challengeHint}</small>
            </>}
            <p>{text.movesPrompt}</p>
            <div className="arcade-moves">{moves.map(move =>
              <button key={move} type="button" className="secondary-button arcade-move" onClick={() => choose(move)}><MoveArt move={move}/><span>{text.moves[move]}</span></button>
            )}</div>
            <button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button>
          </div>}
          {phase.step === 'counting' && <div className="arcade-rps">
            <CharacterArt outfit={game.character?.outfit} pose="wave" className="arcade-hutao" />
            <div className="arcade-showdown"><MoveArt move="rock" />
              <strong className="arcade-countdown">{number(Math.max(1, Math.ceil((phase.until - now) / 1000)))}</strong>
              <MoveArt move="rock" /></div>
            <p>{text.counting}</p>
          </div>}
          {phase.step === 'settling' && <p className="empty-state" role="status">{text.settling}</p>}
          {phase.step === 'failed' && <div className="arcade-error"><p className="inline-error" role="alert">{text.settlementFailed}</p><button type="button" className="primary-button" disabled={!!game.pending} onClick={() => void settle(phase.submission)}>{copy.common.retry}</button><button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button></div>}
          {phase.step === 'result' && <div className="arcade-result">
            <div className="arcade-summary">
              <span className="arcade-result-caption">{text.result}</span>
              <h3>{text.outcomes[phase.result.outcome]}</h3>
              {series && !seriesActive && <strong>{series.player === 2 ? text.challengeWon : text.challengeLost}</strong>}
              {seriesActive && rpsLeft === 0 && <strong>{text.usedUp}</strong>}
              <p>{phase.result.message_translations?.[language] ?? (phase.language === language ? phase.result.message : text.reply[phase.result.outcome])}</p>
            </div>
            <div className="arcade-details">
              {phase.result.move && phase.result.hutao_move ? (
                <div className="arcade-result-moves">
                  <MoveResult move={phase.result.move} label={text.yourMove} name={text.moves[phase.result.move]} />
                  <MoveResult move={phase.result.hutao_move} label={text.herMove} name={text.moves[phase.result.hutao_move]} />
                </div>
              ) : <p className="arcade-result-points">{phase.game === 'memory' ? text.pairs : phase.game === 'rhythm' || phase.game === 'merge' ? text.score : text.points} <strong>{number(phase.result.score)}</strong>
                {phase.game !== 'memory' && phase.game !== 'merge' && <> · {text.best} <strong>{number(phase.result.best_combo)}</strong></>}</p>}
              {phase.result.merge && <MergeResult board={phase.result.merge}/>}
              {phase.result.grades && <LanternResult grades={phase.result.grades}/>}
              <dl className="arcade-rewards">
                <div><dt><Coins size={16} aria-hidden="true" />{text.coins}</dt><dd>+{number(phase.result.coins_earned)}</dd></div>
                <div><dt><Sparkles size={16} aria-hidden="true" />{text.exp}</dt><dd>+{number(phase.result.exp_earned)}</dd></div>
                {phase.game === 'blossom' && <div><dt><Flower2 size={16} aria-hidden="true" />{text.fullness}</dt><dd>+{number(phase.result.hunger_earned)}</dd></div>}
              </dl>
              <button type="button" className="primary-button" disabled={!!starting || !allowed(phase.game).allowance?.remaining || !!allowed(phase.game).wait}
                onClick={() => seriesActive ? nextMove() : void start(phase.game)}>
                {starting ? text.starting : seriesActive ? text.nextHand : text.playAgain}</button>
              <button type="button" className="arcade-back" onClick={exit}>{text.backToGames}</button>
            </div>
            <CharacterArt outfit={game.character?.outfit} pose={phase.result.outcome === 'win' ? 'heart' : 'shy'} className="arcade-hutao" />
          </div>}
          {(phase.step === 'result' || phase.step === 'tune') && roundError && <p className="inline-error" role="alert">{errorMessage(roundError.cause, language)}</p>}
        </section>
      )}
      {!phase && roundError && <p className="inline-error" role="alert">{errorMessage(roundError.cause, language)}</p>}
      {(!available && !loadError) && <p className="empty-state" role="status">{text.loading}</p>}
      <div className="arcade-card-grid">
        {games.filter(id => !inProgress || (id !== 'rhythm' && id !== 'merge')).map(id => {
          const Icon = gameIcons[id]
          const { allowance, wait } = allowed(id)
          return <article key={id} tabIndex={-1} id={'game-' + id} className={'surface arcade-card arcade-' + id}>
            {id === 'rhythm' ? <LanternArt/> : id === 'merge' ? <MergeArt/> : <span className="arcade-emblem" aria-hidden="true"><Icon size={27} /></span>}
            <h2>{text.games[id].name}</h2>
            <p>{text.games[id].rules}</p>
            {(id === 'blossom' || id === 'ghost') && <p>{text.comboHint}</p>}
            <p className="arcade-points">{text.games[id].points}</p>
            <footer>
              <div>
                {allowance && <small>{text.left(number(allowance.remaining), number(allowance.limit))}</small>}
                {allowance && !allowance.remaining ? <small>{text.usedUp}</small> : wait ? <small>{text.wait(shortTime(wait))}</small> : null}
              </div>
              <button type="button" className="primary-button" disabled={!!starting || inProgress || !allowance?.remaining || !!wait} onClick={() => void start(id)}>{starting === id ? text.starting : text.start}</button>
            </footer>
          </article>
        })}
      </div>
    </>
  )
}

function MoveResult({ move, label, name }: { move: Move; label: string; name: string }) {
  return <div><MoveArt move={move} /><span>{label} <strong>{name}</strong></span></div>
}

function MoveArt({ move }: { move: Move }) {
  return <svg className="arcade-hand" aria-hidden="true" viewBox="0 0 52 52" fill="#ffe3ba" stroke="#764638" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
    {move === 'paper' ? <path d="M14 39 4 25Q2 18 8 20L14 26 11 10Q12 4 17 8L21 21V6Q23 0 27 5L29 20 33 7Q38 3 39 10L36 23 42 14Q48 11 47 19L42 37Q32 51 14 39Z"/>
      : move === 'scissors' ? <path d="M13 39Q3 22 16 23L10 9Q11 2 17 5L26 21 32 5Q38 0 40 7L35 24Q43 21 43 29L42 36Q33 51 13 39Z"/>
      : <path d="M11 38Q4 28 11 22L11 15Q13 8 19 12 22 5 28 11 34 8 37 15 44 13 44 24L42 36Q35 49 11 38Z"/>}
    {move !== 'paper' && <path d="M12 23Q26 18 30 25Q31 30 21 30L23 35M35 24Q30 35 40 32"/>}
    {move === 'rock' && <path d="M19 21V13M28 22V12"/>}
    <path d="M14 39Q26 44 41 38L41 46Q28 51 14 47Z" fill="#ce6570"/>
  </svg>
}

function TimedArena({ round, now, started, targetLabel, scene, gameType, hits, hit }: {
  round: GameRound
  now: number
  started: number
  targetLabel: string
  scene: string
  gameType: TimedGame
  hits: string[]
  hit: (id: string) => void
}) {
  const elapsed = Math.max(0, now - started)
  const Icon = gameIcons[gameType]
  const last = round.targets.find(t => t.id === hits.at(-1))
  const bonus = comboAt(round, hits, elapsed) >= 3
  return <div className="arcade-arena" style={{ backgroundImage: 'url(' + scene + ')' }}>
    {last && elapsed < last.offset_ms + last.duration_ms + 750 && <span className="arcade-gain" key={'hit-' + last.id}
      style={{ left: last.x + '%', top: last.y + '%' }} aria-hidden="true">+{gameType === 'ghost' ? 5 : 3}{bonus && ' ×2'}</span>}
    {elapsed < round.duration_seconds * 1000 && round.targets
      .filter(target => elapsed >= target.offset_ms && elapsed < target.offset_ms + target.duration_ms && !hits.includes(target.id))
      .map(target => (
        <button
          key={target.id}
          type="button"
          className="arcade-target"
          aria-label={targetLabel}
          style={{
            left: target.x + '%',
            top: target.y + '%',
            '--target-life': target.duration_ms + 'ms',
          } as CSSProperties}
          onClick={() => hit(target.id)}
        >
          <Icon size={28} aria-hidden="true" />
        </button>
      ))}
  </div>
}
