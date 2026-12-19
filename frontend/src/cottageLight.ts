import type { Atmosphere, BackgroundId } from './api'

type Brush = CanvasRenderingContext2D
type Sky = Pick<Atmosphere, 'period' | 'weather'>
const tau = Math.PI * 2

// Deterministic phases prevent particles jumping when a calendar update repaints the glass.
function seed(i: number) {
  const n = Math.sin(i * 124.75 + 3.7) * 13349.493
  return n - Math.floor(n)
}
function soft(ctx: Brush, x: number, y: number, width: number, height: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(width, height)
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  grad.addColorStop(0, color)
  grad.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = grad
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function bamboo(ctx: Brush, time: number, opacity = .62) {
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.lineCap = 'round'
  for (const [x, angle, size] of [[1278, -.29, 1.1], [1220, -.2, .92], [1245, .16, .74]]) {
    ctx.save()
    ctx.translate(x, 486)
    ctx.rotate(angle + .022 * Math.cos(time + x))
    ctx.scale(size, size)
    ctx.strokeStyle = '#263f42'
    ctx.fillStyle = '#243a40'
    ctx.lineWidth = 6.5
    for (let n = 0; n < 5; n++) {
      const y = -74 * n
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(0, y - 68)
      ctx.stroke()
      ctx.fillRect(-5.7, y - 72, 11, 3.4)
      if (!n) continue
      ctx.save()
      ctx.translate(1, y)
      ctx.scale(n % 3 === 0 ? 1 : -1, 1)
      ctx.rotate(.05 * Math.sin(time * 1.5 + n + x))
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(40, -54, 129, -51)
      ctx.lineWidth = 2.8
      ctx.stroke()
      for (let leaf = 0; leaf < 8; leaf++) {
        ctx.save()
        ctx.translate(20 + leaf * 13, -52 + (8 - leaf) ** 2 * .46)
        ctx.rotate((leaf % 2 ? -.93 : .45) + .09 * Math.sin(time * 1.7 + leaf))
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(27, -13, 67, 4 + leaf * 2)
        ctx.quadraticCurveTo(25, 4, 0, 0)
        ctx.fillStyle = leaf % 3 ? '#244343' : '#47614a'
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
      ctx.lineWidth = 6.5
    }
    ctx.restore()
  }
  ctx.restore()
}

function nightRail(ctx: Brush, sky: Sky, time: number) {
  ctx.save()
  ctx.translate(0, 394)
  ctx.transform(1, .014, 0, 1, 0, -10)
  ctx.fillStyle = '#362f59'
  ctx.fillRect(350, 4, 1010, 4)
  ctx.fillStyle = '#ffb787'
  ctx.fillRect(350, 4, 1010, 1.4)
  ctx.save()
  ctx.translate(200 + (time * 56 + 625) % 1740, 0)
  const trail = ctx.createLinearGradient(-592, 0, -291, 0)
  trail.addColorStop(0, '#fb51d500')
  trail.addColorStop(1, '#ff86d5ce')
  ctx.fillStyle = trail
  ctx.fillRect(-592, -11, 320, 7)
  ctx.shadowColor = '#35d7f8'
  ctx.shadowBlur = 5
  for (let car = 0; car < 4; car++) {
    ctx.save()
    ctx.translate(-87 * car, 0)
    ctx.fillStyle = '#554c83'
    ctx.beginPath()
    ctx.moveTo(-84, 3)
    ctx.lineTo(-84, -18)
    ctx.lineTo(-18, -18)
    ctx.quadraticCurveTo(-3, -18, 0, 2)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#7afaff'
    ctx.fillRect(-81, -18, 64, 2.2)
    ctx.fillStyle = '#ffaacd'
    ctx.fillRect(-84, -2, 82, 3.5)
    ctx.shadowBlur = 0
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 3 ? '#fae6aa' : '#87ebff'
      ctx.fillRect(-79 + i * 12, -14, 8, 8)
    }
    ctx.restore()
  }
  soft(ctx, 0, -3, 54, 15, '#7bfff7e4')
  ctx.restore()
  ctx.restore()

  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 1; i <= (sky.weather === 'rain' ? 87 : 23); i++) {
    const speed = 9 + 11 * seed(i)
    const depth = (time * speed + seed(i + 591) * 350) % 361
    const x = 361 + seed(i + 44) * 953
    const y = 163 + depth
    ctx.globalAlpha = (sky.weather === 'rain' ? .73 : .35) * Math.min(1, depth / 27)
    ctx.beginPath()
    ctx.moveTo(x - 3, y - 47 * seed(i + 76))
    ctx.bezierCurveTo(x + 3, y - 23, x - 4, y - 9, x, y)
    ctx.strokeStyle = '#c9ecff88'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.fillStyle = '#dcfffa'
    ctx.beginPath()
    ctx.ellipse(x, y, 1 + seed(i) * 1.2, 2 + seed(i) * 2, -.16, 0, tau)
    ctx.fill()
  }
  ctx.restore()
}

