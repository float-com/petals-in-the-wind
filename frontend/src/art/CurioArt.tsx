import { isRare, RareArt } from './RareArt'
import { useId } from 'react'
import type { Piece } from '../curios'

function Plum({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'} strokeWidth="1.3">
    {[0, 72, 144, 216, 288].map(r => <path key={r} fill="#ed6869" transform={'rotate(' + r + ')'}
      d="M0 1Q-12-9-5-13Q-1-15 0-12Q3-16 6-12Q10-8 0 1Z"/>)}
    <circle r="4.5" fill="#ffe89a"/><circle r="1.8" fill="#ffb443" stroke="none"/>
  </g>
}

export function Butterfly() {
  return <svg viewBox="0 0 52 46" aria-hidden="true">
    <path fill="#ff6b45" stroke="#933039" strokeWidth="1.7" d="M26 24Q12 0 2 4Q1 22 15 24C-1 36 20 47 26 28C32 47 53 36 37 24Q51 22 50 4Q40 0 26 24Z"/>
    <path d="M7 11L23 24L12 19ZM45 11L29 24L40 19ZM20 27L13 34L20 32ZM32 27L39 34L32 32Z" fill="#ffe49a"/>
    <path d="M26 32Q30 14 19 11M26 29Q24 15 34 11" fill="none" stroke="#933039" strokeWidth="2"/>
  </svg>
}

// A different paint server per instance keeps previews independent of the tiny shelf.
export function CurioArt({ code, mounted = false }: { code: Piece; mounted?: boolean }) {
  const id = 'treasure' + useId().replace(/:/g, '')
  if (isRare(code)) return <RareArt code={code} mounted={mounted}/>
  const ink = '#653432'
  const paint = (i: number) => 'url(#' + id + i + ')'
  const [gold, lacquer, red, mint, violet, silk, candy] = Array.from({ length: 7 }, (_, i) => paint(i))
  const tall = code !== 'fan' && code !== 'bell'
  const knot = <g strokeWidth="2">
    <path d="M81 61Q53 71 68 82Q78 88 77 95L66 108" fill="none" stroke={ink} strokeWidth="5"/>
    <path d="M81 61Q53 71 68 82Q78 88 77 95L66 108" fill="none" stroke="#f49265" strokeWidth="2"/>
    <path fill={red} d="M67 94Q60 100 61 119L66 114L69 121Q76 107 71 94Z"/>
    <path d="M67 98L65 111" stroke="#ffcf80"/><circle cx="69" cy="94" r="4" fill={gold}/>
  </g>
  return <svg viewBox="0 0 160 160" width={mounted ? 160 : undefined} height={mounted ? 160 : undefined} aria-hidden="true" className="curio-illustration" stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" fill="none">
    <defs>
      {[
        ['#b55b2e', '#fff3b1', '#e9a647', '#9f442b'],
        ['#512f3b', '#a2675b', '#652f38', '#362539'],
        ['#b52c46', '#ff8457', '#df4249', '#802739'],
        ['#4a9799', '#eeffc9', '#86e5cb', '#47849a'],
        ['#573879', '#ce90f6', '#9a5eba', '#49365c'],
        ['#f0b475', '#fff6d1', '#ffdda0', '#be7457'],
        ['#c3477e', '#ffa8bf', '#f16797', '#ac356e'],
      ].map((colors, i) => <linearGradient key={i} id={id + i} x1="0" y1="0" x2="100%" y2={i < 2 ? '0' : '78%'}>
        {colors.map((color, j) => <stop key={j} offset={[0, .28, .69, 1][j]} stopColor={color}/>)}
      </linearGradient>)}
      <radialGradient id={id+'-halo'}>
        <stop stopColor="#fff7c3" stopOpacity=".81"/><stop offset=".39" stopColor={code === 'lamp' ? '#8dffef' : '#ffc775'} stopOpacity=".45"/>
        <stop offset="1" stopColor={code === 'lamp' ? '#92cec3' : '#ef6340'} stopOpacity="0"/>
      </radialGradient>
    </defs>
    <g transform={'translate(4 4) scale(.95) rotate(' + (tall ? mounted ? 72 : 33 : code === 'fan' ? -13 : 9) + ' 80 80)'}>
      {(code === 'homa' || code === 'lamp') && <circle cx={code === 'lamp' ? 42 : 80} cy={code === 'lamp' ? 72 : 40} r="41" fill={'url(#'+id+'-halo)'} stroke="none"/>}
      {tall && <g>
        <rect x="75" y="39" width="10" height="110" rx="4" fill={code === 'haw' ? silk : lacquer}/>
        <path d="M78 90V139" stroke="#f4c189" strokeWidth="1.4"/>
        {[63, 69, 119, 137].map(y => <rect key={y} x="73.5" y={y} width="13" height="5" rx="2.2" fill={gold} strokeWidth="1.6"/>)}
        <path d="M77 65h5m-5 6h5m-5 50h5m-5 18h5" stroke="#fff4bd" strokeWidth="1.3"/>
        <path d="M76 126L83 129 76 132 83 135" stroke="#e8ab64" strokeWidth="1.1"/>
        <path d="M73 145L80 156L87 145Z" fill={gold}/>
      </g>}
      {code === 'homa' && <>
        {knot}
        <path d="M80 4C80 20 56 23 70 42Q57 42 56 31Q47 51 68 57L80 66L92 57Q110 50 104 34Q95 47 90 40C104 24 88 20 80 4Z" fill={red}/>
        <path fill={gold} d="M80 19Q82 30 87 34L80 54L73 35Q78 29 80 19Z"/>
        <path d="M58 43Q69 50 80 46Q92 52 103 43Q97 57 80 60Q60 57 58 43Z" fill={gold}/>
        <path d="M78 14Q70 23 69 29M96 29L92 24" stroke="#ffdc92" strokeWidth="2"/>
        <path d="M68 51Q59 51 57 45M85 55Q95 52 98 48M81 24L83 33" stroke="#fff1a7" strokeWidth="1.8"/>
        <Plum x={80} y={50} scale={.65}/>
      </>}
      {code === 'bell' && <>
        <path strokeWidth="10" d="M80 59C44 37 64 11 82 20C105 26 101 44 80 59Z"/>
        <path stroke="#dc5141" strokeWidth="5.5" d="M80 59C44 37 64 11 82 20C105 26 101 44 80 59Z"/>
        <path d="M102 48Q135 58 130 79T136 118M123 86Q115 105 123 128" stroke="#af3542" strokeWidth="5"/>
        <path fill={red} d="M123 108Q141 101 144 138L135 133L132 140Q120 129 123 108Z"/>
        <circle cx="128" cy="106" r="6" fill={gold}/>
        <path fill={gold} d="M31 108Q42 100 45 75Q48 46 80 46Q113 46 116 76Q118 98 129 108L126 116Q81 133 34 116Z"/>
        <path fill="#744038" d="M34 115Q80 101 126 115Q80 137 34 115Z"/>
        <path d="M55 81Q59 55 76 54M49 93l1-5M88 55l6 4" stroke="#fff5be" strokeWidth="3.1"/>
        <path d="M110 85Q115 101 120 103" stroke="#a75a33" strokeWidth="3"/>
        <circle cx="80" cy="123" r="11" fill={gold}/>
        <path fill={gold} d="M31 106Q81 90 129 106Q137 111 128 117Q80 103 32 117Q25 111 31 106Z"/>
        <path d="M44 83Q79 69 117 83L119 94Q82 80 41 94Z" fill={lacquer}/>
        <path d="M55 74Q59 54 76 55M42 109L60 106" stroke="#fff1bc" strokeWidth="4"/>
        <path d="M49 88L54 83L59 86L55 90ZM102 84L108 83L111 88L105 88Z" fill="#ffe393" strokeWidth="1.2"/>
        <path d="M83 118Q90 124 83 128" stroke="#fff3be" strokeWidth="2.6"/>
        <Plum x={81} y={80} scale={1.14}/><Plum x={80} y={46} scale={.8}/>
      </>}
      {code === 'haw' && <>
        <path d="M78 14L80 3L83 18" fill={gold}/>
        {[0, 1, 2, 3, 4].map(i => <g key={i} transform={'translate(' + (80 + i%2*2) + ' ' + (20 + i*17) + ')'}>
          <circle r="11.8" fill={red}/><path d="M-8-2Q-7-8 0-8" stroke="#fff5ca" strokeWidth="3.5"/>
          <path d="M-5 8Q3 13 9 4" stroke="#ff9764"/><circle cx="4" cy="-6" r="1.4" fill="#fff5ca" stroke="none"/>
        </g>)}
        <path fill={mint} d="M80 100Q49 70 52 98Q55 112 80 100Q114 117 112 94Q110 78 80 100Z"/>
        <path d="M59 94L69 98M103 94L96 98" stroke="#fffbe3" strokeWidth="2.6"/>
        <Plum x={80} y={101} scale={.6}/>
      </>}
      {code === 'lamp' && <>
        <path d="M80 58Q82-5 47 23Q36 31 45 39Q53 44 53 35M44 39V52" strokeWidth="7"/>
        <path d="M80 58Q82-5 47 23Q36 31 45 39Q53 44 53 35M44 39V52" stroke="#f4bd68" strokeWidth="3"/>
        <path fill={mint} d="M28 53H60L63 79Q60 92 50 91L42 98L43 91Q26 89 24 76Z"/>
        <path d="M32 58L30 69M41 60L40 66" stroke="#fffbe3" strokeWidth="4"/>
        <path d="M30 76H34M53 76H57" stroke="#ff8c85" strokeWidth="3"/>
        <path d="M36 71V74M50 71V74M40 77Q43 81 46 77" strokeWidth="3"/>
        <path fill={gold} d="M20 55L42 44L67 55Q45 61 20 55ZM28 89Q43 94 60 89L56 97H33Z"/>
        <path d="M43 98V113" strokeWidth="4"/><Plum x={43} y={113} scale={.65}/>
        <Plum x={80} y={53} scale={.82}/>
      </>}
      {code === 'fan' && <>
        <path d="M80 127L8 57Q80-9 152 57Z" fill={silk}/>
        <path d="M8 57Q80-9 152 57L141 68Q82 13 20 68Z" fill={red}/>
        {[24, 40, 56, 72, 88, 104, 120, 136].map(x => <path key={x} d={'M80 128L' + x + ' ' + (25 + (x-80)**2*.0058)} strokeWidth="1.4" stroke="#985032" opacity=".55"/>)}
        {[33,65,97,129].map(x => <path key={x} d={'M80 121L'+x+' '+(35+(x-80)**2*.007)+'l10 -2Z'} stroke="none" fill="#fffdf0" opacity=".53"/>)}
        <path d="M31 69Q52 55 85 70T123 61M56 62L70 47M83 69L100 54" strokeWidth="3"/>
        <path d="M27 53L31 56M46 40L49 43M66 34L68 37M88 33L90 36M108 39L109 42M127 48L127 51" stroke="#ffebae" strokeWidth="2.3"/>
        <Plum x={57} y={60} scale={.9}/><Plum x={104} y={54} scale={.8}/>
        {[0,1,2,3,4,5].map(i => <path key={i} strokeWidth="3.5" d={'M66 ' + (78 + i*5) + (i<3 ? 'h10m8 0h10' : 'h28')}/>)}
        <path d="M8 56L82 121L151 55L154 61L80 134L5 61Z" fill={gold}/>
        <circle cx="80" cy="124" r="6" fill={red}/><path d="M80 130q-8 14 13 10l9 7" stroke="#ba354b" strokeWidth="4"/>
      </>}
      {code === 'broom' && <>
        <path fill={silk} d="M70 63Q67 33 43 21L55 19L49 12Q77 10 96 7L91 13L109 13Q89 29 91 62Z"/>
        <path fill={gold} d="M73 55Q67 27 54 8L70 12L71 6Q81 11 89 8L86 16L99 7Q90 25 85 60Z"/>
        <path d="M71 53Q66 27 55 20M79 56L68 19M84 56Q81 24 86 18M88 49L97 18" stroke="#a26044" strokeWidth="1.7"/>
        <path d="M76 15L79 36M64 31L68 39" stroke="#fff6b6" strokeWidth="2.5"/>
        <path d="M111 33Q113 41 119 42Q113 43 111 50Q109 43 103 42Q109 41 111 33ZM48 38L51 43L56 45L50 47L48 52L46 47L40 45L46 43Z" fill="#fff2a6" strokeWidth="1.3"/>
        <path fill={violet} d="M70 62Q49 56 48 80L63 74L70 89L81 65L100 88L99 73L114 70Q108 47 90 58L97 45L64 48Z"/>
        <path d="M80 43L85 55L99 56L88 65L91 78L80 71L68 78L71 65L61 56L75 55Z" fill={gold}/>
        <path d="M63 12L77 49M73 16L81 37M91 17L84 41" stroke="#fff1aa" strokeWidth="1.5"/>
        <path d="M77 59L80 54L82 60" stroke="#fff9cd"/>
      </>}
      {code === 'paw' && <>
        <path d="M54 17H63V8H74V17H86V8H97V17H106V25H115V44H106V53H98V62H63V53H54V44H45V25H54Z" fill={violet} strokeWidth="3"/>
        <path d="M66 58V65H94V58M50 36V28H58V20M102 45H110V32" stroke="#83f9e6" strokeWidth="4"/>
        {[[54,27],[68,17],[84,17],[98,27]].map(([x,y]) => <rect key={x} x={x} y={y} width="10" height="11" rx="2" fill={candy} strokeWidth="1.6"/>)}
        <path fill={candy} d="M61 41H70V34H90V41H99V53H86V49H74V53H61Z"/>
        <path d="M70 20H73M86 20H89M56 30H59M100 30H103" stroke="#ffecdb" strokeWidth="1.8"/>
        <path d="M64 45h5M93 45h2M51 39v3M108 27h3M89 12h4" stroke="#fff7d2" strokeWidth="2.4"/>
        <path d="M75 38H82M78 84V109" stroke="#ffe2ed" strokeWidth="3"/>
        {knot}
      </>}
    </g>
  </svg>
}
