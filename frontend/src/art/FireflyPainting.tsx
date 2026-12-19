import { memo, useId } from 'react'

// Watercolor washes behind the inked paper cutouts. Every instance needs its own
// gradient IDs because the shelf displays all four scenes at the same time.
const washes = [
  ['#353256', '#975f78', '#faad77', '#ffcf8c'],
  ['#1e2849', '#405e77', '#8aa5a7', '#fff3c5'],
  ['#1e2842', '#3c4762', '#ab8388', '#fff2c3'],
  ['#243953', '#427477', '#edaa86', '#ffe4a2'],
]

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#4c3541" strokeWidth="3">
    <path d="M-22 10Q12 -56 -5 -168L7 -167Q4 -54 23 9Z" fill="#715044"/>
    <path d="M-7 -64Q-34 -99 -75 -90M2 -109Q23 -141 53 -123M-7 -143L-47 -165M5 -72L68 -85" fill="none" strokeWidth="8"/>
    <g fill="#213d46">
      <path d="M-108 -82Q-100 -101 -83 -101Q-82 -114 -71 -113Q-60 -134 -42 -106Q-21 -105 -20 -87Q-67 -71 -108 -82Z"/>
      <path d="M12 -77Q20 -94 39 -95Q53 -125 71 -98Q91 -104 102 -83Q55 -66 12 -77Z"/>
      <path d="M-16 -132Q8 -159 31 -152Q40 -168 58 -148Q69 -153 85 -131Q42 -118 -16 -132Z"/>
      <path d="M-86 -152Q-78 -176 -61 -170Q-54 -192 -36 -178Q-11 -215 14 -192Q38 -192 48 -169Q10 -171 -6 -151Q-51 -142 -86 -152Z"/>
    </g>
    <path d="M-78 -160q11 -11 23 -6q8 -15 23 -8M-95 -90q15 -13 28 -8M26 -134q19 -14 34 -6M50 -92q13 -8 24 0" fill="none" stroke="#70927c"/>
  </g>
}

function Sign() {
  return <g stroke="#643c39" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path fill="#a56a4c" d="M518 397L503 194L527 182L541 396Z"/>
    <path d="M513 204L527 384M536 390L530 354" strokeWidth="2" stroke="#ffbc83"/>
    <path d="M514 215L445 276M514 215L592 247" stroke="#e9b578"/>
    <g transform="rotate(-8 511 273)">
      <path d="M411 267L455 231L464 237L612 235L607 253L614 291L451 298Z" fill="#dc9863"/>
      <path d="M424 267L456 243L502 244M529 285L603 282M468 291L511 287" strokeWidth="2.5" stroke="#ffe0a0"/>
      <path d="M468 256L443 267L468 277M447 267H499" fill="none"/>
      <path d="M535 252H573Q570 278 555 278Q540 278 535 252ZM579 259H600Q596 276 588 276Q581 276 579 259Z" fill="#ffdf9f"/>
    </g>
    <path d="M506 212Q529 204 532 215L506 223ZM502 205L535 196" fill="#d18a57"/>
    <path d="M517 216Q537 208 544 226L535 225L543 243L531 237L526 214" fill="#c25247"/>
  </g>
}

function Bridge({ small = false }: { small?: boolean }) {
  return <g transform={small ? 'translate(90 142) scale(.57)' : undefined} stroke="#593c43" strokeWidth="4" strokeLinejoin="round">
    <path d="M-30 269Q191 133 465 168L473 211L540 231L576 213L751 278L750 358L555 314L471 263Q260 199 147 380L-30 355Z" fill="#75676a"/>
    <path d="M-20 271Q210 124 470 165L479 190Q238 160 -20 308ZM554 209L740 259V287L580 233Z" fill="#b39482"/>
    <path d="M98 348Q225 165 462 233L476 269Q246 209 141 371Z" fill="#99817c"/>
    <path d="M129 312L166 339M179 266L208 300M251 232L266 267M320 218L327 251M393 220L382 251M49 256l13 34M148 218l-5 -25M251 193l-6 -27M362 160l6 25" fill="none"/>
    {[25,132,250,367,610,705].map((x,i) => <g key={x} transform={`translate(${x} ${[232,186,166,156,215,245][i]})`}>
      <path d="M-12 4V-48L0 -59L12 -49V4Z" fill="#986959"/>
      <path d="M-16 -48L0 -65L16 -48L0 -42Z" fill="#f1ab71"/>
    </g>)}
    <path d="M23 207Q71 205 132 157Q188 168 250 135Q304 140 365 124M610 190Q664 228 715 213" fill="none" strokeWidth="7"/>
    <path d="M0 270Q74 216 137 218Q167 219 184 207L150 236Q116 230 91 260L67 250L13 290ZM265 170Q310 156 384 162L429 159L416 184L386 173L344 192L324 177L311 194Z" fill="#547461"/>
    <path d="M365 124Q438 132 448 208" fill="none" stroke="#f9be74"/>
    <g transform="translate(446 238) rotate(12)">
      <circle cy="-28" r="7" fill="#ec8e5c"/>
      <path d="M-28 12Q-19 1 -20 -10Q0 -43 20 -10Q19 2 28 12L12 17L7 9L2 18L-28 14Z" fill="#f1bf62"/>
      <path d="M-20 3Q0 12 22 4M-6 -9L1 -14L7 -9" stroke="#9e5844" fill="none"/>
      <path d="M-8 -23Q-15 -15 -14 -9" stroke="#fff4bf"/>
    </g>
  </g>
}