/** Called while the weather canvas is clipped against the precise window mullions. */
export function paintDistance(ctx: Brush, scene: BackgroundId, sky: Sky, seconds: number) {
  if (scene === 'greenhouse') return
  ctx.save()
  ctx.scale(1536 / 1672, 1024 / 941)
  if (scene === 'hall') bamboo(ctx, seconds)
  else if (scene === 'cyber') nightRail(ctx, sky, seconds)
  else if (scene === 'harbor') harborLights(ctx, seconds, sky)
  else if (scene === 'bamboo') {
    bamboo(ctx, seconds, .56)
    ctx.translate(1672, 0)
    ctx.scale(-1, 1)
    bamboo(ctx, seconds + 3.4, .39)
  }
  ctx.restore()
}

function reflections(ctx: Brush, t: number) {
  soft(ctx, 1206, 543, 182, 64, '#df48b96e')
  for (const [x, color] of [[132, '#57f7fa'], [549, '#ff70cd'], [655, '#7eedff'], [839, '#ff6fae'],
    [1014, '#82f6ff'], [1125, '#d45fff'], [1548, '#6ffbe8']] as const) {
    ctx.save()
    ctx.globalAlpha = .8 + .17 * Math.cos(t * .92 + x)
    soft(ctx, x, 688, 79, 126, color + '66')
    for (let i = 0; i < 26; i++) {
      const depth = seed(i + x)
      const pulse = .8 + .17 * Math.sin(t * 1.5 + i)
      ctx.fillStyle = color + (depth > .67 ? '22' : '44')
      const w = 7 + 84 * seed(i * 3 + x) * pulse
      ctx.fillRect(x - w / 2 + (seed(i) - .5) * 42, 607 + depth * 281, w, 1 + i % 3)
    }
    ctx.restore()
  }
  for (const sign of [-1, 1]) {
    ctx.save()
    ctx.translate(836, 586)
    ctx.scale(sign, 1)
    ctx.strokeStyle = '#5be3f6aa'
    ctx.shadowColor = '#64d9ff'
    ctx.shadowBlur = 7
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(148, -18)
    ctx.lineTo(183, -18)
    ctx.lineTo(201, -29)
    ctx.lineTo(452, -29)
    ctx.stroke()
    ctx.restore()
  }
}

function incense(ctx: Brush, t: number) {
  ctx.save()
  ctx.translate(1150, 395)
  ctx.lineCap = 'round'
  for (let s = 0; s < 3; s++) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let i = 1; i <= 39; i++) {
      const x = (Math.sin(t * 1.5 - i * .21 + s * .42) * .91 - 1.58) * i
      ctx.lineTo(x, -i * 4.4)
    }
    const smoke = ctx.createLinearGradient(0, 0, 0, -177)
    smoke.addColorStop(0, '#fffce6ef')
    smoke.addColorStop(.45, '#e8effe8d')
    smoke.addColorStop(1, '#dcf8fc00')
    ctx.strokeStyle = smoke
    ctx.globalAlpha = .74 / (1 + s)
    ctx.lineWidth = 4.5 + s * 5.1
    ctx.stroke()
  }
  ctx.restore()
  for (let i = 1; i <= 29; i++) {
    const phase = (seed(i) * 16 + t * .93) % 16
    const arrival = 630 + 260 * seed(i + 21)
    const f = Math.min(phase / 9, 1)
    const x = 95 + seed(i + 6) * 1350 + 61 * Math.sin(f * 9 + i) * f + 55 * f
    const y = i > 20 ? arrival : 174 + (arrival - 174) * f
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = i > 20 ? .9 : Math.min(1, phase, 16 - phase) * .86
    ctx.rotate(i + (i > 20 ? 0 : f * 9))
    ctx.scale(.58 + seed(i + 4) * .6, y === arrival ? .46 : .63 + .3 * Math.sin(t * 3 + i))
    ctx.fillStyle = i % 2 ? '#ffb6a2' : '#ffdee1'
    ctx.strokeStyle = '#d36468'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(0, 8)
    ctx.bezierCurveTo(-13, -4, -4, -15, -1, -9)
    ctx.bezierCurveTo(10, -17, 11, -2, 0, 8)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}

