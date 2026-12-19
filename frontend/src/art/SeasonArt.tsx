import type { Atmosphere } from '../api'

const art = {
  spring: <>
    <path d="M33 48Q40 31 24 14M31 23l14-12M30 36l-15-9" fill="none" strokeWidth="3"/>
    <path fill="#9db881" d="M25 33Q11 39 9 28 18 23 25 33M35 36Q37 23 53 24 51 38 35 36Z"/>
    {[ [22,13], [45,12], [34,26] ].map(([x,y],i) => <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
      <path fill={i === 2 ? '#fff1cb' : '#ec7971'} d="M-3-4C-4-12 6-10 4-4 12-8 10 2 6 2 10 9 2 9 0 6-5 13-10 4-6 1-11-1-8-7-3-4Z"/>
      <circle r="1.6" fill="#ffd57f" stroke="none"/>
    </g>)}
    <path fill="#79b7ad" d="M22 37H42C39 42 48 44 46 53Q43 61 20 57C12 49 26 45 22 37Z"/>
    <path stroke="#ffeabc" strokeWidth="3" d="M21 48Q32 53 43 48"/>
  </>,
  summer: <>
    <path fill="#376c70" d="M20 15H44L54 29V51Q51 59 32 58 12 58 10 51V29Z"/>
    <rect fill="#ebb274" x="17" y="9" width="30" height="10" rx="3"/>
    <path stroke="#96cac0" d="M18 30l4-5m-5 12v10"/>
    {[[28,32],[42,29],[36,46],[10,13],[52,8]].map(([x,y])=><g key={x} stroke="none" fill="#ffef8c">
      <circle cx={x} cy={y} r="7" opacity=".26"/><circle cx={x} cy={y} r="3"/>
    </g>)}
  </>,
  autumn: <>
    <path fill="#f1a642" d="M30 45Q8 38 6 20L14 13 21 17 27 9Q36 16 30 45Z"/>
    <path fill="#ffd969" d="M30 45Q25 14 41 6L47 14 54 11 60 25Q54 36 30 45Z"/>
    <path d="M30 44L17 24M31 43L47 20m-16 24 18-15" stroke="#bd703c"/>
    <path fill="#c95d52" d="M20 42H45L48 55Q31 63 17 55Z"/>
    <path stroke="#ffde92" d="M22 49H42"/>
  </>,
  winter: <>
    <path d="M15 38Q10 4 31 5 54 4 49 38" fill="none" strokeWidth="4"/>
    <path d="M13 34C15 12 50 10 52 34ZM19 48V58H25V48M40 48V58H46V48" fill="#dfa968"/>
    <path d="M8 32H56Q54 57 31 55 10 56 8 32Z" fill="#aa5048"/>
    <path d="M19 42H45" stroke="#ffe291" strokeWidth="6" strokeDasharray="3 8"/>
    <path d="M23 26H42" strokeWidth="4" strokeDasharray="1 5"/>
    <path d="M31 12q2-4 7 0" fill="none" stroke="#ffcf88"/>
  </>,
}

export function SeasonArt({ season }: { season: Atmosphere['season'] }) {
  return <svg viewBox="0 0 64 64" stroke="#713f36" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="32" cy="57" rx="25" ry="6" fill="#713f3677" stroke="none"/>
    {art[season]}
  </svg>
}
