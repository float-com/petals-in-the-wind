export const recipes = {
  red_snow: ['red', 'snow'], red_ink: ['red', 'ink'], snow_ink: ['snow', 'ink'],
} as const
export type Pair = keyof typeof recipes
export type Color = typeof recipes[Pair][number]

const palettes = {
  red: ['#e46a68', '#ffe1c2', '#8c3d4a', '#bc4354'],
  snow: ['#fffdf2', '#ffffff', '#9f6756', '#edc6ba'],
  ink: ['#51364f', '#ad7884', '#e7a853', '#35223c'],
}

function Blossom({ color }: { color: Color }) {
  const [petal, gleam, edge, shadow] = palettes[color]
  return <g strokeLinecap="round" strokeLinejoin="round">
    {[0, 72, 144, 216, 288].map(angle => <g key={angle} transform={'rotate(' + angle + ')'}>
      <path d="M0 2C-3 1-13-6-9-14Q-6-20 0-17C5-21 12-16 10-9Q9-3 0 2Z"
        fill={petal} stroke={edge} strokeWidth="1.65"/>
      <path d="M-6-12Q-4-16-1-14" fill="none" stroke={gleam} strokeWidth="2"/>
      <path d="M0 1Q-6-1-6-7L-2-5L0-9L2-5L6-7Q5-1 0 1Z" fill={shadow} stroke="none"/>
    </g>)}
    <circle r="6" fill="#f1a84f" stroke="#9a5339" strokeWidth="1"/>
    {[0,60,120,180,240,300].map(angle => <g key={angle} transform={'rotate(' + angle + ')'} stroke="#fff0af" strokeWidth="1.3">
      <path d="M0-2V-8"/><circle cy="-8" r="1" fill="#fff6ce"/>
    </g>)}
    <circle r="2.7" fill="#fff0af" stroke="none"/>
  </g>
}

export function Plum({ color }: { color: Color }) {
  return <svg viewBox="-21 -21 42 42" aria-hidden="true"><Blossom color={color}/></svg>
}

export function Bouquet({ pair }: { pair: Pair }) {
  const [one, two] = recipes[pair]
  return <svg viewBox="0 0 120 132" fill="none" aria-hidden="true" stroke="#733f3c" strokeWidth="2.6"
    strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="61" cy="124" rx="34" ry="6" fill="#5b2838" opacity=".23" stroke="none"/>
    <path d="M58 87Q50 49 14 30M52 81Q43 63 23 61M61 88L57 41L48 18M60 80Q60 58 84 23M70 56L98 44L105 30M62 88Q77 65 104 58" strokeWidth="3.8"/>
    <path d="M39 46Q19 47 13 59Q31 62 39 46ZM43 36Q24 24 28 9Q43 14 43 36ZM66 37Q56 19 69 6Q81 22 66 37ZM83 51Q102 31 114 43Q101 56 83 51ZM66 73Q80 49 103 74Q86 79 66 73ZM53 79Q38 57 20 68Q31 83 53 79Z"
      fill="#70947b" stroke="#4a5943" strokeWidth="2.1"/>
    <path d="M30 68L45 73M81 69L92 71M69 15L67 29M32 17L38 30" stroke="#c6ce81" strokeWidth="1.8"/>
    <path d="M14 31C-2 30 7 11 14 20Q19 23 14 31ZM103 35Q98 18 108 21Q118 27 103 35Z" fill={palettes[one][0]}/>
    <g transform="translate(48 22) rotate(-5) scale(.88)"><Blossom color={one}/></g>
    <g transform="translate(84 29) rotate(22) scale(.94)"><Blossom color={two}/></g>
    <g transform="translate(30 45) rotate(13)"><Blossom color={two}/></g>
    <g transform="translate(92 56) rotate(48) scale(.71)"><Blossom color={one}/></g>
    <g transform="translate(58 48) rotate(-21) scale(1.18)"><Blossom color={one}/></g>
    <path d="M45 77L43 89C26 98 30 115 44 123Q59 128 76 123C90 115 94 99 77 89L75 77Z" fill="#a0ccc1"/>
    <path d="M41 98C34 107 40 117 48 119Q70 126 79 114Q52 119 41 98Z" fill="#6a9c93" stroke="none"/>
    <path d="M43 77Q60 74 77 77Q81 80 77 84Q60 87 43 84Q39 81 43 77Z" fill="#ffdeb0"/>
    <path d="M39 102Q41 95 49 93M43 109L45 112M53 80H68" stroke="#fff6db" strokeWidth="3.4"/>
    <path d="M44 87Q61 92 76 87M66 92L56 110L62 107L65 112L71 95L77 104L79 99L85 101L72 89Z" fill="#c65354" strokeWidth="2"/>
    <path d="M69 89Q48 76 54 93Q57 99 69 91Q83 98 85 89Q86 79 69 89Z" fill="#df6965" strokeWidth="2"/>
    <circle cx="69" cy="90" r="4.5" fill="#ffcf71" strokeWidth="2"/>
  </svg>
}