function sunbeams(ctx: Brush, sky: Sky, t: number) {
  const angle = { morning: .54, afternoon: -.25, evening: -.68, late: -.37 }[sky.period]
  const night = sky.period === 'late'
  const intensity = night ? .25 : ['snow', 'rain', 'cloud'].includes(sky.weather) ? .46 : 1
  const hue = night ? '#c2e3ff' : sky.period === 'evening' ? '#ffcc84' : '#fffcd3'
  ctx.save()
  ctx.globalAlpha = intensity
  ctx.translate(811 - angle * 511, -20)
  ctx.transform(1, 0, angle + .018 * Math.sin(t * .19), 1, 0, 0)
  for (const [x, w] of [[-264, 27], [-225, 116], [-88, 7], [-58, 23], [84, 170], [262, 13]]) {
    const g = ctx.createLinearGradient(x, 0, x, 876)
    g.addColorStop(0, hue + '0f')
    g.addColorStop(.36, hue + '78')
    g.addColorStop(.83, hue + '33')
    g.addColorStop(1, hue + '00')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + w, 0)
    ctx.lineTo(x + w + 62, 876)
    ctx.lineTo(x - 81, 876)
    ctx.fill()
  }
  ctx.restore()
  soft(ctx, 811 + angle * 200, 715, 531, 77, hue + (night ? '25' : '60'))
  for (let i = 0; i < 92; i++) {
    const x = 207 + seed(i * 11) * 1287 + 24 * Math.cos(t * .6 + i)
    const y = 820 - (seed(i + 2) * 788 + t * (4 + i % 8)) % 797
    ctx.save()
    ctx.globalAlpha = .48 + .42 * Math.sin(i * 6.2 + t)
    ctx.fillStyle = hue
    ctx.beginPath()
    ctx.arc(x, y, 1.3 + i % 4 * .62, 0, tau)
    ctx.fill()
    ctx.restore()
  }
  for (const [x, y, speed, r] of [[391, 356, .61, 95], [1307, 287, .67, 123], [1228, 529, .81, 67]]) {
    const phase = speed * t + x
    ctx.save()
    ctx.translate(x + r * Math.cos(phase), y + .48 * r * Math.sin(phase * 2) + 9 * Math.cos(t * 3))
    ctx.rotate(.51 * Math.cos(phase * 2))
    ctx.strokeStyle = '#774238'
    ctx.lineWidth = 2.3
    ctx.beginPath()
    ctx.moveTo(0, -6)
    ctx.lineTo(0, 9)
    ctx.stroke()
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.scale(d * (.23 + .76 * Math.abs(Math.cos(t * 9 + x))), 1)
      ctx.fillStyle = x > 1250 ? '#ffbd55' : '#ff9075'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(11, -23, 34, -13, 14, 0)
      ctx.bezierCurveTo(22, 17, 2, 14, 0, 0)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fff6cc'
      ctx.beginPath()
      ctx.arc(14, -8, 3.1, 0, tau)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
}

/** This canvas is also composited into original WebP photos by CameraButton. */
export function paintCottage(ctx: Brush, scene: BackgroundId, sky: Sky, seconds: number) {
  ctx.save()
  ctx.setTransform(ctx.canvas.width / 1672, 0, 0, ctx.canvas.height / 941, 0, 0)
  ctx.clearRect(0, 0, 1672, 941)
  if (scene === 'hall') incense(ctx, seconds)
  if (scene === 'cyber') reflections(ctx, seconds)
  if (scene === 'bamboo') reedShadows(ctx, seconds)
  if (scene === 'snow_lodge') pineFire(ctx, seconds)
  if (scene === 'harbor') soft(ctx, 825, 647, 529, 54, '#ffb13d42')
  if (scene === 'greenhouse') sunbeams(ctx, sky, seconds)
  ctx.restore()
}

