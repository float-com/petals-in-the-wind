import { framePaper, motif, pictureWindow } from './keepsakeCard.ts'
import { favoriteText, picks, totals, weekSummary, type Digest } from './weekly.ts'

export function drawWeek(ctx: CanvasRenderingContext2D, report: Digest, image: HTMLImageElement | null, date?: string) {
  const summary = weekSummary(report)
  const rose = '#923950'
  const brown = '#583329'
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const text = (s: string, x: number, y: number, size: number, width: number, ink = brown) => {
    const font = (px: number) => '600 ' + px + 'px Georgia, "Songti SC", SimSun, serif'
    ctx.font = font(size)
    const measured = ctx.measureText(s).width
    if (measured > width) ctx.font = font(Math.max(18, Math.floor(size * width / measured)))
    ctx.fillStyle = ink
    ctx.fillText(s, x, y, width)
  }
  framePaper(ctx, 'plum')
  text('梅下七日  ·  Our Week', 540, 101, 52, 680, rose)
  text(summary.label, 540, 163, 32, 720)
  pictureWindow(ctx, 'plum', image, date)
  text(summary.zh + '  ·  ' + summary.en, 540, 874, 40, 830, rose)
  report.days.forEach((day, i) => {
    const x = 171 + i * 123
    if (day.together) motif(ctx, 'plum', x, 937, .94, .09 * (i - 3))
    else {
      ctx.lineWidth = 3
      ctx.strokeStyle = '#b48b71'
      ctx.beginPath()
      ctx.arc(x, 937, 16, 0, 2 * Math.PI)
      ctx.stroke()
    }
    text(day.date.slice(-2), x, 986, 26, 83)
  })
  ctx.fillStyle = '#f9e0ce'
  ctx.fillRect(108, 1020, 864, 160)
  totals.forEach(({ key, zh, en }, i) => {
    const x = 216 + 216 * i
    text(String(report[key]), x, 1060, 48, 195, rose)
    text(zh, x, 1110, 27, 195)
    text(en, x, 1147, 24, 192)
  })
  picks.forEach(({ key, zh, en }, i) => {
    const x = 322 + i * 436
    text(zh + ' · ' + en, x, 1225, 25, 408, rose)
    text(favoriteText(report[key], 'zh'), x, 1267, 30, 410)
    text(favoriteText(report[key], 'en'), x, 1305, 25, 410)
  })
  text('风中落梅  ·  Petals in the Wind', 540, 1360, 29, 620, rose)
  ctx.restore()
}
