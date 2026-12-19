import { memo, useId } from 'react'

export type Place = 'gate' | 'market' | 'trail' | 'river'

const skies = {
  gate: ['#ffce9a', '#fff5ca'], market: ['#5a4663', '#f09767'],
  trail: ['#97c8bf', '#fff4c9'], river: ['#392e54', '#bc7884'],
}

function Lantern({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle cy="25" r="34" fill="#ffc767" opacity=".14" stroke="none"/>
    <path d="M0 0v48"/>
    <rect x="-15" y="9" width="30" height="32" rx="13" fill="#f16e49"/>
    <ellipse cy="25" rx="9" ry="15" fill="#ffa55f" stroke="#ffcd70"/>
    <path d="M-4 16q-5 9 0 17" stroke="#fff6ae" strokeWidth="3"/>
    <path strokeWidth="5" d="M-7 8H7M-7 42H7"/>
    <path stroke="#df6248" strokeWidth="5" d="M0 48v9"/>
  </g>
}

function Rooftops() {
  return <g fill="#59374a" strokeWidth="2">
    {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`translate(${i * 85} ${116 + i * 23 % 37})`}>
      <path d="M-38 75V12H38V75"/>
      <path d="M-54 2Q-13 5 0-19Q18 6 54 2L37 16H-38Z" fill="#49374c"/>
      <path d="M-28 35h62M-28 59h62" stroke="#ffba67" strokeWidth="10" strokeDasharray="5 5 12 6"/>
    </g>)}
  </g>
}

function PlumBranch() {
  return <g>
    <path d="M-20 135Q57 120 104 60L205 26 115 47 159-8 88 48 33 56 77 62 0 104Z" fill="#714445"/>
    {[[18,92],[47,65],[68,96],[107,49],[119,21],[148,48],[185,28],[214,17]].map(([x,y],i)=>
      <path key={x} transform={`translate(${x} ${y}) rotate(${i*23})`} fill={i%2 ? '#f7a89d' : '#ffddbd'}
        d="M-5-6C-5-17 9-15 5-6 15-10 16 4 8 3 14 14 0 15 0 8-6 17-16 8-8 2-18-1-10-11-5-6Z"/>)}
    <path d="M96 116q16 1 10 11-8 3-10-11M153 89q-7-8 6-12 1 9-6 12M52 176q17-5 10 9Z" fill="#ffa9a6" stroke="none"/>
  </g>
}

function Gate() {
  return <>
    <path d="M0 228V94H680V228" fill="#f1c692"/>
    <path d="M0 100H680v13H0M0 217H680V232H0" fill="#a45c47"/>
    <path d="M136 221V66H543V225" fill="#a94d3b"/>
    <path d="M165 224V83H513V223" fill="#66343b"/>
    <path d="M194 225V100H485V225M340 100V225" fill="#903e37"/>
    {[211,470].map(x => <g key={x}>
      <path d={`M${x} 119v94`} stroke="#f6ab61" strokeDasharray="1 22" strokeWidth="8"/>
      <circle cx={x + (x === 211 ? 35 : -35)} cy="169" r="11" stroke="#ffc777" strokeWidth="5"/>
    </g>)}
    <path d="M94 70Q198 57 220 3H457Q488 59 590 70L563 94H120Z" fill="#745058"/>
    <path d="M92 69Q341 91 592 69L583 82Q340 105 99 81Z" fill="#e9a763"/>
    <path d="M173 59L224 19M218 63L252 19M256 66L278 20M503 59L452 19M458 63L424 19M420 66L398 20" stroke="#9b6e65" strokeWidth="6"/>
    <path d="M124 226H561L590 242H93ZM95 242H590L631 268H54Z" fill="#cf9880"/>
    <path d="M84 251H602M162 277L97 320M520 278L607 320M0 303H680" stroke="#b3775f"/>
    <Lantern x={151} y={88} size={1.8}/><Lantern x={530} y={88} size={1.8}/>
    <PlumBranch/>
    <g transform="translate(682 12) scale(-.8 .8)"><PlumBranch/></g>
    <path d="M550 254l22-75q0-10 8-8 8 3 2 10M568 188L520 238Q539 232 550 254Q564 234 581 255Z" fill="#ee875a"/>
    <path d="M568 188L550 254M568 188L540 237" stroke="#ac5047"/>
  </>
}

function Market() {
  return <>
    <Rooftops/>
    <path d="M0 226L237 197 445 203 680 242V320H0Z" fill="#ad6756"/>
    <path d="M73 284l109-7m289 1 133 9M238 308h147" stroke="#d9906a" strokeWidth="6"/>
    {[0,1].map(side => <g key={side} transform={side ? 'translate(680 8) scale(-1 1)' : undefined}>
      <path d="M-5 48H191L218 114H-5Z" fill={side ? '#548882' : '#cc5b4c'}/>
      {[6,62,118,174].map(x => <path key={x} d={`M${x} 49l23 65h-23l-18-65`} fill="#f8cc8c" stroke="none"/>)}
      <path d="M-5 115H218L212 131Q199 141 185 131Q165 142 147 131Q127 141 110 131Q87 140 71 131Q53 142 36 131Q14 143-5 131Z" fill="#e7935e"/>
      <path d="M29 136v71m148-74v74" stroke="#80403a" strokeWidth="10"/>
      <path d="M-5 193H199V260L-5 277Z" fill="#9f5045"/>
      <rect x="-5" y="190" width="212" height="15" rx="5" fill="#ecaa68"/>
      <path d="M91 211v46m-75-35 160-3" stroke="#c56b47" strokeWidth="4"/>
      <Lantern x={200} y={126}/>
      {side ? <>
        <path d="M42 188v-23H146v23Z" fill="#ebac6b"/>
        {[62,95,127].map(x => <path key={x} d={`M${x-15} 164q0-19 17-19 14 0 14 19Z`} fill="#ffe9ba"/>)}
        <path d="M60 139q-12-12 2-21m48 18q-12-14 0-24" stroke="#ffe5bd" strokeWidth="5"/>
      </> : [0,1,2].map(i => <g key={i}>{Array.from({ length: 5-i }, (_,j) =>
        <circle key={j} cx={48+i*12+j*24} cy={178-i*19} r="12" fill={(i+j)%2 ? '#ed754c' : '#ffb552'}/>)}</g>)}
    </g>)}
    <path d="M0 0Q322 110 680 0"/>
    {[39,104,166,225,287,349,411,473,535,597,659].map(x => <Lantern key={x} x={x} y={54-(x-340)**2/2100} size={.8}/>)}
  </>
}

