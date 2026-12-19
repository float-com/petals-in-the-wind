import { memo, useId } from 'react'

const ink = '#58323a'
const gold = '#ffcd78'
const pale = '#fff0b9'
const colors = [
  ['#53355f', '#de6965', '#ffbf7c', '#68395c'],
  ['#20254e', '#89547d', '#f19a74', '#343e64'],
  ['#181f45', '#42487b', '#c76565', '#193956'],
  ['#241f50', '#704079', '#f38560', '#352a51'],
]

function Eaves({ top = false }: { top?: boolean }) {
  return <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
    <path d="M-55 9H55V56H-55Z" fill="#af5144"/>
    <path d="M-47 12H47V51H-47Z" fill="#f89d54"/>
    <path d="M-42 24H-12V46H-42ZM12 24H42V46H12Z" fill={pale}/>
    <path d="M-32 25V46M-22 25V46M22 25V46M32 25V46M-43 34H-12M12 34H43M0 20V55" strokeWidth="2"/>
    <path d="M-79 4Q-57 13 -30 -9L0 -34 32 -8Q55 13 79 4L61 21Q-1 15 -62 21Z" fill="#393257"/>
    <path d="M-72 7Q-54 13 -27 -6L0 -30 30 -5Q55 10 72 7M-60 17Q-1 11 59 17" stroke="#f1ac68" strokeWidth="2.4"/>
    <path d="M-33 6Q-19 4 -6 -15M35 6Q17 2 8 -14" stroke="#866183" strokeWidth="2"/>
    <path d="M-67 23V37M66 23V37M-60 53H60" stroke={ink}/>
    <path d="M-67 30V36M66 30V36" stroke="#ffb047" strokeWidth="6"/>
    {top && <path d="M-7 -28 0 -58 8 -28 0 -20Z" fill={gold}/>}
  </g>
}

function PaperLight({ id, x, y, size, inverted = false }: {
  id: string; x: number; y: number; size: number; inverted?: boolean
}) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}>
    <circle r="132" stroke="none" fill={'url(#' + id + 'shine)'}/>
    <g stroke={ink} strokeWidth="3" transform={inverted ? 'rotate(180)' : undefined} strokeLinejoin="round" fill="none">
      <path d="M-43 -46Q-5 -60 43 -46L33 38Q-4 49 -33 38Z" fill={'url(#' + id + 'silk)'}/>
      <path d="M-23 -49 -17 42Q0 49 17 42L24 -50Q0 -53 -23 -49Z" fill="#ffda77" stroke="#b85033" strokeWidth="2.2"/>
      <path d="M-41 -39Q-6 -50 41 -39M-35 32Q-4 41 34 32" stroke={pale}/>
      <path d="M-34 -21Q-21 -9 -29 14M34 -21Q21 -9 29 14" stroke={pale} strokeWidth="1.6"/>
      <path d="M-42 -30Q-20 -42 42 -30M-36 23Q-12 33 36 23" stroke="#cc5234" strokeWidth="2"/>
      <path d="M0 -12C-17 -32 -24 -9 -12 -7 -37 0 -12 16 -6 6 -8 26 14 20 7 6 25 21 33 -5 13 -5 26 -19 3 -33 0 -12Z"
        fill="#ff9550" stroke="#d0592e" strokeWidth="1.8"/>
      <circle cy="-2" r="7" fill="#fffed2" stroke="#ffd24f"/>
      <path d="M-34 38Q0 49 34 38L30 46Q0 56 -30 46ZM-43 -46Q-5 -59 43 -46L41 -40Q-3 -52 -42 -40Z" fill="#c25a36"/>
      <path d="M-26 48 0 69 26 48M0 69 1 83" stroke="#ec8541"/>
      <path d="M-3 69Q-5 85 -13 90Q-5 97 5 89L3 69Z" fill="#e75844"/>
      <circle cy="67" r="5" fill={pale}/>
    </g>
  </g>
}

