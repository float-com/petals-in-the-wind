import type { Bilingual, Poem } from './poetryText'

export interface CardPage {
  title: Bilingual
  lines: Bilingual[]
  image: string
}

export function collectedLines(poems: Poem[]) {
  return poems.flatMap(poem => poem.lines.zh.map((zh, index) => ({
    id: poem.id + '-' + index,
    title: poem.title,
    line: { zh, en: poem.lines.en[index] },
  }))).filter(item => item.line.zh && item.line.en)
}

export const frames = {
  plum: { ink: '#963c51', paint: '#df7376', wash: '#fae1d6', zh: '绯梅', en: 'Plum' },
  wave: { ink: '#386361', paint: '#76aba1', wash: '#deede2', zh: '碧波', en: 'Waves' },
  ginkgo: { ink: '#85482a', paint: '#e9a837', wash: '#fbe8bf', zh: '银杏', en: 'Ginkgo' },
}
export type Frame = keyof typeof frames
type Pen = CanvasRenderingContext2D

export function wrapLines(text: string, width: number, measure: (value: string) => number) {
  const lines: string[] = []
  let line = ''
  const add = (part: string) => {
    if (line && measure(line + part) > width) {
      lines.push(line.trimEnd())
      line = ''
    }
    line += line ? part : part.trimStart()
  }
  // Keep Latin words together and attach closing punctuation to the preceding character.
  for (const word of text.match(/[“‘「]?([a-z0-9’'-]+|.)[。，、？！：」”’.,?!]*/giu) ?? []) {
    if (measure(word) <= width) add(word)
    else for (const char of word) add(char)
  }
  if (line) lines.push(line.trimEnd())
  return lines
}

const fontFamily = ' Georgia, "Songti SC", SimSun, "Noto Serif CJK SC", serif'

function paragraph(ctx: Pen, pair: Bilingual, y: number, width: number, height: number, size: number, color: string) {
  let rows: { font: string; line: string; step: number; en: boolean }[]
  let used: number
  do {
    rows = (['zh', 'en'] as const).flatMap(lang => {
      const px = lang === 'zh' ? size : Math.round(size * .82)
      ctx.font = (lang === 'zh' ? '600 ' : '') + px + 'px' + fontFamily
      const font = ctx.font
      const lines = wrapLines(pair[lang], width, fragment => ctx.measureText(fragment).width)
      return lines.map(line => ({ line, font, step: px * 1.34, en: lang === 'en' }))
    })
    used = rows.reduce((sum, row) => sum + row.step, 0) + 12
    size--
  } while (used > height && size > 12)
  let top = y + (height - used) / 2
  rows.forEach((row, index) => {
    if (row.en && !rows[index - 1]?.en) top += 12
    ctx.fillStyle = row.en ? '#684a41' : color
    ctx.font = row.font
    ctx.fillText(row.line, 540, top + row.step / 2, width)
    top += row.step
  })
}

function oval(ctx: Pen, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

export function motif(ctx: Pen, frame: Frame, x: number, y: number, scale: number, turn: number) {
  const { ink, paint, wash } = frames[frame]
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(scale, scale)
  ctx.lineWidth = 1.7
  ctx.strokeStyle = ink
  if (frame === 'plum') {
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * .4)
      oval(ctx, 0, -17, 14, 17, paint)
      ctx.stroke()
      oval(ctx, 0, -12, 1.9, 7, wash)
    }
    oval(ctx, 0, 0, 7, 7, '#ffd57a')
    ctx.stroke()
  } else if (frame === 'wave') {
    for (let row = 0; row < 2; row++) {
      ctx.translate(-12 * row, row * 14)
      for (const r of [26, 20, 14, 8]) {
        ctx.beginPath()
        ctx.arc(0, 6, r, Math.PI, Math.PI * 2)
        ctx.fillStyle = r % 4 ? paint : wash
        ctx.fill()
        ctx.stroke()
      }
    }
  } else {
    ctx.beginPath()
    ctx.moveTo(0, 18)
    ctx.quadraticCurveTo(-11, -4, -33, -10)
    ctx.bezierCurveTo(-31, -25, -14, -29, -4, -29)
    ctx.lineTo(0, -17)
    ctx.lineTo(5, -31)
    ctx.bezierCurveTo(17, -32, 33, -21, 33, -11)
    ctx.quadraticCurveTo(10, 0, 0, 18)
    ctx.fillStyle = paint
    ctx.fill()
    for (const end of [-19, -8, 9, 21]) {
      ctx.moveTo(0, 16)
      ctx.quadraticCurveTo(end * .4, -5, end, -21)
    }
    ctx.moveTo(0, 18)
    ctx.quadraticCurveTo(-5, 30, 1, 35)
    ctx.stroke()
  }
  ctx.restore()
}

export function framePaper(ctx: Pen, frame: Frame) {
  const { ink, wash } = frames[frame]
  const paper = ctx.createLinearGradient(0, 0, 700, 1400)
  paper.addColorStop(0, wash)
  paper.addColorStop(.35, '#fffaf0')
  paper.addColorStop(.78, '#fff5df')
  paper.addColorStop(1, wash)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, 1440)
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.strokeRect(23, 23, 1034, 1394)
  ctx.lineWidth = 1.8
  ctx.strokeRect(35, 35, 1010, 1370)
  for (const x of [65, 1015]) {
    for (let y = 180; y < 1300; y += 100) {
      motif(ctx, frame, x, y, .52, x < 540 ? .18 : -.18)
      oval(ctx, x, y + 50, 3, 4, '#ca904f')
    }
    const dir = x < 540 ? 1 : -1
    for (const y of [83, 1357]) {
      motif(ctx, frame, x + dir * 23, y, 1.45, dir * -.42)
      motif(ctx, frame, x + dir * 107, y, .82, dir * .3)
      motif(ctx, frame, x + dir * 165, y, .45, -.17)
    }
  }
}

// The preview and PNG share one opaque, full-resolution canvas. Photos are
// fitted into the paper window without cutting off edges on portrait screens.
export function drawCard(ctx: Pen, frame: Frame, title: Bilingual, excerpt: Bilingual,
  verse: Bilingual | undefined, image: HTMLImageElement | null, date?: string) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const { ink, wash } = frames[frame]
  framePaper(ctx, frame)
  paragraph(ctx, title, 49, 550, 140, 54, ink)
  pictureWindow(ctx, frame, image, date)
  paragraph(ctx, excerpt, 861, 852, verse ? 288 : 438, 44, '#5b342e')
  if (verse) {
    ctx.fillStyle = wash
    ctx.fillRect(110, 1173, 860, 141)
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.4
    ctx.strokeRect(118, 1181, 844, 125)
    motif(ctx, frame, 122, 1245, .77, .18)
    motif(ctx, frame, 958, 1245, .77, -.18)
    paragraph(ctx, verse, 1187, 760, 112, 42, ink)
  }
  ctx.fillStyle = ink
  ctx.font = 'italic 30px' + fontFamily
  ctx.fillText('风中落梅  ·  Petals in the Wind', 540, 1360)
  ctx.restore()
}

