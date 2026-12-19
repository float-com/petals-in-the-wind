import { useLayoutEffect, useRef } from 'react'
import type { Atmosphere, BackgroundId } from './api'
import { CottageOrnaments } from './CottageOrnaments'
import { paintCottage, paintDistance } from './cottageLight'
import { cottageImage, isPanorama, panoramas } from './panoramas'
import { windowPainter } from './windowSky'
import './cottage-atmosphere.css'

type Paint = CanvasRenderingContext2D
type Sky = Pick<Atmosphere, 'weather' | 'period' | 'season'>

// The original preview uses 1536 × 1024 art. Cottage window paths below are
// in the source painting coordinates; both layers stretch to the stage.
const width = 1536
const height = 1024
const rooms = {
  hall: {
    glass: 'M552 261 Q556 212 649 149 H919 Q1005 204 1015 264 V341 Q1014 387 926 449 H643 Q559 395 552 341 Z',
    lamps: [[422, 201, 84], [317, 94, 126], [1148, 135, 82], [1330, 467, 65], [35, 456, 65]],
    floor: [370, 675],
  },
  cyber: {
    glass: 'M406 204 L599 0 H981 L1062 81 L1183 251 V377 L1108 533 H406 Z',
    lamps: [[1313, 134, 116], [77, 371, 140], [143, 106, 46]],
    floor: [1285, 733],
  },
  greenhouse: {
    glass: 'M382 419 L398 275 L443 247 H485 L477 202 Q560 41 769 31 Q976 22 1071 203 L1048 233 L1187 251 L1207 390 L1118 527 H460 Z',
    lamps: [[217, 238, 121]],
    floor: [320, 700],
  },
}

const cottageGlass = {
  bamboo: panoramas.bamboo.glass, harbor: panoramas.harbor.glass, snow_lodge: panoramas.snow_lodge.glass,
  hall: 'M404 218 H448 V174 H1222 V218 H1267 V423 H1222 V461 H450 V423 H404 Z',
  cyber: 'M456 171H1213Q1235 293 1301 354V476H369V354Q419 289 456 171Z',
  greenhouse: 'M355 226H1317V505H355Z',
}
const cottageArt = {
  bamboo: { w: 1672, h: 941, ...panoramas.bamboo },
  harbor: { w: 1672, h: 941, ...panoramas.harbor },
  snow_lodge: { w: 1672, h: 941, ...panoramas.snow_lodge },
  hall: { w: 1672, h: 941, split: 600, lamps: [[191, 178, 111], [1346, 178, 111]] },
  cyber: { w: 1672, h: 941, split: 586, lamps: [[112, 144, 72], [1424, 144, 72], [211, 370, 63], [1321, 370, 63]] },
  greenhouse: { w: 1672, h: 941, split: 611, lamps: [[192, 278, 85], [1344, 278, 85]] },
}

export function CottageBackdrop({ scene }: { scene: BackgroundId }) {
  const src = cottageImage(scene)
  const room = cottageArt[scene]
  // Reuse one decoded texture. Independent masks let window reflections and
  // floor lighting follow their surfaces without affecting the woodwork.
  const floor = 100 * room.split / room.h
  return <>
    <img className="scene-art" src={src} alt="" draggable={false}
      style={{ clipPath: 'inset(0 0 ' + (100 - floor - .2) + '%)' }}/>
    <img className="scene-art cottage-floor" src={src} alt="" draggable={false}
      style={{ clipPath: 'inset(' + floor + '% 0 0)' }}/>
  </>
}