function Harbor({ id, act }: { id: string; act: number }) {
  const horizon = [283, 259, 301, 277][act]
  const tower = [350, 565, 307, 614][act]
  return <g transform={'translate(0 ' + (horizon - 273) + ')'}>
    <path d="M0 202Q68 185 105 110L128 102 139 126 154 125 184 181 209 176 229 197 269 169 284 177 306 148 337 184 364 177 434 135 454 84 471 78 485 125 517 166 540 154 568 180 587 132 622 122Q649 75 667 76L694 154 730 136V282H0Z"
      fill="#523858" opacity=".65"/>
    <path d="M0 242Q74 199 133 212T244 213Q334 177 403 193Q505 147 557 204Q660 217 720 149V287H0Z" fill="#452941" opacity=".69"/>
    <path d="M0 220Q44 217 90 244L170 226 246 256 384 232 445 244 700 200 720 220V275H0Z" fill="#272440"/>
    <g transform={'translate(' + tower + ' 140) scale(.88)'}>
      <g transform="scale(.61)"><Eaves top/></g>
      <g transform="translate(0 43) scale(.79)"><Eaves/></g>
      <g transform="translate(0 90)"><Eaves/></g>
    </g>
    {[8, 122, 226, 406, 512, 674, 333, 597].map((x,i) =>
      <g key={x} transform={'translate(' + x + ' ' + (227 + (i * 13 % 18)) + ') scale(' + (.54 + i % 3 * .17) + ')'}>
        <Eaves/>
      </g>)}
    <path d="M0 273H720V520H0Z" fill={'url(#' + id + 'water)'}/>
    <path d="M0 272Q178 268 352 272T720 272" fill="none" stroke="#311e38" strokeWidth="6"/>
    {Array.from({ length: 36 }, (_, i) => <path key={i} d={'M' + i * 73 % 724 + ' 271v-6'}
      stroke={i % 2 ? gold : '#ff8147'} strokeWidth="5"/>)}
    <g opacity=".65">
      {[44,125,222,307,421,511,600,690].map((x, j) => <g key={j} transform={'translate(' + x + ',283)'}>
        {Array.from({ length: 13 }, (_, i) => <path key={i}
          d={'M' + (-12 + i * 19 % 23) + ' ' + (i * i + i) + 'l' + (i * 23 % 37 + 7) + ' -1'}
          stroke={i % 2 ? gold : '#ff8366'} opacity={.97 - i / 17} strokeWidth={2 + (i * j % 4)}/>)}
      </g>)}
    </g>
    {Array.from({ length: 47 }, (_, i) => <path key={i}
      d={'M' + i * 91 % 723 + ' ' + (281 + i * 53 % 224) + 'l' + (13 + i * 19 % 50) + ' 0'}
      stroke="#f2c0cc" strokeWidth="2.4" opacity=".26"/>)}
  </g>
}

function Table() {
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d="M-20 370L720 292V502H-20Z" fill="#a8513b"/>
    <path d="M0 378 720 301M0 447 720 365M87 482 720 420" stroke="#733c36"/>
    <path d="M0 369L720 294M132 408L350 385M417 436L678 405M40 460L122 450" stroke="#ffaf60" strokeWidth="3"/>
    <path d="M103 386 172 480M356 333 418 480M616 304 652 480"/>
    <path d="M160 361 355 341 412 428 200 449Z" fill="#ffcc86"/>
    <path d="M179 372 351 354 395 417 204 433Z" stroke="#ac4832" fill="#ffdf9a" strokeWidth="2"/>
    <path d="M227 372 260 422M283 366 319 418M337 360 371 411" stroke="#c58855" strokeWidth="2"/>
    <g transform="translate(137 381) rotate(-14)">
      <path d="M-72 6 -40 -26 18 -7 49 -23 64 -3 48 19 19 9 -32 31Z" fill="#db4835"/>
      <path d="M-40 -26 -2 6 -32 31 -10 4 -72 6M19 -7 64 -3 19 9" fill="#ff8753"/>
      <path d="M-72 6 -17 -20 -44 10Z" fill="#ffbf79"/>
      <circle cx="-41" cy="-4" r="4" fill="#803238"/>
    </g>
    <g transform="translate(494 329) rotate(-11)">
      <path d="M7 -103Q-64 -157 -24 -191Q54 -212 17 -159T17 -77" stroke="#b62e36" fill="none" strokeWidth="6"/>
      <path d="M-51 -60 -27 -91 30 -91 53 -62V82L-45 87Z" fill="#db8246"/>
      <path d="M-47 -62 -23 -92H29L49 -61V75L-47 79Z" fill="#ffda8d"/>
      <path d="M-34 -51H35V63H-34Z" stroke="#d68b49" strokeWidth="2" fill="#ffe3a9"/>
      <circle cy="-70" r="7" fill="#753d34"/>
      <path d="M-1 -75Q9 -88 -19 -106" fill="none" stroke="#bd3733" strokeWidth="6"/>
      <path d="M-5 -24A32 32 0 0 0 -5 40ZM-29 12Q-20 -1 -14 11L-5 6" stroke="#bb3932" fill="none" strokeWidth="5"/>
    </g>
  </g>
}

