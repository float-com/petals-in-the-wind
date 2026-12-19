import { useLayoutEffect, useRef } from 'react'
import type { Place } from './art/TripScene'

const skies: Record<Place, string> = {
  gate: '#fff9cc', inn: '#ffe7ac', market: '#ffaa7a', trail: '#f8ffda',
  terraces: '#fffed3', cliffs: '#dcfffc', river: '#ffd4af', pool: '#bcfffa',
}

export function drawBreeze(ctx: CanvasRenderingContext2D, place: Place, t: number) {
  ctx.save()
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 680, 320)
  const night = place === 'pool' || place === 'river' || place === 'market'
  const water = place === 'pool' || place === 'cliffs' || place === 'river'
  const color = skies[place]
  ctx.lineCap = 'round'
  if (water) {
    ctx.strokeStyle = color
    for (let i = 0; i < 48; i++) {
      const y = 193 + i * 35 % (place === 'river' ? 107 : 85)
      const x = 146 + i * 63 % 382 + 6 * Math.sin(i + t)
      const pulse = (1 + Math.sin(i * 4.7 + t * 1.8)) / 2
      ctx.globalAlpha = .18 + .61 * pulse
      ctx.lineWidth = .6 + 1.3 * pulse
      ctx.beginPath()
      ctx.ellipse(x, y, 3 + pulse * 14, .75 + pulse * 1.7, 0, .03, Math.PI * .95)
      ctx.stroke()
    }
  }
  if (['cliffs', 'inn', 'terraces', 'pool', 'trail'].includes(place)) {
    for (let i = 0; i < 4; i++) {
      const x = ((t * (6 + i) + 237 * i + 117) % 1130) - 225
      const y = 86 + (i * 23 % 81)
      const mist = ctx.createRadialGradient(0, 0, 2, 0, 0, 114)
      mist.addColorStop(0, color)
      mist.addColorStop(1, color + '00')
      ctx.save()
      ctx.globalAlpha = night ? .18 : .38
      ctx.translate(x, y)
      ctx.scale(1.62, .094 + i * .024)
      ctx.fillStyle = mist
      ctx.fillRect(-120, -120, 240, 240)
      ctx.restore()
    }
  }
  if (!night) {
    for (let i = 0; i < 6; i++) {
      const x = ((t * 18 + 296) % 950) - 80 + i * 22
      const y = 38 + Math.sin(i * 1.5 + t * .65) * 12 + i * 4
      const wing = 4 * Math.sin(t * 4.8 + i * 1.6) - 3
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1 - i * .08, 1 - i * .08)
      ctx.strokeStyle = place === 'cliffs' ? '#fffbda' : '#61454a'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(-10, wing)
      ctx.quadraticCurveTo(-4, wing - 2, 0, 1)
      ctx.quadraticCurveTo(4, wing - 2, 11, wing)
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.fillStyle = color
  for (let i = 0; i < (night ? 32 : 15); i++) {
    const x = 8 + i * 113 % 664 + 11 * Math.sin(i + t * .74)
    const y = (night ? 250 - (i * 39 + t * 4) % 202 : (i * 59 + t * 12) % 349 - 20)
    ctx.globalAlpha = .25 + .7 * Math.abs(Math.sin(t + i * 7))
    ctx.beginPath()
    ctx.ellipse(x, y, night ? 1.7 : 3.8, 1 + Math.sin(t * 2 + i) * .6, i + t, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function TripBreeze({ place }: { place: Place }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const node = canvas.current!
    const ctx = node.getContext('2d')
    if (!ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let raf = 0
    let last = 0
    function frame(now: number) {
      if (now - last >= 1000 / 24) {
        drawBreeze(ctx!, place, now / 1000)
        last = now
      }
      raf = requestAnimationFrame(frame)
    }
    function update() {
      cancelAnimationFrame(raf)
      if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(frame)
      else drawBreeze(ctx!, place, 0)
    }
    const observer = new IntersectionObserver(entries => {
      visible = !!entries.at(-1)?.isIntersecting
      update()
    })
    observer.observe(node)
    update()
    reduced.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      reduced.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [place])
  return <canvas ref={canvas} className="trip-breeze" width="1360" height="640" aria-hidden="true"/>
}