function clipGlass(ctx: Paint, scene: BackgroundId, inCottage = false) {
  if (inCottage || isPanorama(scene)) {
    const { w, h } = cottageArt[scene]
    const area = new Path2D()
    area.addPath(new Path2D(cottageGlass[scene]), new DOMMatrix().scale(width / w, height / h))
    ctx.clip(area)
    if (scene !== 'hall') {
      const lattice = new Path2D()
      const plan = isPanorama(scene) ? panoramas[scene] : null
      const cols = plan ? plan.columns : scene === 'cyber' ? [521, 675, 835, 998, 1148] :
        [422, 495, 577, 666, 751, 835, 919, 1002, 1088, 1173, 1250]
      const rows = plan ? plan.rows : scene === 'cyber' ? [261, 355] : [303, 388]
      const edge = plan ? plan.edge : scene === 'cyber' ? 7 : 4
      const rail = plan ? plan.rail : scene === 'cyber' ? 5 : 4
      let lastX = 0
      for (const x of [...cols, w]) {
        let lastY = 0
        for (const y of [...rows, h]) {
          lattice.rect(lastX * width / w, lastY * height / h, (x - lastX - edge) * width / w, (y - lastY - rail) * height / h)
          lastY = y + rail
        }
        lastX = x + edge
      }
      ctx.clip(lattice)
    }
    return
  }
  ctx.clip(new Path2D(rooms[scene].glass))
  if (scene === 'hall') return
  // Leave the painted mullions dry, including the wide center post in the loft.
  const vertical = scene === 'cyber'
    ? [404, 481, 494, 575, 586, 652, 665, 784, 826, 938, 951, 1021, 1034, 1103, 1115, 1183]
    : [381, 450, 457, 530, 571, 639, 649, 703, 709, 768, 782, 840, 847, 899, 911, 976, 1019, 1086, 1095, 1160, 1169, 1213]
  const horizontal = scene === 'cyber' ? [0, 40, 54, 172, 186, 319, 333, 451, 465, 536] : [249, 338, 346, 431, 440, 527]
  const panes = new Path2D()
  for (let i = 0; i < vertical.length; i += 2) {
    for (let j = 0; j < horizontal.length; j += 2) {
      panes.rect(vertical[i], horizontal[j], vertical[i + 1] - vertical[i], horizontal[j + 1] - horizontal[j])
    }
  }
  if (scene === 'greenhouse') {
    panes.moveTo(571, 231)
    panes.bezierCurveTo(593, 46, 956, 46, 976, 231)
    panes.closePath()
  }
  ctx.clip(panes)
}

