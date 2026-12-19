import { useId } from 'react'
import type { Group } from '../collectionStamps'

const rose = '#e47872'
const mint = '#8dc4b2'
const honey = '#f6c36b'
const ivory = '#fff5d8'

function Flower({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} strokeWidth="1.1">
    {[0, 72, 144, 216, 288].map(angle => <ellipse key={angle}
      transform={`rotate(${angle})`} cy="-4" rx="2.8" ry="3.5" fill="#f39891" />)}
    <circle r="2.6" fill={honey}/>
  </g>
}

function LittleGhost() {
  return <>
    <path d="M17 31c0-19 28-20 30-2q1 10-5 16c-5 6-9-3-14 2q-5 5-13 2 5-6 2-18Z" fill={ivory}/>
    <path d="M25 29v3m13-3v3m-9 2q2 4 5 0" fill="none"/>
    <path d="M21 35h3m15 0h3" stroke="#e99d8b" strokeWidth="3"/>
  </>
}

const motifs = {
  outfit: [
    <g fill={rose}>
      <path d="M29 32q-1 10-13 13l6 2 1 5q7-3 9-16 2 11 8 15l1-5 7-2q-12-5-13-13Z"/>
      <path d="M32 29C9 5 10 26 13 35Q14 43 32 33 52 44 51 30C51 10 45 17 32 29Z"/>
      <path d="m22 28 7 3m6 0 7-3" fill="none"/><circle cx="32" cy="31" r="5" fill={honey}/>
    </g>,
    <g>
      <path d="M20 13q22 12 31 22L33 52Q8 35 20 13Z" fill={mint}/>
      <path d="M30 48l17-17 4 4-18 17Z" fill={honey}/>
      <path d="M12 28q-4-7 5-8c1-11 16-9 16 0 10-5 15 10 1 10H15q-6 0-3-2Z" fill={ivory}/>
      <path d="M25 23q-4-4-6 1" fill="none"/>
    </g>,
    <g>
      <path d="M22 17l6-2h8l6 2 10 18-10 6-3-7 4 15H21l4-15-3 7-10-6Z" fill={rose}/>
      <path d="M27 16l5 11 5-11m-13 4 10 11 6-11M25 34h14" fill={ivory}/>
      <path d="M25 32h14" stroke={honey} strokeWidth="3"/><Flower x={37} y={40}/>
    </g>,
  ],
  food: [
    <g>
      <ellipse cx="32" cy="39" rx="21" ry="8" fill={mint}/>
      <path d="M13 33c0-16 23-17 23 0q-1 10-13 7-10-1-10-7Z" fill="#ffa9a0"/>
      <path d="M28 34c0-20 23-19 23 0q0 10-13 8-10-1-10-8Z" fill={ivory}/>
      <Flower x={37} y={23}/>
    </g>,
    <g>
      <path d="M44 30q13-4 7 7l-9 3M25 22c-6-4 6-6 1-10m9 10c6-5-5-6 0-11" fill="none"/>
      <path d="M14 29q2 18 16 18t16-18Z" fill={mint}/>
      <ellipse cx="30" cy="29" rx="16" ry="5" fill={ivory}/>
      <ellipse cx="30" cy="30" rx="11" ry="2.6" stroke="none" fill="#cc7048"/>
      <path d="M17 47h27" strokeWidth="3"/>
    </g>,
    <g>
      <path d="M17 32q4-19 12-12c2-13 20 0 18 12" fill={honey}/>
      <path d="M12 31h40Q44 51 32 47 19 49 12 31Z" fill={rose}/>
      <path d="M16 36h32m-24 12h16" stroke={honey} strokeWidth="3"/>
      <Flower x={25} y={26}/><Flower x={39} y={26}/>
    </g>,
  ],
  ghost: [
    <LittleGhost/>,
    <g>
      <path d="M38 12A20 20 0 1 0 53 38Q31 42 38 12Z" fill={honey}/>
      <g transform="translate(13 5) scale(.8)"><LittleGhost/></g>
    </g>,
    <g><LittleGhost/><path d="M33 35q10 0 14 10" stroke="#65836e" fill="none"/><Flower x={45} y={43}/></g>,
  ],
  encounter: [
    <g>
      <path d="M32 30v21" strokeWidth="3"/>
      <path d="M32 30H14l9-14Zm0 0h18l-9 14Z" fill={rose}/>
      <path d="M32 30V12l14 9Zm0 0v18l-14-9Z" fill={mint}/>
      <circle cx="32" cy="30" r="3" fill={honey}/>
    </g>,
    <g transform="rotate(-12 32 32)">
      <rect x="13" y="19" width="38" height="27" rx="4" fill={ivory}/>
      <path d="m14 44 17-14 19 14M14 21l18 14 18-14" fill="#f7ca98"/>
      <Flower x={32} y={34}/>
    </g>,
    <g>
      <path d="M13 20l12-5 14 5 12-5v29l-12 5-14-5-12 5Z" fill={ivory}/>
      <path d="m14 40 10-12 10 9 7-8 9 9v5l-11 5-14-5-11 5Z" fill={mint} strokeWidth="1.5"/>
      <path d="M25 16v27m14-22v27" strokeDasharray="2 4" strokeWidth="1.2"/><Flower x={35} y={24}/>
    </g>,
  ],
}

export function CollectionStamp({ group, tier }: { group: Group; tier: number }) {
  const id = 'stamp' + useId().replace(/:/g, '')
  const edge = ['#e3916e', '#6ba995', '#e59e43'][tier]
  return <svg className="collection-stamp" viewBox="0 0 64 64" aria-hidden="true"
    stroke="#7c493e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+'-foil'} x1=".08" x2=".74" y2="1">
        <stop stopColor={edge}/><stop offset=".26" stopColor="#fff0b1"/><stop offset=".55" stopColor={edge}/>
        <stop offset=".81" stopColor={edge}/><stop offset="1" stopColor="#ac6445"/>
      </linearGradient>
      <radialGradient id={id+'-paper'} cx=".38" cy=".35" r=".68">
        <stop stopColor="#fffcf5"/><stop offset=".82" stopColor="#fff4d4"/><stop offset="1" stopColor="#edc795"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="30" fill={'url(#'+id+'-foil)'}/>
    <circle cx="32" cy="32" r="27.8" stroke="#fffae8" fill="none" strokeWidth="1.5" strokeDasharray=".3 4.3"/>
    <circle cx="32" cy="32" r="25.5" fill={'url(#'+id+'-paper)'} strokeDasharray="3 3" strokeWidth="1.3"/>
    <path d="M13 20Q21 10 32 10M37 10l2 .7" stroke="#fffeef" strokeWidth="2.5" fill="none"/>
    <g transform="translate(2.88 2.88) scale(.91)">{motifs[group][tier]}</g>
  </svg>
}
