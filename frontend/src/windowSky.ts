import type { Atmosphere, BackgroundId } from './api'

type Brush = CanvasRenderingContext2D
type Time = Pick<Atmosphere, 'weather' | 'period'>

// Positions in the 1672 × 941 painting space, centred in a single pane.
// Keep the hall's existing painted halo behind our new sun and moon.
import { panoramas } from './panoramas.ts'

const windows = {
  bamboo: panoramas.bamboo.sky, harbor: panoramas.harbor.sky, snow_lodge: panoramas.snow_lodge.sky,
  hall: { x: 1010, y: 250, r: 38, top: 174, horizon: 408 },
  cyber: { x: 755, y: 215, r: 28, top: 171, horizon: 405 },
  greenhouse: { x: 877, y: 265, r: 23, top: 226, horizon: 449 },
}
const wash = {
  morning: ['#83c4ed', '#ffe7ae', '#ffb788'],
  afternoon: ['#569edc', '#bce7f1', '#fff5d9'],
  evening: ['#8e598f', '#fa8377', '#ffcb73'],
  late: ['#111840', '#283970', '#6753a2'],
}
const clouds = [
  'M-115 9Q-97 1-67 1Q-48-17-19-11C-6-32 33-39 45-13Q68-16 74 0Q103 0 121 6Q87 11 28 9L-18 14Z',
  'M-125 3Q-72 0-62-5Q-46-13-26-11C-11-22 15-21 24-8Q56-10 71-2L128 3L69 5L16 4L-22 9Z',
]
const stars = Array.from({ length: 63 }, (_, i) => ({
  x: 372 + (i * 349.2) % 941, y: ((i * 11 + i * i * 37.6) % 168) + 6,
  r: i % 6 === 0 ? 3.3 : 1.2 + i % 3 * .43, phase: i * 4.112,
}))

function halo(ctx: Brush, radius: number, color: string) {
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
  light.addColorStop(0, color)
  light.addColorStop(.44, color + '70')
  light.addColorStop(1, color + '00')
  ctx.fillStyle = light
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius)
}

export function windowPainter(ctx: Brush, scene: BackgroundId, { period, weather }: Time) {
  const { x, y, r, top, horizon } = windows[scene]
  const night = period === 'late'
  const evening = period === 'evening'
  const overcast = weather === 'rain' || weather === 'cloud' || weather === 'snow'
  const density = weather === 'rain' ? .7 : weather === 'snow' ? .57 : weather === 'cloud' ? .49 : .29
  const [zenith, middle, edge] = wash[period]
  const sky = ctx.createLinearGradient(0, top, 0, horizon)
  sky.addColorStop(0, zenith + (night ? 'ff' : 'd0'))
  sky.addColorStop(.36, middle + (night ? 'd4' : 'a1'))
  sky.addColorStop(.72, edge + (evening ? 'aa' : '53'))
  sky.addColorStop(1, edge + '00')
  const wisps = clouds.map(path => new Path2D(path))
  const mist = ctx.createLinearGradient(0, top, 0, horizon)
  mist.addColorStop(0, weather === 'snow' ? '#cce0f1' : night ? '#171d44' : '#344b71')
  mist.addColorStop(1, '#b7bedd00')

  return (time: number) => {
    ctx.save()
    ctx.scale(1536 / 1672, 1024 / 941)
    ctx.fillStyle = sky
    ctx.fillRect(150, top - 3, 1330, horizon - top + 5)
    if (overcast) {
      ctx.globalAlpha = density * .78
      ctx.fillStyle = mist
      ctx.fillRect(150, top - 3, 1330, horizon - top + 5)
    }
    if (night) {
      ctx.fillStyle = '#fff0c0'
      for (const star of stars) {
        const yy = star.y + top
        if (Math.hypot(star.x - x, yy - y) < r * 1.6) continue
        const pulse = .54 + .42 * Math.sin(time * (1.17 + star.r * .16) + star.phase)
        const size = star.r * (.7 + .43 * pulse)
        ctx.globalAlpha = pulse * (overcast ? .58 : 1)
        ctx.beginPath()
        ctx.arc(star.x, yy, size, 0, 2 * Math.PI)
        ctx.fill()
        if (star.r >= 3) {
          ctx.fillRect(star.x - size * 2, yy - .8, size * 4, 1.6)
          ctx.fillRect(star.x - .8, yy - size * 2.6, 1.6, size * 5.2)
        }
      }
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = overcast ? .5 : 1
    const pulse = Math.sin(time * .95)
    if (night) {
      // A small opaque patch over the hall's painted midday sun keeps the crescent hollow.
      if (scene === 'hall') {
        ctx.globalAlpha = 1
        halo(ctx, r * 2.8, '#233366')
      }
      ctx.globalAlpha = .57 + pulse * .07
      halo(ctx, r * 3.4, '#cadbff')
      ctx.globalAlpha = overcast ? .78 : 1
      ctx.fillStyle = '#fff1b2'
      ctx.beginPath()
      ctx.arc(0, 0, r, .12 * Math.PI, 1.53 * Math.PI)
      ctx.bezierCurveTo(-r * .57, -r * .25, r * .18, r * .73, r * Math.cos(.12 * Math.PI), r * Math.sin(.12 * Math.PI))
      ctx.fill()
    } else {
      const morning = period === 'morning'
      halo(ctx, r * (morning ? 4.6 + .3 * pulse : 3.9), evening ? '#ffaf59' : '#fffbc1')
      ctx.fillStyle = evening ? '#fff2b5' : '#fffbe3'
      ctx.beginPath()
      ctx.arc(0, 0, r * (morning ? .85 : .97), 0, 2 * Math.PI)
      ctx.fill()
      if (morning) {
        ctx.rotate(time * .022)
        ctx.fillStyle = '#fff6bd'
        for (let i = 0; i < 9; i++) {
          ctx.rotate(.698)
          ctx.globalAlpha = (.14 + .09 * Math.sin(time + i * .8)) * (overcast ? .5 : 1)
          ctx.beginPath()
          ctx.moveTo(-3, r)
          ctx.lineTo(-14, r * 4.8)
          ctx.lineTo(17, r * 4.8)
          ctx.lineTo(4, r)
          ctx.fill()
        }
      }
    }
    ctx.restore()
    for (let i = 0; i < (overcast ? 10 : 6); i++) {
      ctx.save()
      const drift = (i * 377 + time * (7 + i % 4 * 3) * (weather === 'rain' ? 2 : 1)) % 1440
      ctx.translate(117 + drift, top + 19 + (i * 53) % 151 + 5 * Math.sin(time * .33 + i))
      ctx.scale(.63 + i % 3 * .48, (evening ? .46 : .81) + i % 3 * .16)
      ctx.fillStyle = night ? '#939bcb' : weather === 'rain' ? '#8192b3' : evening ? '#ffdfa7' : '#fffaf0'
      ctx.globalAlpha = density * (night ? .56 : 1)
      ctx.fill(wisps[i % 2])
      ctx.translate(22, 17)
      ctx.scale(.72, .16)
      ctx.fill(wisps[1])
      ctx.restore()
    }
    ctx.restore()
  }
}