function glow(ctx: Paint, x: number, y: number, rx: number, ry: number, color: string, strength: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  ctx.globalAlpha = strength
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(.46, color + '73')
  gradient.addColorStop(1, color + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

const light = {
  morning: ['#ffdca440', '#fff4bb1c', '#ab645621'],
  afternoon: ['#f3a77813', '#fffbe200', '#a961521a'],
  evening: ['#4a255369', '#fa633424', '#4f1a395a'],
  late: ['#0b123bc9', '#18133885', '#0c1235bf'],
}

function paintLight(ctx: Paint, scene: BackgroundId, { period, weather }: Sky, cottage = false) {
  ctx.clearRect(0, 0, width, height)
  const night = period === 'late'
  const sunset = period === 'evening'
  const wet = weather === 'rain'
  const clear = weather === 'sun' || weather === 'petals'
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  light[period].forEach((color, i) => gradient.addColorStop(i / 2, color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  if (!clear) {
    ctx.fillStyle = wet ? '#273a6d4a' : weather === 'snow' ? '#98b8d02e' : '#685f7d26'
    ctx.fillRect(0, 0, width, height)
  }
  const edges = ctx.createRadialGradient(768, 477, 280, 768, 477, 920)
  edges.addColorStop(0, '#100d2f00')
  edges.addColorStop(1, night ? '#110c30a1' : '#2c122462')
  ctx.fillStyle = edges
  ctx.fillRect(0, 0, width, height)
  if (night || sunset) {
    const room = isPanorama(scene) ? {
      lamps: panoramas[scene].lamps.map(([x,y,r]) => [x * width / 1672, y * height / 941, r]),
      floor: [scene === 'snow_lodge' ? 1280 : 775, 703],
    } : cottage ? { lamps: cottageArt[scene].lamps, floor: [340, 700] } : rooms[scene]
    // Cut through the dusk tint to let each painted lamp glow from within.
    for (const [i, [x, y, radius]] of room.lamps.entries()) {
      if (night && wet && scene === 'hall' && i > 0) {
        glow(ctx, x, y, radius * 1.7, radius * 2, '#171532', .72)
        continue
      }
      const strength = i === 0 ? 1 : .56
      ctx.globalCompositeOperation = 'destination-out'
      glow(ctx, x, y, radius * 1.65, radius * 1.9, '#ffffff', strength)
      ctx.globalCompositeOperation = 'source-over'
      glow(ctx, x, y, radius * 2, radius * 2, '#ff892a', .36 * strength)
      glow(ctx, x, y, radius * .58, radius * .84, '#fff7a9', .72 * strength)
    }
    const [x, y] = room.floor
    glow(ctx, x, y, 430, 146, '#ff9042', .26)
    glow(ctx, x, y + 18, 149, 26, '#ffd27e', .16)
    glow(ctx, 775, 784, 570, 174, '#ffa35d', .14)
  } else if (clear) {
    const sunrise = period === 'morning'
    glow(ctx, sunrise ? 480 : 1000, 232, 672, 455, '#fff5bc', sunrise ? .31 : .13)
    glow(ctx, sunrise ? 1042 : 503, 691, 490, 107, '#ffe7a1', sunrise ? .22 : .14)
  }
  if (cottage) {
    ctx.save()
    const floor = height * cottageArt[scene].split / cottageArt[scene].h
    ctx.beginPath()
    ctx.rect(0, floor, width, height - floor)
    ctx.clip()
    glow(ctx, 765, floor + 75, 690, 203, scene === 'cyber' ? '#927bf7' : '#ffbd72', night ? .09 : .18)
    ctx.restore()
  }
  // The broad cool reflection belongs to the window, not the room lights.
  if (night || wet) glow(ctx, 798, 621, 378, 55, '#749fee', wet ? .26 : .17)
  ctx.save()
  clipGlass(ctx, scene, cottage)
  const sky = ctx.createLinearGradient(0, 115, 0, 530)
  sky.addColorStop(0, night ? '#07174794' : wet ? '#25467282' : sunset ? '#b341614f' : '#60b8de25')
  sky.addColorStop(1, night || wet ? '#7fbfff33' : '#ffdfa143')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  if (wet || night) glow(ctx, 894, 366, 200, 178, '#b9e4ff', .16)
  ctx.restore()
}

// Seed the offsets once so streaks remain scattered even in a still photo.
const drops = Array.from({ length: 175 }, (_, i) => ({
  depth: (i * 17 % 31) / 31,
  y: Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 635,
  x: 362 + (i * 139.53) % 876,
}))

function paintWeather(ctx: Paint, { weather, season }: Sky, time: number) {
  const rain = weather === 'rain'
  const snow = weather === 'snow' || (season === 'winter' && !rain && weather !== 'petals')
  const fireflies = season === 'summer' && !snow && !rain && weather !== 'petals'
  const flurry = weather === 'petals'
  const count = rain ? drops.length : weather === 'snow' ? 100 : flurry ? 72 : snow ? 31 : 24
  for (let i = 0; i < count; i++) {
    const { depth, x } = drops[i]
    const speed = rain ? 518 + depth * 460 : 38 + depth * 70
    const y = (drops[i].y + speed * time) % 635 - 40
    ctx.globalAlpha = .38 + depth * .56
    if (rain) {
      const length = 10 + 26 * depth
      const left = x - y * .105
      ctx.strokeStyle = '#d5e9ffbc'
      ctx.lineWidth = 1 + depth * 1.8
      ctx.beginPath()
      ctx.moveTo(left, y)
      ctx.lineTo(left - length * .105, y + length)
      ctx.stroke()
    } else if (flurry) {
      const cluster = Math.floor(i / 3)
      const gust = Math.sin(time * .72 + cluster)
      const base = drops[cluster]
      const drift = (base.y + time * (42 + base.depth * 49)) % 635
      ctx.save()
      ctx.translate(base.x + (i % 3 - 1) * 32 + gust * 50, drift - 40 + (i % 3 - 1) * 13)
      ctx.rotate(i + time * (.8 + depth))
      ctx.scale(.58 + depth * .65, .6 + Math.abs(Math.cos(i + time)) * .8)
      ctx.fillStyle = i % 3 === 0 ? '#fff1e1' : '#ff9fb4'
      ctx.beginPath()
      ctx.moveTo(9, -1)
      ctx.bezierCurveTo(2, -10, -13, -8, -9, 0)
      ctx.bezierCurveTo(-9, 10, 1, 4, 9, -1)
      ctx.fill()
      ctx.restore()
    } else if (fireflies) {
      const py = 393 + Math.sin(i * 4.31 + time * .68) * 91
      const px = x + Math.sin(time * .66 + i) * 33
      const pulse = .57 + .42 * Math.sin(i + time * 1.4)
      glow(ctx, px, py, 17, 17, '#ffe678', pulse * .85)
      ctx.globalAlpha = pulse
      ctx.fillStyle = '#fffea2'
      ctx.beginPath()
      ctx.arc(px, py, 3.4, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const size = 2.4 + 3.1 * depth
      ctx.fillStyle = snow ? '#f9ffff' : season === 'autumn' ? '#ef9537' : '#ffa1b6'
      ctx.beginPath()
      ctx.ellipse(x + Math.sin(i + time * 1.3) * 37, y, snow ? size : size * 2.4, size, i + time, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function WeatherLayer({ a, scene = 'hall', cottage = false }: {
  a?: Atmosphere
  scene?: BackgroundId
  cottage?: boolean
}) {
  const lightLayer = useRef<HTMLCanvasElement>(null)
  const indoor = useRef<HTMLCanvasElement>(null)
  const glassLayer = useRef<HTMLCanvasElement>(null)
  const { period, weather, season } = a ?? {}
  useLayoutEffect(() => {
    const room = indoor.current?.getContext('2d')
    const lamps = lightLayer.current?.getContext('2d')
    const glass = glassLayer.current?.getContext('2d')
    if (!period || !weather || !season || !lamps || !glass) return
    const sky = { period, weather, season }
    paintLight(lamps, scene, sky, cottage)
    glass.save()
    glass.scale(glass.canvas.width / width, glass.canvas.height / height)
    glass.clearRect(0, 0, width, height)
    clipGlass(glass, scene, cottage)
    const paintSky = cottage ? windowPainter(glass, scene, sky) : undefined
    const start = performance.now()
    const paint = (now: number) => {
      glass.clearRect(0, 0, width, height)
      glass.save()
      const elapsed = (now - start) / 1000
      paintSky?.(elapsed)
      if (cottage && room) {
        paintDistance(glass, scene, sky, elapsed)
        paintCottage(room, scene, sky, elapsed)
      }
      paintWeather(glass, sky, elapsed)
      glass.restore()
    }
    paint(start)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const interval = 1000 / 24
    let last = start
    let frame = 0
    let visible = false
    const tick = (now: number) => {
      const elapsed = now - last
      if (elapsed >= interval) {
        last = now - elapsed % interval
        paint(now)
      }
      frame = window.requestAnimationFrame(tick)
    }
    const sync = () => {
      window.cancelAnimationFrame(frame)
      if (!document.hidden && visible && !reduced.matches) {
        frame = window.requestAnimationFrame(tick)
      }
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries.at(-1)?.isIntersecting ?? false
      sync()
    })
    observer.observe(glass.canvas)
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      window.cancelAnimationFrame(frame)
      glass.restore()
    }
  }, [scene, period, weather, season, cottage])

  if (!a) return null
  return <div className="weather-layer" data-cottage={cottage || undefined} data-weather={weather} data-period={period} aria-hidden="true">
    <canvas ref={lightLayer} width={width} height={height} />
    <canvas ref={glassLayer} width={cottage ? 1672 : 960} height={cottage ? 941 : 640} />
    {cottage && <>
      <canvas className="cottage-light" ref={indoor} width={1672} height={941}/>
      <CottageOrnaments scene={scene}/>
    </>}
  </div>
}
