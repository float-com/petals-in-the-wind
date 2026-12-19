import { useId } from 'react'
import type { BackgroundId } from './api'

/** Placements follow the window ledge and panel in the 1672 × 941 paintings. */
export function CottageOrnaments({ scene }: { scene: BackgroundId }) {
  const id = 'cottage' + useId().replace(/:/g, '')
  if (scene !== 'hall' && scene !== 'cyber') return null
  if (scene === 'hall') {
    return <svg viewBox="0 0 106 88" className="cottage-detail censer" preserveAspectRatio="none"
      stroke="#552834" fill="none" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={id} x2="1" y2=".29">
          <stop stopColor="#703434"/><stop offset=".24" stopColor="#e29345"/><stop offset=".42" stopColor="#ffe599"/>
          <stop offset=".58" stopColor="#e49040"/><stop offset=".89" stopColor="#8c4431"/><stop offset="1" stopColor="#faaf65"/>
        </linearGradient>
        <linearGradient id={id+'-pot'} x2=".81" y2=".75">
          <stop stopColor="#285858"/><stop offset=".38" stopColor="#668f76"/><stop offset=".65" stopColor="#375c56"/><stop offset="1" stopColor="#362839"/>
        </linearGradient>
      </defs>
      <ellipse cx="53" cy="82" rx="50" ry="5" fill="#481522" stroke="none" opacity=".56"/>
      <g fill={'url(#'+id+')'}>
        <path d="M29 46Q4 25 6 45T28 69L27 61Q13 57 14 43L25 54ZM77 46Q102 25 100 45T78 69L79 61Q93 57 92 43L81 54Z"/>
        <path d="M31 65L25 82H37L44 72M73 65L81 82H69L62 72"/>
        <path d="M20 42C10 87 96 87 86 42Z" fill={'url(#'+id+'-pot)'}/>
        <path d="M24 36Q23 26 41 22L48 16 50 6H56L59 16 65 22Q83 28 82 36Z"/>
        <path d="M19 36Q53 30 87 36L89 43Q52 40 17 43Z"/>
        <path d="M21 51Q53 58 85 51L82 57Q53 62 24 57Z" strokeWidth="1.6"/>
        <circle cx="53" cy="56" r="9"/>
        <circle cx="53" cy="56" r="4" fill="#e03f38"/>
      </g>
      <path d="M39 30Q53 24 67 30" strokeDasharray="2 6" strokeWidth="4"/>
      <path d="M32 47Q43 45 52 46M24 38L49 36" stroke="#ffefb7" opacity=".9"/>
      <circle cx="53" cy="6" r="4" fill="#ffac5d"/>
      <path stroke="#fff3a3" d="M52 4h1"/>
    </svg>
  }
  const motif = 'M31 39H72L81 29 90 50 98 34 105 39H119M181 39H195L202 34 210 50 219 29 228 39H269'
  return <svg className="cottage-detail neon-sign" viewBox="0 0 300 78" preserveAspectRatio="none"
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id} x1=".12" y1="0" x2=".88" y2="1">
        <stop stopColor="#682e64"/><stop offset=".38" stopColor="#252346"/><stop offset="1" stopColor="#322143"/>
      </linearGradient>
      <linearGradient id={id+'-outline'}>
        <stop stopColor="#ff86bc"/><stop offset=".31" stopColor="#ffc579"/>
        <stop offset=".73" stopColor="#52f5ee"/><stop offset="1" stopColor="#ce8cff"/>
      </linearGradient>
    </defs>
    <rect x="5" y="9" width="290" height="60" rx="22" fill={'url(#'+id+')'} stroke="#3e183a" strokeWidth="6"/>
    <rect x="12" y="15" width="276" height="48" rx="16" stroke={'url(#'+id+'-outline)'} strokeWidth="2"/>
    <path d={motif} stroke="#37d6ff" strokeWidth="10" opacity=".36"/>
    <path d={motif} stroke="#96fffd" strokeWidth="3.5"/>
    <circle cx="150" cy="39" r="34" fill="#2c1d42" stroke="#fa9574" strokeWidth="3"/>
    <g stroke="#ff81bb" fill="#671f59" strokeWidth="3">
      {Array.from({length:5},(_,i)=><path key={i} transform={'rotate('+i*72+' 150 39)'} d="M150 35C127 14 155 4 159 21Q159 29 150 35Z"/>)}
    </g>
    <circle cx="150" cy="39" r="6" fill="#ffde9c" stroke="#ff84a7" strokeWidth="3"/>
    <path d="M26 20H108M192 20H239M249 20H258" stroke="#ffede3" strokeWidth="2.8" opacity=".54"/>
  </svg>
}