function Ferry({ id }: { id: string }) {
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d="M-12 344Q150 431 534 353T731 404V490H0Z" fill="#32253e" stroke="none" opacity=".65"/>
    <path d="M32 269Q150 322 274 294L622 281Q580 383 511 393L190 396Q100 387 32 269Z" fill="#7d3740"/>
    <path d="M57 301Q170 334 256 317L609 304Q401 342 207 345L86 338Z" fill="#e89653"/>
    <path d="M115 293 572 276 601 290 232 311Z" fill="#ad5a40"/>
    <path d="M256 298V203L299 129 490 134 548 179V284Z" fill="#844249"/>
    <path d="M272 292 276 199 308 164 346 197V294Z" fill="#ffcc73"/>
    <path d="M363 213H525V269L363 276Z" fill="#ff9d4c"/>
    <path d="M374 223H513V258L374 263Z" fill="#ffe8a6"/>
    <path d="M392 219V268M420 219V266M448 219V263M476 219V263M503 219V263M373 242H518M303 164V290"/>
    <path d="M231 214Q249 102 318 105L509 113Q576 111 582 193L351 211Q318 87 253 220Z" fill="#d98a56"/>
    <path d="M318 106Q367 127 370 205M362 108Q404 129 413 201M415 109Q456 121 463 198M466 111Q509 129 512 195M508 113Q554 128 563 193" strokeWidth="8" fill="none"/>
    <path d="M259 151Q275 116 315 116M319 116L497 121" stroke={gold} fill="none"/>
    <path d="M357 194 574 180M355 187 570 173" stroke="#ffcc85" strokeWidth="2"/>
    <path d="M385 142Q396 150 404 160M433 134Q447 138 450 163M479 126Q492 144 496 160M529 132Q537 143 541 155" stroke="#ecad72" fill="none"/>
    <path d="M237 316Q302 317 335 310L392 249 409 254 291 328 168 416 82 445 141 377Z" fill="#c47a4c"/>
    <path d="M106 431 193 376 398 255" stroke="#ffcf83"/>
    <path d="M204 335 268 297 282 316 220 362Z" fill="#fff0cf"/>
    <path d="M219 327 233 352M232 320 245 346M249 311 260 333" stroke="#af8062" strokeWidth="3"/>
    <path d="M212 333 223 356M265 304 275 321" stroke="#bf4339" strokeWidth="6"/>
    <path d="M130 291V120L201 114M166 117V156M125 146H136M108 296Q126 272 153 296" strokeWidth="6" fill="none"/>
    <PaperLight id={id} x={166} y={185} size={.61}/>
    <path d="M401 480 728 350V496Z" fill="#a05142"/>
    <path d="M443 476 722 366M640 480 723 442" stroke="#ef9e67"/>
    <path d="M600 444 591 301Q620 290 646 301L653 440Q627 455 600 444Z" fill="#784139"/>
    <ellipse cx="619" cy="300" rx="28" ry="8" fill="#db8960"/>
    <path d="M583 328Q625 346 656 322T648 354Q612 365 588 349M584 363Q613 385 656 360" stroke={ink} fill="none" strokeWidth="16"/>
    <path d="M583 328Q625 346 656 322T648 354Q612 365 588 349M584 363Q613 385 656 360" stroke="#eaa36a" fill="none" strokeWidth="9"/>
  </g>
}