function Lamp({ id }: { id: string }) {
  return <g stroke="#633933" strokeWidth="4">
    <path d="M72 342L208 305L305 334L284 405L124 422L78 390Z" fill="#63525c"/>
    <path d="M72 342L202 309L305 334L275 367L113 381Z" fill="#b5937c"/>
    <circle cx="216" cy="286" r="150" fill={`url(#${id}-glow)`} stroke="none"/>
    <path d="M173 240Q200 133 256 238" fill="none" strokeWidth="7"/>
    <path d="M180 237Q150 285 176 336H253Q273 279 249 237Z" fill="#ffd677"/>
    <path d="M215 322Q184 307 217 275Q217 289 226 296Q238 311 215 322Z" fill="#fff8c7" stroke="#eb9654" strokeWidth="2"/>
    <path d="M168 236H259L252 249H175ZM180 327H252L260 344H169Z" fill="#b56a4b"/>
    <path d="M176 239Q197 210 238 223L265 246Q264 286 281 315L249 305L239 319L232 271L219 283L197 271L177 309L147 305Q167 277 161 252Z" fill="#41638a" strokeLinejoin="round"/>
    <path d="M166 266L182 250L198 253L220 244L246 249M239 254L263 292" stroke="#9ac5bd" fill="none"/>
    <path d="M164 299L181 298M201 262L228 270L232 264M252 299L272 305" stroke="#ffe28c" fill="none" strokeDasharray="3 7"/>
    <path d="M239 352L318 326L370 338L273 366Z" fill="#f7d5a0"/>
    <path d="M282 348L323 335L343 339L301 352" fill="none" strokeWidth="2" strokeDasharray="2 4"/>
  </g>
}

function Village() {
  return <g stroke="#593948" strokeWidth="3" strokeLinejoin="round">
    {[280,380,545,468,186].map((x,i) => <g key={i} transform={`translate(${x} ${[192,210,238,248,232][i]}) scale(${.5+i*.09})`}>
      <path d="M-66 70V3L0 -37L66 3V70Z" fill="#b17861"/>
      <path d="M-92 14Q-24 2 0 -46Q28 0 91 14L71 28L0 14L-74 28Z" fill="#4c4c5e"/>
      <path d="M-89 14Q1 -1 0 -46Q16 -8 89 14M-12 -25L-7 -51L0 -59L12 -25" fill="none" stroke="#edac71"/>
      <path d="M-52 64V31H-16V64ZM17 62V32H48V62Z" fill="#ffd494"/>
      <path d="M-35 32V64M32 32V64M-52 46H-16M17 46H48"/>
    </g>)}
    <path d="M190 186Q157 158 211 145T239 115Q267 121 256 137T217 157Q190 163 190 186Z" fill="#ffe1b7" opacity=".55" stroke="none"/>
  </g>
}

