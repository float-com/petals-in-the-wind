import { memo, useEffect, useRef } from 'react'
import { useSound } from '../Sound'
import { FireflyLandscape } from './FireflyPainting'

function motes(ctx: CanvasRenderingContext2D, act: number, t: number, bright: boolean) {
  const count = act === 3 && bright ? 94 : 43
  for (let i = 0; i < count; i++) {
    const p = (i * 71 % count) / count
    const angle = i * 27.55
    const size = 1.7 + (i * 67 % 13) / 7
    const tide = t * (.4 + (i % 5) * .1)
    const x = 70 + 588 * p + Math.sin(angle + tide) * 14
    const y = (act === 3 && bright
      ? 322 + Math.sin(p * 6 + (i % 2 ? .6 : -.6)) * 60
      : 198 + i * 79 % 231) + Math.cos(angle + tide * 1.53) * 16
    const color = i % 4 ? '#e8f99f' : '#ffe39e'
    ctx.globalAlpha = .6 + .37 * Math.cos(t * 1.4 + angle)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 11
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.globalAlpha *= .14
    ctx.beginPath()
    ctx.arc(x, y, size * 2.8, 0, Math.PI * 2)
    ctx.fill()
  }
}

const Fireflies = memo(function Fireflies({ act, active, bright }: { act: number; active: boolean; bright: boolean }) {
  const element = useRef<HTMLCanvasElement>(null)
  const { reduced } = useSound()
  useEffect(() => {
    const canvas = element.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0
    let visible = false
    let previous = 0
    let age = 0
    function draw(t: number) {
      if (t - previous >= 40 || !previous) {
        age += previous ? Math.min(80, t - previous) : 0
        previous = t
        ctx!.clearRect(0, 0, canvas.width, canvas.height)
        motes(ctx!, act, age / 1000, bright)
      }
      if (active && !reduced && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function resume() {
      cancelAnimationFrame(frame)
      previous = 0
      if (visible && !document.hidden) draw(performance.now())
    }
    draw(0)
    if (!active || reduced) return
    const view = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting
      resume()
    })
    view.observe(canvas)
    document.addEventListener('visibilitychange', resume)
    return () => {
      cancelAnimationFrame(frame)
      view.disconnect()
      document.removeEventListener('visibilitychange', resume)
    }
  }, [active, act, bright, reduced])
  return <canvas width="720" height="480" aria-hidden="true" ref={element}/>
})

export function BookPainting({ id, title, active = false, bright = false, shot = 0 }: {
  id: number; title: string; active?: boolean; bright?: boolean; shot?: number
}) {
  const act = id - 10
  return <span className="book-landscape" role="img" aria-label={title} data-scene={id} data-shot={shot}>
    <FireflyLandscape act={act}/>
    <Fireflies act={act} active={active} bright={bright}/>
  </span>
}