export function pictureWindow(ctx: Pen, frame: Frame, image: HTMLImageElement | null, date?: string) {
  const { ink, wash } = frames[frame]
  ctx.fillStyle = '#7e423327'
  ctx.fillRect(107, 223, 872, 606)
  ctx.fillStyle = '#fffcf7'
  ctx.fillRect(104, 214, 872, 606)
  ctx.fillStyle = wash
  ctx.fillRect(118, 228, 844, 578)
  if (image) {
    const fit = Math.min(844 / image.naturalWidth, 578 / image.naturalHeight)
    const w = image.naturalWidth * fit
    const h = image.naturalHeight * fit
    ctx.drawImage(image, 540 - w / 2, 517 - h / 2, w, h)
  } else {
    // No network or cached illustration is needed for a pressed-flower card.
    ctx.strokeStyle = '#774338'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(125, 734)
    ctx.bezierCurveTo(340, 726, 548, 389, 868, 333)
    ctx.moveTo(394, 603)
    ctx.quadraticCurveTo(430, 523, 363, 361)
    ctx.moveTo(508, 522)
    ctx.quadraticCurveTo(643, 538, 772, 496)
    ctx.stroke()
    motif(ctx, 'plum', 359, 373, 1.8, -.2)
    motif(ctx, 'plum', 434, 471, 2.4, .33)
    motif(ctx, 'plum', 663, 424, 3.1, -.24)
    motif(ctx, 'plum', 775, 498, 1.6, .46)
    motif(ctx, 'plum', 857, 333, 1.3, .1)
  }
  for (const x of [146, 934]) {
    ctx.save()
    ctx.translate(x, 238)
    ctx.rotate(x < 540 ? -.55 : .55)
    ctx.fillStyle = '#f2c675af'
    ctx.fillRect(-72, -21, 144, 42)
    ctx.restore()
  }
  if (date) {
    ctx.fillStyle = '#fff8e7'
    ctx.fillRect(696, 787, 244, 54)
    ctx.fillStyle = ink
    ctx.font = '30px' + fontFamily
    ctx.fillText(date, 818, 815, 215)
  }
}