function Arch({ id }: { id: string }) {
  return <g stroke={ink} strokeWidth="4.5" strokeLinejoin="round">
    <path d="M-8 -8H730V423H608C632 3 104 -9 98 423H-8Z" fill="#45263b"/>
    <path d="M0 0H727V408H647C643 -91 65 -95 61 410H0Z" fill="#684251"/>
    <path d="M0 354 108 326M6 235 137 240M67 108 190 164M179 6 256 120M315 0 321 99M449 0 415 98M563 21 493 136M669 90 531 177M721 201 581 238M721 335 601 302" fill="none" strokeWidth="7"/>
    <path d="M79 389C80 -55 628 -32 629 396" fill="none" stroke="#b66a55" strokeWidth="8"/>
    <path d="M0 396 183 387 198 407 238 416 256 436 335 451 354 483H0Z" fill="#875351"/>
    <path d="M3 400 187 394M4 430 243 427M55 463 335 462" stroke="#e29476"/>
    <g fill="#ffe3aa">
      <path d="M90 376Q130 386 175 374Q166 406 108 399ZM169 413Q201 423 238 411Q226 439 183 432Z"/>
      <ellipse cx="133" cy="376" rx="42" ry="8"/>
      <ellipse cx="204" cy="413" rx="35" ry="7"/>
    </g>
    <path d="M433 82Q509 119 514 166L518 208M533 113Q628 111 682 262Q653 169 582 185Q519 184 519 207" stroke="#e16042" strokeWidth="6" fill="none"/>
    <PaperLight id={id} x={519} y={261} size={1.08} inverted/>
    <path d="M457 335 531 335M478 344 563 344M457 356 535 356M503 365 568 365M500 383 539 383M507 410 530 410" stroke={gold} opacity=".92"/>
    <path d="M720 430 624 417 557 447 556 474 496 482H720Z" fill="#482839"/>
  </g>
}

function Supper({ id }: { id: string }) {
  return <g stroke={ink} strokeWidth="3.8" strokeLinejoin="round">
    <PaperLight id={id} x={452} y={138} size={1.25}/>
    <path d="M0 416Q290 390 737 383V489H0Z" fill="#8d443b"/>
    <path d="M0 424Q430 396 720 394M33 479Q352 452 695 451" fill="none" stroke="#e49551"/>
    <path d="M154 480Q175 433 221 442T375 450Q419 440 464 459T703 440" stroke="#eb5b42" fill="none" strokeWidth="5"/>
    <g transform="translate(404 422) rotate(12)">
      <path d="M-24 5 -12 -3 23 -3 23 29 -13 29 -24 18Z" fill="#f7c676" strokeWidth="2.5"/>
      <path d="M-13 11Q-74 39 -5 40" stroke="#e55b43" strokeWidth="4" fill="none"/>
      <circle cx="7" cy="13" r="10" fill="none" stroke="#ad3b31" strokeWidth="3"/>
    </g>
    {[308,525].map((x,i) => <g key={x} transform={'translate(' + x + ' ' + (390-i*14) + ') scale(' + (1-i*.11) + ')'}>
      <ellipse cx="10" cy="51" rx="92" ry="12" fill="#4c2734" opacity=".7" stroke="none"/>
      <path d="M-31 43 -26 54H28L33 43M-72 -4Q-65 62 12 48Q63 46 70 -4Z" fill="#ffdca0"/>
      <path d="M-69 7Q-33 34 68 7Q18 60 -61 21Z" fill="#d45d49"/>
      <ellipse cy="-4" rx="72" ry="18" fill="#fff5c8"/>
      <ellipse cy="-2" rx="58" ry="12" fill="#e0954c" strokeWidth="2"/>
      <g fill="#fff0cb" stroke="#9d593e" strokeWidth="2.3">
        <path d="M-44 -3C-44 -28 -10 -27 -13 -3Q-23 6 -44 -3ZM-17 2C-16 -24 21 -23 18 3Q-5 11 -17 2ZM18 -2Q29 -37 48 -8Q40 4 18 -2Z"/>
      </g>
      <path d="M8 -32C-19 -53 25 -73 -2 -94M-18 -38Q-32 -56 -16 -74" fill="none" stroke="#ffedca" strokeWidth="5" opacity=".67"/>
      <path d="M37 -11 93 -73M40 -8 107 -62" stroke="#7b3730" strokeWidth="7"/>
      <path d="M37 -11 93 -73M40 -8 107 -62" stroke="#f3a75c" strokeWidth="3"/>
    </g>)}
  </g>
}