function Pine({ x, y, size }: { x: number; y: number; size: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-7 0L2-143 10 0Z" fill="#945e48"/>
    {[-51,-88,-126].map((y,i) => <g key={y} transform={`translate(0 ${y}) scale(${1-i*.16})`}>
      <path d="M-59 9Q-21-18 0-64 17-22 61 8L31 7 36 19 1 10-31 18-24 5Z" fill={['#427764','#5d9476','#8db477'][i]}/>
      <path d="M-22-8L-9-21M14-16L26-5" stroke="#a7c485" strokeWidth="5"/>
    </g>)}
  </g>
}

function Trail() {
  return <>
    <path d="M0 158L93 14 181 119 250 37 345 141 507 19 590 125 680 66V240H0" fill="#87aa91" stroke="#718a78"/>
    <path d="M199 115l51-78 44 48-42-21-10 14-5-6Z" fill="#ecedbe" stroke="none"/>
    <path d="M0 208Q103 83 235 158T467 119Q567 50 684 131V320H0Z" fill="#769468"/>
    <path d="M0 195Q100 141 231 193 338 246 540 179T690 167V325H0Z" fill="#acc979"/>
    <path d="M481 113L499 111Q482 180 511 197Q553 203 689 235V319H493Q564 272 477 218T481 113Z" fill="#72b3ad"/>
    <path d="M492 122q-19 60 9 76m29 22 30 8m32 18 41 9m-86 22h24" stroke="#e0f0c5" strokeWidth="6"/>
    <path d="M194 174Q105 199 239 215T109 323H490Q488 240 295 206T194 174Z" fill="#ebc687" stroke="#ae885d"/>
    <path d="M221 238l25 5m-28 41-38 12m190-59 33 9" stroke="#bf945f" strokeWidth="6"/>
    <Pine x={101} y={221} size={1.2}/><Pine x={26} y={239} size={.9}/><Pine x={156} y={191} size={.68}/>
    <Pine x={619} y={201} size={1.3}/><Pine x={542} y={196} size={.86}/>
    <path d="M-5 328V278q13-43 49-12 25-46 69-3 65-17 60 65M673 338l17-68q-45-46-70 2-83-26-81 61" fill="#548055"/>
    {[37,92,131,584,648].map((x,i)=><circle key={x} cx={x} cy={275+i%2*18} r="7" fill="#ffdd72"/>)}
  </>
}

function RiverFair() {
  return <>
    <Rooftops/>
    <path fill="#535375" d="M0 198H680V325H0Z"/>
    <path stroke="#db9478" strokeDasharray="13 37 44 20" strokeWidth="4" opacity=".65" d="M0 217h680M30 232h645M0 260h680M50 283h654M0 306h670"/>
    <path fill="#82424a" d="M0 201Q340 48 680 201v25h-83Q340 98 83 226H0Z"/>
    <path stroke="#ac4d45" strokeWidth="8" d="M0 185Q340 32 680 185"/>
    <path stroke="#ffbb60" strokeWidth="3" d="M0 179Q340 26 680 179"/>
    <path d="M0 6Q340 93 680 6"/>
    {Array.from({length: 13}, (_,i) => {
      const x = 28 + i * 52
      return <Lantern key={x} x={x} y={50 - (x - 340) ** 2 / 2600}/>
    })}
    {[85,164,246,465,560,603].map((x,i) => <g key={x} transform={`translate(${x} ${222 + i % 3 * 24})`}>
      <ellipse cy="4" rx="29" ry="3" fill="#ffc994" opacity=".5" stroke="none"/>
      <path fill="#ffbd76" d="M-19 -9l14 3q4 -9 5 -12l6 12 13 -3 -9 10h-20Z"/>
      <path fill="#fff7b9" stroke="#ffb855" d="M0 -6q-9 -4 0 -15q8 14 0 15Z"/>
    </g>)}
    <path d="M124 325q211-90 432 0" fill="#925345" stroke="#e49e6b" strokeWidth="4"/>
  </>
}

const scenes = { gate: Gate, market: Market, trail: Trail, river: RiverFair }

export const TripScene = memo(function TripScene({ place }: { place: Place }) {
  const id = useId()
  const Scene = scenes[place]
  return <svg className="trip-scene" viewBox="0 0 680 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
    stroke="#6e3b35" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={skies[place][0]}/><stop offset="1" stopColor={skies[place][1]}/>
    </linearGradient></defs>
    <path fill={`url(#${id})`} stroke="none" d="M0 0H680V320H0Z"/>
    <circle cx="422" cy="72" r="33" fill="#fff4ba" stroke="none"/>
    <path d="M110 44h68m-20 11h52M551 61h90m-74 10h30" stroke="#fff7ce" opacity=".65" strokeWidth="6"/>
    <Scene/>
  </svg>
})
