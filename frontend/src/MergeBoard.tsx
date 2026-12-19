import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Coins, Sparkles } from 'lucide-react'
import { errorMessage, post } from './api'
import { Wisp } from './GhostCorner'
import { useLanguage } from './i18n'
import { arrowDirection, directions, swipeDirection, translation, wispStage, type Direction, type PlumBoard, type PlumRound } from './mergePlay'
import { useSound } from './Sound'
import './merge.css'

const arrows = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown }

function Plum({ value }: { value: number }) {
  const paint = value === 32 ? '#ad4561' : value === 16 ? '#e46972' : '#f9a7a5'
  return <svg viewBox="0 0 96 88" stroke="#783f38" strokeWidth="3.1" strokeLinejoin="round" strokeLinecap="round" fill={paint} aria-hidden="true">
    <path d="M17 78Q35 70 48 44" strokeWidth="5" fill="none"/>
    <path d="M31 68Q38 43 9 42Q12 62 31 68Z" fill="#91b990"/>
    {value > 2 && <path d="M40 60Q73 48 80 68Q55 78 40 60Z" fill="#669b83"/>}
    {value < 8 ? <g transform="rotate(24 48 42)">
      <path d="M48 61C0 49 40 2 48 14C64 0 87 50 48 61Z"/>
      <path d="M48 59Q71 42 48 14M28 33Q51 39 48 59" fill="none" strokeWidth="2"/>
      <path d="M35 55Q44 50 48 60Q51 48 62 54Q56 64 48 64Z" fill="#82a485"/>
      {value === 4 && <path d="M42 44Q11 19 34 10Q48 8 49 29" fill="#fcdbcf"/>}
    </g> : <g transform="translate(51 40) rotate(12)">
      {[0, 72, 144, 216, 288].map(angle =>
        <path key={angle} transform={'rotate(' + angle + ')'} d="M0 4C-28 -8 -20 -42 0 -32C20 -42 28 -8 0 4Z"/>)}
      {value > 8 && [0, 72, 144, 216, 288].map(angle =>
        <path key={angle} transform={'rotate(' + (angle + 36) + ')'} d="M0 5Q-17 -20 0 -22Q17 -20 0 5" fill="#ffcdaf" stroke="none"/>)}
      <circle r="9" fill="#ffd475"/>
      {value === 32 && [0, 72, 144, 216, 288].map(angle =>
        <circle key={angle} transform={'rotate(' + angle + ')'} cy="-14" r="3.3" strokeWidth="1.5" fill="#ffe590"/>)}
    </g>}
  </svg>
}

function Emblem({ value }: { value: number }) {
  const stage = wispStage(value)
  return stage ? <Wisp level={stage} act={value === 2048 ? 'lantern' : undefined}/> : <Plum value={value}/>
}

export function MergeArt() {
  return <span aria-hidden="true" className="merge-sample">
    <Plum value={16}/><Wisp level={2}/><Wisp level={5}/><Plum value={32}/>
  </span>
}

export function MergeResult({ board }: { board: PlumBoard }) {
  const { language, number } = useLanguage()
  return <p className="merge-summary"><Emblem value={board.highest}/>
    {language === 'zh' ? '最大合成' : 'Top tile'} {board.highest} · {number(board.revision)} {language === 'zh' ? '步' : 'moves'}</p>
}

function Tiles({ board, before }: { board: PlumBoard; before?: number[] }) {
  return <div className="merge-squares" key={board.revision}>
    {board.cells.map((value, i) => {
      const from = before ? board.destinations.flatMap((to, j) => to === i ? [j] : []) : []
      const pop = before && from.length !== 1
      return <div className="merge-space" key={i}>
        {before && from.map(origin => <span key={origin} aria-hidden="true" className="merge-slide"
          style={{ '--from': translation(origin, i) } as CSSProperties}>
          <span className="merge-tile" data-value={before[origin]}><Emblem value={before[origin]}/><b>{before[origin]}</b></span>
        </span>)}
        {!!value && <span className={'merge-tile' + (before ? (pop ? ' pop' : ' settled') : '')} data-value={value}>
          <Emblem value={value}/><b>{value}</b>
        </span>}
      </div>
    })}
  </div>
}

