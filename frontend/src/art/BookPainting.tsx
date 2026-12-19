import { memo, useEffect, useRef } from 'react'
import { useSound } from '../Sound'
import { FireflyLandscape } from './FireflyPainting'
import { LanternLandscape } from './LanternPainting'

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

function skyLanterns(ctx: CanvasRenderingContext2D, act: number, time: number, bright: boolean) {
  const count = act === 3 && bright ? 44 : act === 2 ? 14 : 22
  const [left, width] = [[174, 347], [16, 640], [219, 236], [35, 658]][act]
  for (let i = 0; i < count; i++) {
    const rise = (i * .618 + time * (.027 + (i % 5) * .008)) % 1
    const base = left + (i * 109 % width)
    const x = base + 12 * Math.sin(time * .6 + i)
    const start = act === 1 && base < 390 ? 102 : act === 2 ? 245 : 216
    const end = act === 2 ? 131 + Math.abs(base - 345) * .4 : -12
    const y = start + rise * (end - start)
    if (act === 3 && base >= 376 && base <= 532) continue
    ctx.save()
    ctx.globalAlpha = Math.min(1, rise * 7, (1 - rise) * 8)
    ctx.translate(x, y)
    const s = (.55 + (i % 7) * .18) * (1 - rise * .36)
    ctx.scale(s, s)
    ctx.rotate(Math.sin(time + i * 2.14) * .14)
    const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 19)
    glow.addColorStop(0, '#ffbb5ca6')
    glow.addColorStop(1, '#ff932000')
    ctx.fillStyle = glow
    ctx.fillRect(-19, -19, 38, 38)
    ctx.fillStyle = '#ff884c'
    ctx.beginPath()
    ctx.moveTo(-5, -6)
    ctx.quadraticCurveTo(0, -9, 5, -6)
    ctx.lineTo(3.5, 5)
    ctx.quadraticCurveTo(0, 7, -3.5, 5)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fff2a1'
    ctx.fillRect(-3, -5, 6, 8)
    ctx.fillStyle = '#f46935'
    ctx.fillRect(-.6, 5, 1.2, 4)
    ctx.restore()
  }
}

const Sky = memo(function Sky({ act, active, bright, lights }: {
  act: number; active: boolean; bright: boolean; lights: typeof motes
}) {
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
        lights(ctx!, act, age / 1000, bright)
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
  }, [active, act, bright, reduced, lights])
  return <canvas width="720" height="480" aria-hidden="true" ref={element}/>
})

export function BookPainting({ id, title, active = false, bright = false, shot = 0 }: {
  id: number; title: string; active?: boolean; bright?: boolean; shot?: number
}) {
  const festival = id >= 14
  const act = id - (festival ? 14 : 10)
  const Landscape = festival ? LanternLandscape : FireflyLandscape
  return <span className="book-landscape" role="img" aria-label={title} data-scene={id} data-shot={shot}>
    <Landscape act={act}/>
    <Sky act={act} active={active} bright={bright} lights={festival ? skyLanterns : motes}/>
  </span>
}