export const FireflyLandscape = memo(function FireflyLandscape({ act }: { act: number }) {
  const id = useId().replaceAll(':', '')
  const [night, dusk, mist, moon] = washes[act]
  const lightX = [225, 573, 478, 345][act]
  const lightY = [124, 98, 109, 131][act]
  return <svg viewBox="0 0 720 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" strokeLinecap="round">
    <defs>
      <linearGradient id={id + '-sky'} x2="0" y2="1">
        <stop stopColor={night}/><stop offset=".34" stopColor={dusk}/><stop offset=".61" stopColor={mist}/><stop offset="1" stopColor={night}/>
      </linearGradient>
      <radialGradient id={id + '-glow'}><stop stopColor="#fff3ac" stopOpacity=".7"/><stop offset="1" stopColor="#ffc869" stopOpacity="0"/></radialGradient>
      <linearGradient id={id + '-brook'} x2="0" y2="1">
        <stop stopColor={mist}/><stop offset="1" stopColor="#254654"/>
      </linearGradient>
    </defs>
    <path d="M0 0H720V480H0Z" fill={`url(#${id}-sky)`}/>
    <circle cx={lightX} cy={lightY} r="130" fill={`url(#${id}-glow)`}/>
    <circle cx={lightX} cy={lightY} r={act === 1 ? 32 : 46} fill={moon}/>
    {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 283) % 719} cy={10 + (i * i * 59) % 146} r={i % 5 ? 1 : 1.9} fill="#ffedbd" opacity=".83"/>)}
    <path d="M0 190L93 102L159 188L225 150L303 204L437 110L474 137L490 132L568 189L657 116L720 167V344H0Z" fill="#563f5b" opacity=".46"/>
    <path d="M0 168L48 136L141 223L267 171L353 235L513 149L598 191L655 156L720 220V338H0Z" fill="#30485d" opacity=".82"/>
    <g fill="#ffeac7" opacity=".39">
      <path d="M112 137Q122 123 157 128Q174 102 208 127L254 132L318 138ZM414 156Q451 147 500 146Q549 128 564 146L663 154Z"/>
      <path d="M55 222Q210 192 334 211L510 218Q332 243 55 222Z"/>
    </g>
    <path d="M0 234Q189 179 333 261Q471 224 720 193V480H0" fill="#294550"/>
    <path d="M0 338Q176 262 375 268T720 275V480H0Z" fill={`url(#${id}-brook)`}/>
    <g opacity=".48" stroke="#ffdda2" strokeWidth="3">
      {Array.from({ length: 26 }, (_,i) => <path key={i} d={`M${80+i*71%500} ${280+i*101%186}l${12+i*41%76} -2`}/>)}
    </g>
    {act === 3 ? <Village/> : <><Pine x={59} y={247} s={.65}/><Pine x={668} y={253} s={.88}/></>}
    {act === 1 && <Bridge/>}
    {(act === 1 || act === 2) && <g stroke="#673f3e" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M387 381L424 351L433 372L474 370L452 392L403 394Z" fill="#f4c493"/>
      <path d="M387 381L437 385L474 370L423 378L424 351L410 379Z" fill="#ffecd0"/>
      <path d="M402 402Q433 405 464 401M421 414L452 412" stroke="#edc995" fill="none"/>
    </g>}
    {act === 3 && <Bridge small/>}
    {act === 0 ? <>
      <path d="M0 314Q192 307 324 265Q358 260 444 271Q595 305 720 234V480H0Z" fill="#3c5550"/>
      <path d="M234 480Q484 370 344 334Q269 305 390 266Q276 320 380 321Q578 355 373 480Z" fill="#d39573"/>
      <path d="M280 470L371 446M370 415L410 403M400 379L435 372M361 328L385 321" stroke="#74414c" fill="none" strokeWidth="4"/>
      <Pine x={89} y={405} s={2.24}/><Pine x={648} y={365} s={1.65}/><Sign/>
    </> : <>
      <path d="M0 301Q52 342 142 362T260 480H0ZM720 267Q686 318 613 330Q553 368 493 480H720Z" fill="#273c44"/>
      {act === 2 && <><Pine x={85} y={369} s={1.98}/><Lamp id={id}/></>}
      {act === 3 && <><Pine x={674} y={366} s={1.87}/><Pine x={73} y={358} s={1.48}/></>}
    </>}
    <g stroke="#233441" strokeWidth="3" fill="#4f746b">
      {Array.from({ length: 28 }, (_,i) => {
        const x = i % 2 ? i * 8 : 710 - i * 7
        return <path key={i} transform={`translate(${x},${488 - i * 7 % 51}) rotate(${i * 61 % 52 - 26}) scale(${.48 + (i*17%10)/10})`} d="M-12 48Q3 -4 -31 -55Q-5 -49 2 -22Q1 -64 13 -101Q25 -59 12 -23Q27 -54 53 -51Q15 -26 15 44Z"/>
      })}
    </g>
  </svg>
})