export default function MergeBoard({ initial, finish, leave, pending }: {
  initial: PlumRound; finish: (revision: number) => void; leave: () => void; pending: boolean
}) {
  const { language, number } = useLanguage()
  const { play } = useSound()
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const [board, setBoard] = useState(initial.merge)
  const [before, setBefore] = useState<number[]>()
  const [error, setError] = useState<unknown>()
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const puzzle = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ id: number; x: number; y: number }>()
  const sending = useRef(false)
  const queued = useRef<Direction>()
  const active = useRef(false)
  const canMove = board.state === 'playing' && !confirm && !error
  const level = wispStage(board.highest)
  const status = {
    won: t('梅开满盘，点亮 2048！', 'All in bloom! You lit up 2048.'),
    full: t('棋盘已满，没有可合并的花了。', 'No matches left. The garden is full.'),
    limit: t('已走满 4096 步，收下这盘梅花吧。', 'You reached 4,096 moves. Collect your blossoms.'),
    playing: t('滑动棋盘或按方向键。相同数字相碰会合成一块。', 'Swipe or use the arrow keys. Matching numbers join into one tile.'),
  }
  const labels = { left: t('向左', 'Left'), right: t('向右', 'Right'), up: t('向上', 'Up'), down: t('向下', 'Down') }

  async function move(first: Direction) {
    if (!canMove || pending) return
    if (sending.current) {
      queued.current = first
      return
    }
    sending.current = true
    setBusy(true)
    let current = board
    let direction: Direction | undefined = first
    try {
      while (direction && active.current && current.state === 'playing') {
        queued.current = undefined
        const next: PlumBoard = await post<PlumBoard>('/games/merge', {
          round_id: initial.round_id, direction, revision: current.revision,
        }, language)
        if (!active.current) return
        setBlocked(next.revision === current.revision)
        if (next.revision !== current.revision) {
          setBefore(current.cells)
          setBoard(next)
          if (next.score > current.score) play('hit', wispStage(next.highest) + 1)
          current = next
        }
        direction = queued.current
      }
    } catch (cause) {
      if (active.current) setError(cause)
    } finally {
      sending.current = false
      if (active.current) setBusy(false)
    }
  }

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const dir = arrowDirection(e.key)
      if (!dir || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || !canMove) return
      const focus = document.activeElement
      if (focus !== document.body && focus !== puzzle.current?.closest('.arcade-play') && !puzzle.current?.contains(focus)) return
      e.preventDefault()
      if (!e.repeat) void move(dir)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  return <div className="merge-board" ref={puzzle}>
    <div className="merge-frame" data-state={board.state} tabIndex={0} role="group" aria-label={t('四乘四梅花棋盘', 'Four by four plum board')}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0 || !canMove) return
        e.currentTarget.setPointerCapture(e.pointerId)
        pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      }}
      onPointerCancel={() => { pointer.current = undefined }}
      onPointerUp={e => {
        const start = pointer.current
        if (!start || start.id !== e.pointerId) return
        pointer.current = undefined
        const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y)
        if (dir) void move(dir)
      }}>
      <Tiles board={board} before={before}/>
    </div>
    <div className="merge-tools">
      <div className="merge-readout" aria-live="polite">
        <span>{t('得分', 'Score')}<b>{number(board.score)}</b></span>
        <span>{t('步数', 'Moves')}<b>{number(board.revision)}</b></span>
        <span>{t('最高', 'Best')}<b>{board.highest}</b></span>
      </div>
      <div className="merge-arrows" aria-busy={busy}>
        {directions.map(dir => {
          const Icon = arrows[dir]
          return <button key={dir} className="secondary-button" type="button" disabled={!canMove || pending}
            aria-label={labels[dir]} data-dir={dir} onClick={() => void move(dir)}><Icon size={22} aria-hidden="true"/></button>
        })}
      </div>
      <p className="merge-hint" role="status">{blocked && canMove ? t('这边走不动啦，换个方向。', 'Blocked. Try another direction.') : status[board.state]}</p>
      <div className="merge-guide">
        <Emblem value={Math.max(board.highest, 64)}/>
        <span>{board.highest === 2048 ? t('金梅灯', 'Golden lantern') : level ? t('阿飘', 'Wisp') + ' Lv.' + level : t('合到 64，遇见阿飘', 'Meet Wisp at 64')}
          <small>{level === 5 ? t('五级阿飘合在一起，点亮金梅灯。', 'Join two Lv.5 Wisps to light the lantern.')
            : t('64 到 1024 长至五级，2048 点灯。', 'Reach Lv.5 at 1024, light a lantern at 2048.')}</small>
        </span>
      </div>
      <p className="merge-prize">{t('本局可领', 'Round rewards')} <Coins size={16} aria-hidden="true"/> +{board.coins}
        <Sparkles size={16} aria-hidden="true"/> +{board.exp} XP</p>
      {!!error && <p className="inline-error" role="alert">{errorMessage(error, language)} {t('返回后再进入即可同步。', 'Leave and reopen to sync.')}</p>}
      {confirm ? <div className="merge-choice">
        <p>{t('提前结算会用掉今天一次机会。', 'Collecting now uses one play today.')}</p>
        <button type="button" className="secondary-button" onClick={() => setConfirm(false)}>{t('继续玩', 'Keep playing')}</button>
        <button className="primary-button merge-confirm" type="button" disabled={pending} onClick={() => finish(board.revision)}>{t('确认结算', 'Collect now')}</button>
      </div> : <div className="merge-choice">
        <button type="button" className="secondary-button merge-leave" disabled={busy} onClick={leave}>{t('保存离开', 'Save & leave')}</button>
        <button type="button" className="primary-button merge-collect" disabled={!board.revision || busy || !!error || pending}
          onClick={() => board.state === 'playing' ? setConfirm(true) : finish(board.revision)}>{t('结算本局', 'Collect')}</button>
      </div>}
    </div>
  </div>
}