function harborLights(ctx: Brush, time: number, sky: Sky) {
  const bright = sky.period === 'late' || sky.period === 'evening'
  ctx.save()
  // Painted upper windows sit behind the changing sky. Relight them after dusk.
  if (bright) {
    for (const x of [560, 1174]) {
      for (let j = 0; j < 4; j++) {
        const y = 363 - j * 35
        soft(ctx, x, y, 55 - j * 6, 19, '#ff9e331e')
        ctx.fillStyle = '#ffcf7e88'
        for (let i = -2; i <= 2; i++) {
          ctx.fillRect(x + i * 18 * (1-j*.12) - 3, y - 6, 6, 13 - j)
        }
      }
    }
  }
  for (let i = 0; i < 65; ++i) {
    const size = 1.6 + seed(i + 334) ** 3 * 6
    const x = 257 + seed(4*i) * 1150 + 18 * Math.cos(time * .57 + i)
    const y = 360 - (seed(i + 120) * 267 + time * (.98 + size * .46)) % 266
    ctx.globalAlpha = Math.min(1, (360 - y)/23) * (bright ? 1 : .72)
    if (size > 4) soft(ctx, x, y, size * 3.6, size * 4, '#ff992085')
    ctx.fillStyle = '#d95121'
    ctx.beginPath()
    ctx.moveTo(x - size, y - size)
    ctx.lineTo(x + size, y - size)
    ctx.lineTo(x + size * .71, y + size)
    ctx.lineTo(x - size * .71, y + size)
    ctx.fill()
    ctx.fillStyle = '#ffdc6c'
    ctx.fillRect(x-size*.57, y-size*.7, size*1.14, size*1.5)
    ctx.fillStyle = '#fffed1'
    ctx.fillRect(x-size*.3, y, size*.6, size)
  }
  for (let i = 0; i < 107; ++i) {
    const x = 316 + seed(i+67)*1015
    const y = 379 + seed(i+99)*124
    const wave = Math.sin(time*2.2 + i)
    ctx.globalAlpha = .48 + wave*.36
    ctx.fillStyle = bright ? '#ffbc5b' : '#fff3b4'
    ctx.fillRect(x+wave*4, y, 9+wave*7, 1+seed(i)*1.9)
  }
  ctx.restore()
}

function pineFire(ctx: Brush, time: number) {
  const flicker = Math.sin(3.4*time) + Math.sin(8*time)*.42
  soft(ctx, 1411, 491, 253 + 12 * flicker, 181 + 18 * flicker, '#ff863574')
  soft(ctx, 1390, 655, 310, 49 + 5*flicker, '#ffad6073')
  ctx.save()
  for (let i = 0; i < 6; i++) {
    const x = 1330 + i*31
    const bend = 12 * Math.sin(2.6 * time + i)
    const top = 489 - 23 * Math.sin(5*time + i*1.9) - (i === 3 ? 51 : 0)
    ctx.fillStyle = i%2 ? '#ffbd46' : '#fff69d'
    ctx.globalAlpha = .72
    ctx.beginPath()
    ctx.moveTo(x-13,541)
    ctx.bezierCurveTo(x-18,512,x+4,517,x+bend,top)
    ctx.quadraticCurveTo(x+19,510,x+12,537)
    ctx.fill()
  }
  for (let i=0; i<27; i++) {
    const phase = (seed(i*3) + time*(.26 + seed(i+43)*.29)) % 1
    const x = 1341 + seed(i+11)*147 + Math.sin(i+time*5)*14*phase
    const y = 547 - phase*(79 + seed(i+28)*74)
    ctx.globalAlpha = 1-phase
    ctx.fillStyle = '#fff7ac'
    ctx.beginPath()
    ctx.ellipse(x,y,1+seed(i+7)*1.8,3.7,.47*Math.sin(time+i),0,tau)
    ctx.fill()
  }
  ctx.restore()
}

function reedShadows(ctx: Brush, time: number) {
  ctx.save()
  ctx.translate(1520, 680)
  ctx.transform(1.65, -.24, .75, .27, 0, 0)
  ctx.translate(-1194,-373)
  ctx.globalCompositeOperation = 'source-over'
  bamboo(ctx,time,.2)
  ctx.restore()
  soft(ctx, 136,263,125,131,'#ffdf714d')
  soft(ctx, 1536,263,125,131,'#ffdf714d')
}
