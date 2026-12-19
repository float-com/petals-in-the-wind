export function textContrast() {
  // Measure visible text on solid surfaces and at both ends of gradients.
  // Photo backdrops, canvas and the original illustrations need visual review.
  const failures = new Map()
  const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const colors = new Map()
  function rgba(value) {
    if (!colors.has(value)) {
      read.clearRect(0, 0, 1, 1)
      read.fillStyle = value
      read.fillRect(0, 0, 1, 1)
      colors.set(value, [...read.getImageData(0, 0, 1, 1).data].map(n => n / 255))
    }
    return colors.get(value)
  }
  function over(front, back, opacity = 1) {
    return back.slice(0, 3).map((v, i) => v + ((front[3] ?? 1) * opacity) * (front[i] - v))
  }
  function luminance(color) {
    const [r, g, b] = color.map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    return .05 + .2126 * r + .7152 * g + .0722 * b
  }
  function hex(v) { return v.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('') }
  let count = 0
  for (const element of document.querySelectorAll('body *')) {
    if (element.closest('svg,canvas,script,style,[aria-hidden=true],.character-art,.scene-art,button:disabled')) continue
    if (![...element.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())) continue
    if (!element.getClientRects().length || element.getBoundingClientRect().height < 3) continue
    const style = getComputedStyle(element)
    if (style.visibility !== 'visible') continue
    const layers = []
    let opacity = 1
    for (let parent = element; parent; parent = parent.parentElement) {
      const css = getComputedStyle(parent)
      opacity *= Number(css.opacity)
      const bg = rgba(css.backgroundColor)
      if (css.backgroundImage.includes('gradient(')) {
        const stops = css.backgroundImage.match(/rgba?\([^)]+\)/g) ?? []
        if (stops.length) layers.push(stops.map(rgba))
      }
      if (bg[3] > 0) layers.push([bg])
      if (bg[3] === 1) break
    }
    if (opacity < .98) continue
    let samples = [[1,1,1]]
    for (const layer of layers.reverse()) samples = samples.flatMap(base => layer.map(s => over(s, base))).slice(0, 12)
    const size = parseFloat(style.fontSize)
    const minimum = size >= 24 || (size >= 18.67 && Number(style.fontWeight) >= 700) ? 3 : 4.5
    const fg = rgba(style.color)
    count++
    for (const bg of samples) {
      const a = luminance(over(fg, bg)), b = luminance(bg)
      const ratio = Math.max(a, b) / Math.min(a, b)
      if (ratio + .001 >= minimum) continue
      const name = [element.parentElement.className, element.localName, element.className].join('.').slice(0, 72)
      failures.set(name, [name,hex(fg.slice(0,3)),hex(bg), Number(ratio.toFixed(2)),minimum])
    }
  }
  return { count, failures: [...failures.values()] }
}