export const LanternLandscape = memo(function LanternLandscape({ act }: { act: number }) {
  const id = useId().replaceAll(':', '')
  const [sky, dusk, mist, water] = colors[act]
  const moon = [218,403,390,240][act]
  return <svg viewBox="0 0 720 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" strokeLinecap="round">
    <defs>
      <linearGradient id={id + 'sky'} x2="0" y2="1">
        <stop stopColor={sky}/><stop offset=".33" stopColor={dusk}/><stop offset=".62" stopColor={mist}/>
      </linearGradient>
      <linearGradient id={id + 'water'} x2="0" y2="1">
        <stop stopColor="#e18365"/><stop offset=".29" stopColor={water}/><stop offset="1" stopColor="#19253e"/>
      </linearGradient>
      <radialGradient id={id + 'silk'}><stop stopColor="#fffba6"/><stop offset=".62" stopColor="#ffbe47"/><stop offset="1" stopColor="#e55730"/></radialGradient>
      <radialGradient id={id + 'shine'}><stop stopColor="#ffdc67" stopOpacity=".9"/><stop offset=".6" stopColor="#ff9647" stopOpacity=".35"/><stop offset="1" stopColor="#ff9333" stopOpacity="0"/></radialGradient>
    </defs>
    <path d="M0 0H720V480H0Z" fill={'url(#' + id + 'sky)'}/>
    <g transform={'translate(' + moon + ' ' + (act === 2 ? 167 : 92) + ')'}>
      <circle r="114" fill={'url(#' + id + 'shine)'}/>
      <circle r={act === 3 ? 36 : 28} fill={pale}/>
      <path d="M-134 16Q-73 17 -51 9T-19 17L56 20 -137 21ZM40 -28 125 -38 219 -33 71 -25Z" fill="#f8b997" opacity=".6"/>
    </g>
    {Array.from({ length: 55 }, (_, i) => <circle key={i} cx={i*101%722} cy={i*59%202} r={.5 + i%4*.55} fill={pale} opacity={.37+i%3*.24}/>)}
    <Harbor id={id} act={act}/>
    {act === 0 && <g>
      <path d="M-8 0Q233 121 729 1M19 480 78 -30M669 473 635 -13" stroke={ink} strokeWidth="19" fill="none"/>
      <path d="M16 480 76 -30M664 479 629 -13" stroke="#c47145" strokeWidth="6"/>
      <path d="M110 48V85M589 34V76M665 33V112" stroke={ink} strokeWidth="4"/>
      <PaperLight id={id} x={110} y={145} size={1.25}/>
      <PaperLight id={id} x={589} y={99} size={.76}/>
      <PaperLight id={id} x={664} y={147} size={.91}/>
      <Table/>
    </g>}
    {act === 1 && <Ferry id={id}/>}
    {act === 2 && <Arch id={id}/>}
    {act === 3 && <Supper id={id}/>}
  </svg>
})
