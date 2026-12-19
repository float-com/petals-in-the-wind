import { useId } from 'react'

// Every instance, including a mirrored foreground or wardrobe preview, owns its paint servers.
const hues = {
  walnut: ['#71382d', '#cb7851', '#944831', '#69302c', '#a14931'],
  edge: ['#ffcc82', '#ca7340', '#823b2c', '#572d2e'],
  brass: ['#9a522e', '#ffce67', '#fff4bb', '#e5a44b', '#984526', '#f9bb5d'],
  vermilion: ['#782737', '#d7433a', '#fb7952', '#c12b34', '#741f34'],
  silk: ['#ffe2aa', '#fff5d9', '#fff4d7', '#eab681'],
  jade: ['#f4fff1', '#a2e0cf', '#579e91', '#367472', '#234d55'],
  clay: ['#f6a87c', '#b25b46', '#894035', '#602d35', '#401e2c'],
  dusk: ['#b49d86', '#645354', '#40313b', '#241e2b'],
  gleam: ['#fffce5', '#ffe08a', '#e6a249', '#aa5936'],
  berry: ['#ffded2', '#ff7560', '#cc2438', '#761936'],
}
export function useLacquer() {
  const id = 'ink' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const url = (key: string) => 'url(#' + id + key + ')'
  const defs = <defs>
    {Object.entries(hues).map(([name, colors]) => {
      const stops = colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color}/>)
      return ['jade', 'clay', 'gleam', 'berry', 'dusk'].includes(name)
        ? <radialGradient key={name} id={id + name} cx=".31" cy=".18" r=".87">{stops}</radialGradient>
        : <linearGradient key={name} id={id + name} x2={name === 'edge' ? 0 : 1} y2={name === 'edge' ? 1 : .12}>{stops}</linearGradient>
    })}
    <radialGradient id={id + 'shade'}><stop stopColor="#3b151e" stopOpacity=".62"/>
      <stop offset="1" stopColor="#492429" stopOpacity="0"/></radialGradient>
    <g id={id + 'bloom'} stroke="#98353b" strokeWidth=".38">
      {[0,72,144,216,288].map(a => <path key={a} transform={'rotate(' + a + ')'}
        d="M0 0C-4-2-3-5 0-5C3-5 4-2 0 0" fill={url('berry')}/>)}
      <circle r="1.32" fill="#ffe287"/>
      <path stroke="#ffefad" d="M0 0V-2M0 0L-2-1M0 0L2-1M0 0L1 1.9M0 0L-1 1.9"/>
    </g>
  </defs>
  function plum(x: number, y: number, size = 1, turn = 0) {
    return <use key={x + '/' + y} href={'#' + id + 'bloom'} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}/>
  }
  return { id, url, defs, plum, gold: url('brass'), wood: url('walnut'), red: url('vermilion'),
    silk: url('silk'), jade: url('jade'), shade: url('shade'), edge: url('edge'),
    clay: url('clay'), dark: url('dusk'), light: url('gleam'), berry: url('berry') }
}
export type Paint = ReturnType<typeof useLacquer>
