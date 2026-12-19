import { memo, useId } from 'react'

export type Place = 'gate' | 'market' | 'trail' | 'river' | 'inn' | 'terraces' | 'cliffs' | 'pool'

const skies = {
  inn: ['#da7970', '#ffdc94'], terraces: ['#82c2c7', '#fff1a6'],
  cliffs: ['#448dbe', '#cef6e6'], pool: ['#151d4c', '#926d9e'],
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
    <path d="M206 143h269M206 195h269" stroke="#c17a51" strokeWidth="3"/>
    <path d="M243 157v-8l14-10-14-11-12 11 12 10M436 157v-8l14-10-14-11-12 11 12 10" stroke="#ffcd77" strokeWidth="2"/>
    <path d="M318 93L340 67 363 93 340 119Z" fill="#ffdb8f" strokeWidth="2"/>
    <g transform="translate(340 93)">{Array.from({length:5},(_,i)=><ellipse key={i} cy="-7" rx="4.3" ry="7" fill="#b54938" stroke="none" transform={'rotate('+i*72+')'}/>)}</g>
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
    <g strokeWidth="2" stroke="#8c5145">
      {Array.from({length:6}, (_,i)=><path key={i} d={'M'+(278+26*i)+' 196L'+(100+i*95)+' 320'}/>)}
      <path d="M156 262H533M180 226H482M76 302H614" stroke="#db8a60"/>
    </g>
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
    {Array.from({length:24},(_,i)=><path key={i} stroke={i%2 ? '#fff5b8' : '#f8a245'} strokeWidth="3"
      d="M0 3V-4M-3-1H3" transform={'translate('+(i%2 ? 102+(i*i*13)%87 : 463+(i*i*11)%91)+' '+(210+(17*i)%44)+') rotate('+i*17+')'}/>)}
    <path d="M334 138Q392 154 458 125M104 130Q191 143 227 137" stroke="#fff8d7" strokeWidth="6" opacity=".45"/>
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
    {Array.from({length:19},(_,i)=>{
      const x=16+36*i
      const y=105+(x-340)**2*.000666
      return <g key={x} strokeWidth="2.8"><path d={'M'+x+' '+y+'v32'} stroke="#693138"/>
        <path d={'M'+(x+1.5)+' '+y+'v27'} stroke="#ea9158"/>
        <circle cx={x} cy={y} r="3.8" fill="#ffd472"/></g>
    })}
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

type Palette = { sea: string; sky: string; rock: string; leaf: string; gold: string }
const distant = {
  inn: ['#ffe6a0', '#cd7454', '#795066', '#526879', '#334455', '#d0bf61', '#476963'],
  terraces: ['#fff3b0', '#83bbae', '#395e5d', '#80ad83', '#316f68', '#f9cf63', '#798f49'],
  cliffs: ['#96f3df', '#35a4a5', '#206482', '#678799', '#2d5061', '#a8cb6f', '#25746e'],
  pool: ['#73d2ca', '#398eaa', '#243762', '#395577', '#202c50', '#51af9a', '#25616b'],
}

function Depth({ place, children }: { place: keyof typeof distant; children: (p: Palette) => React.ReactNode }) {
  const id = useId()
  const c = distant[place]
  const fill = (k: string) => 'url(#' + id + '-' + k + ')'
  const p = { sea: fill('sea'), sky: fill('sky'), rock: fill('rock'), leaf: fill('leaf'), gold: fill('gold') }
  return <>
    <defs>
      <linearGradient id={id+'-sea'} x2=".08" y2="1"><stop stopColor={c[0]}/><stop offset=".39" stopColor={c[1]}/><stop offset="1" stopColor={c[2]}/></linearGradient>
      <linearGradient id={id+'-rock'} x1=".2" x2=".7" y2=".8"><stop stopColor={c[3]}/><stop offset="1" stopColor={c[4]}/></linearGradient>
      <linearGradient id={id+'-leaf'} x2=".29" y2=".88"><stop stopColor={c[5]}/><stop offset=".61" stopColor={c[6]}/><stop offset="1" stopColor={c[4]}/></linearGradient>
      <linearGradient id={id+'-gold'} x2="0" y2="1"><stop stopColor="#fff7c1"/><stop offset=".43" stopColor="#efbb69"/><stop offset="1" stopColor="#ae5550"/></linearGradient>
      <radialGradient id={id+'-sky'}><stop stopColor="#fffce1" stopOpacity=".93"/><stop offset=".29" stopColor="#ffeaa7" stopOpacity=".6"/><stop offset="1" stopColor="#fff7c3" stopOpacity="0"/></radialGradient>
    </defs>
    <g stroke="none">
      <circle cx="422" cy="72" r="108" fill={p.sky}/>
      <path d="M0 198V82L34 73 66 104 104 96 181 137 203 133 216 107 228 107 247 81 265 108 284 119 308 105 354 141 383 124 421 149 462 102 483 118 515 98 548 121 611 54 636 90 658 98 680 84V198Z" fill={c[3]} opacity=".36"/>
      <path d="M-4 200V132Q33 111 72 140L136 94 159 138 174 142 186 136 216 158 264 117 274 118 320 79 359 145 389 160 472 127 506 152 546 81 568 134 601 115 617 148 685 95V200Z" fill={c[3]} opacity=".66"/>
      <path d="M223 115L248 84 241 110 261 126 238 115 226 130 229 115ZM293 112L320 80 310 121 298 125 295 141 281 136 287 121ZM466 104L483 119 475 134 464 129 458 136Z" fill={c[0]} opacity=".28"/>
      <path d="M0 170Q93 147 179 172L220 156 283 178 306 147 323 156 344 146 370 168 431 176 556 120 614 149 680 133V205H0Z" fill={c[4]} opacity=".66"/>
      <path d="M0 147q48-9 100 1t130 1l-122 6-107-4ZM406 133q55-7 80 0l72 1-42 4h-42Z" fill={place === 'pool' ? '#9cb5dc' : '#fff6da'} opacity=".54"/>
      <path d="M0 184H680V320H0Z" fill={p.sea}/>
      <g fill={place === 'pool' ? '#a5fff7' : '#fff6d8'} opacity=".46">
        {Array.from({length:53},(_,i) => <ellipse key={i} cx={i*83%679} cy={187+i*47%131} rx={3+i*3%16} ry={.55+i%3*.37}/>)}
        {Array.from({length:19},(_,i) => <ellipse key={i} cx={421+Math.sin(i*12)*i*1.8} cy={187+i*5.6} rx={5+(32-i)*(.42+Math.sin(i*3.7)*.32)} ry={1.46}/>)}
      </g>
    </g>
    {children(p)}
  </>
}

function Pavilion({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={'translate('+x+' '+y+') scale('+scale+')'} stroke="#613d3c" strokeWidth="2.2">
    <path d="M-40-36H40V0H-40Z" fill="#f0a558"/>
    <path d="M-33-31H33V-7H-33Z" fill="#ffedaa"/>
    <path d="M-32-19H32M-19-30V-8M19-30V-8M0-32V-2" stroke="#ae5041" strokeWidth="3"/>
    <path d="M-35-40V0M35-40V0M-10-36V0M10-36V0M-48-2H48" stroke="#8d4137" strokeWidth="5"/>
    <path d="M-59-51Q-37-42-5-68L0-78 6-68Q35-43 59-51L40-34H-40Z" fill="#344957"/>
    <path d="M-57-51Q-29-37 0-69 23-41 56-51M-41-36H41" stroke="#e9a769" strokeWidth="3.4"/>
    <path d="M-3-62L-19-41M5-59L21-41M0-59V-41" stroke="#627782" strokeWidth="3"/>
    <circle cy="-76" r="4" fill="#ffc666"/>
    <Lantern x={48} y={-39} size={.46}/><Lantern x={-48} y={-39} size={.46}/>
  </g>
}

function FanTree({ x, y, size, autumn = false }: { x: number; y: number; size: number; autumn?: boolean }) {
  return <g transform={'translate('+x+' '+y+') scale('+size+')'} strokeWidth="1.6">
    <path d="M-6 1Q8-36-4-90L8-74 8-32 37-58 25-36 9-18 8 1ZM0-32L-30-55-7-43Z" fill="#795048"/>
    {[[2,-78,1],[-25,-59,.88],[24,-52,.74],[-1,-43,.68]].map(([a,b,s],i)=>
      <g key={i} transform={'translate('+a+' '+b+') scale('+s+')'}>
        <path d="M-38 2Q-40-11-22-12C-25-23-10-26-4-20 5-33 26-25 25-13Q45-15 43 1 27 14-15 10Z" fill={autumn ? '#d97139' : '#307266'} stroke={autumn ? '#a04f33' : '#234e4d'}/>
        <path d="M-37-2Q-38-11-20-12C-22-22-10-25-4-19 7-31 25-24 24-13Q40-14 41-4L32-5 29 0 13-5 5 2-13-2-26 1Z" fill={autumn ? '#ffb642' : '#6fab69'} stroke="none"/>
        <path d="M-15-14Q-10-20-5-16M3-19Q12-25 17-18M25-9L30-8" stroke={autumn ? '#ffec92' : '#bfdb81'} strokeWidth="3"/>
      </g>)}
  </g>
}

function Inn() {
  return <Depth place="inn">{p => <>
    <g strokeWidth="1.6">
      <path d="M0 133Q98 127 138 158L232 156 271 181 312 187 112 200 0 204ZM488 187L518 161 572 139 606 141 680 114V202Z" fill={p.leaf}/>
      <path d="M477 181Q523 181 562 191L480 191Z" fill="#fbe6a8"/>
      <path d="M494 169Q538 135 575 129Q601 121 642 124L645 165 590 155 547 165Z" fill={p.rock}/>
      <Pavilion x={544} y={150} scale={.61}/><Pavilion x={594} y={135} scale={.88}/>
      <FanTree x={537} y={178} size={.47} autumn/><FanTree x={655} y={171} size={1.21} autumn/>
      <path d="M112-28C64 36 62 54 36 70L-5 70V303L102 287Q65 208 99 137Q124 75 228 30L207 24 91 70 144-12Z" fill="#704044" strokeWidth="4"/>
      <path d="M119-11Q38 100 34 214M99 64Q64 114 75 182M95 100Q151 52 204 40" stroke="#ac6651" strokeWidth="7"/>
      <path d="M81-5H216V16H81ZM93 16H122V168H93ZM79 164H139V178H79Z" fill="#aa4b38" strokeWidth="3"/>
      <path d="M103 18V161M83 166H133" stroke="#f39258" strokeWidth="5"/>
      <path d="M82 176H133V268H82Z" fill="#794237"/>
      <path d="M91 179V267M123 177V267" stroke="#da8457" strokeWidth="5"/>
      <path d="M-4 0H237L209 12 177 16 160 34H89L55 17H-4Z" fill="#324958" strokeWidth="3"/>
      <path d="M60 9L88 18H169L204 5M95 25H153" stroke="#f2c36e" strokeWidth="4"/>
      <path d="M209 9V51M210 100V141M152 28V61" strokeWidth="2"/>
      <Lantern x={209} y={43} size={1.08}/><Lantern x={152} y={58} size={.63}/>
      <path d="M627-4Q536 6 509 52L459 72 487 51 473 42 515 33 544-5Z" fill="#693e40"/>
      <FanTree x={626} y={104} size={1.26} autumn/>
      <path d="M0 266H680V321H0Z" fill="#ac5c3f"/>
      {[245,164,69,-23,380,502,601,705].map(x=><path key={x} d={'M'+x+' 264l'+(x-310)*.23+' 57'} stroke="#6f3930"/>)}
      <path d="M0 273H680M0 294H680" stroke="#dd8552" strokeWidth="4"/>
      <path d="M0 202H680V213H0ZM0 246H680V257H0Z" fill="#994031" strokeWidth="3"/>
      {Array.from({length:12},(_,i)=><path key={i} d={'M'+(39+i*56)+' 214v31'} stroke="#813731" strokeWidth="6"/>)}
      {[24,182,474,654].map(x=><g key={x} transform={'translate('+x+' 0)'}>
        <path d="M-8 274V190H8V274Z" fill="#a94e36" strokeWidth="2.7"/>
        <path d="M-3 267V196" stroke="#ee8152" strokeWidth="3.5"/>
        <path d="M-13 194V186L0 172 13 186V194Z" fill={p.gold}/>
        <path d="M-12 186H12" stroke="#fff1b9"/>
      </g>)}
      <path d="M0 204H680M0 247H680" stroke="#ffb76d" strokeWidth="2"/>
      <circle cx="205" cy="73" r="73" fill={p.sky} opacity=".37" stroke="none"/>
    </g>
  </>}</Depth>
}

function RiceTerraces() {
  return <Depth place="terraces">{p => <>
    <g stroke="#4e7156" strokeWidth="1.8">
      <path d="M0 118C86 160 128 75 206 142Q282 177 319 180L336 207H0ZM397 181Q511 126 579 129L627 103 680 107V224Z" fill={p.leaf}/>
      <path d="M34 135Q116 44 207 142L210 160Q100 134 34 135Z" fill={p.leaf}/>
      <Pavilion x={143} y={121} scale={.63}/><Pavilion x={102} y={106} scale={.81}/>
      <FanTree x={59} y={144} size={.92}/><FanTree x={196} y={149} size={.61} autumn/>
      <FanTree x={568} y={139} size={.67} autumn/><FanTree x={616} y={136} size={1.17}/>
      <path d="M0 199Q241 160 358 189T680 154V321H0Z" fill={p.leaf}/>
      {Array.from({length:5},(_,i) => <g key={i} transform={'translate(0 '+(i*28)+')'}>
        <path d="M-10 124Q27 140 138 146C277 151 244 185 334 194Q126 199-10 165Z" fill="#a8783f"/>
        <path d="M-10 124Q27 140 138 146C277 151 244 185 334 194C188 187 199 165 133 162Q46 160-10 156Z" fill={i===2 ? '#a6cdc0' : i%2 ? '#f7b947' : '#d8ca4e'}/>
        <path d="M-10 130Q27 146 132 152C251 153 224 180 304 190" stroke="#fff29d" strokeWidth="3"/>
        <path d="M685 123Q644 146 553 151C464 154 434 194 310 199Q401 221 596 182L688 159Z" fill="#785331"/>
        <path d="M685 123Q644 146 553 151C464 154 434 194 310 199Q440 203 543 171Q655 161 688 148Z" fill={i===1 ? '#b5e6da' : i%2 ? '#eee16b' : '#e8ae42'}/>
        <path d="M684 129Q635 154 559 156C463 159 447 192 342 198" stroke="#fff1a0" strokeWidth="3.6"/>
        <path d="M41 151L180 158M501 170L615 156" stroke="#987039" strokeDasharray="1 8" strokeWidth="3"/>
      </g>)}
      <g transform="translate(480 179)" stroke="#754433">
        <circle r="33" fill="none" strokeWidth="5"/><circle r="26" stroke="#e69945" strokeWidth="3"/>
        {Array.from({length:12},(_,i)=><path key={i} d="M0 0V-36l7 1" transform={'rotate('+i*30+')'} strokeWidth="2.3"/>)}
        <path d="M-13 34L0-2 13 34" stroke="#905339" strokeWidth="6"/><circle r="5" fill="#f8c66b"/>
      </g>
      <path d="M0 254Q140 285 250 274C390 251 423 335 690 244V326H-6Z" fill={p.leaf}/>
      {Array.from({length:29},(_,i)=><g key={i} transform={'translate('+(i%2 ? 17+i*7 : 671-i*7)+' '+(326-i%5*6)+') rotate('+(i%2 ? -18 : 12)+') scale('+(1-i%3*.12)+')'}>
        <path d="M0 0Q-8-70 25-72M0-12Q12-45 29-44Q6-18 0-12M-2-27Q-23-63-21-57L1-6" fill="#98b844" strokeWidth="2"/>
        <path d="M7-62Q34-83 33-48" stroke="#fab942" strokeWidth="8" strokeDasharray="3 4"/>
        <path d="M8-64Q34-82 34-50" stroke="#ffed94" strokeWidth="2"/>
      </g>)}
    </g>
  </>}</Depth>
}

function SeaCliffs() {
  return <Depth place="cliffs">{p => <>
    <g stroke="#33505a" strokeWidth="2">
      {[[32,218,1.12],[114,195,.63],[192,193,.37],[241,192,.72],[506,191,.47],[596,198,1.39],[645,229,.8]].map(([x,y,z],i) =>
        <g key={x} transform={'translate('+x+' '+y+') scale('+(i%2 ? -z : z)+' '+z+') skewX('+(i*13%19-7)+')'}>
          <path d="M-52 0L-28-47-26-87-16-89-15-119 3-130 14-127 16-110 23-102 31-34 47-24 58 0Z" fill={p.rock}/>
          <path d="M-51-1L-27-48-24-86-15-89-14-118 3-129 8-111-6-78-5-55-17-28-21-7Z" fill="#9fb8a7" stroke="none"/>
          <path d="M-17-79L-25-31-35-13M-7-110L0-121" stroke="#dae1b5" strokeWidth="3"/>
          <path d="M13-100L8-59 4-52 10-17 13-36 23-46 16-81Z" fill="#304658" stroke="none"/>
          <path d="M-16-118L-20-125 0-137 20-128 14-120-1-122ZM-39-51L-26-59-4-60 6-53-16-53Z" fill={p.leaf}/>
          <path d="M-63 1L-28-4-4-2 28-5 64 1Q0 5-63 1Z" fill="#e3fff9" stroke="none"/>
        </g>)}
      <path d="M-6 253Q59 206 119 221T221 261L208 301H-6ZM480 299L552 222 631 193 700 198V320H480Z" fill={p.rock}/>
      <path d="M0 258Q110 219 166 262T377 263Q523 255 602 222T682 213" stroke="#bdfff2" opacity=".87" strokeWidth="7"/>
      <path d="M9 206Q68 200 91 206T176 196M505 197l23-4 23 5 43-1M168 211L195 210M11 214l82 2" stroke="#dbfff5" strokeWidth="3" opacity=".9"/>
      <path d="M159 239Q177 217 194 241L172 246ZM611 302L624 278 650 283 674 303Z" fill={p.rock}/>
      <path d="M160 241l19-3 10 4M637 283l-12 17" stroke="#c7c49a"/>
      <path d="M438 211L460 218 497 207 488 221 466 225 447 222Z" fill="#864939"/>
      <path d="M467 217V156M463 166L480 172" stroke="#674544"/>
      <path d="M463 165Q438 192 441 210L463 207ZM471 176Q488 191 488 205L471 207Z" fill="#fff5d5" stroke="#b98257"/>
      <path d="M468 156L486 161 468 165Z" fill="#ff7550" stroke="none"/>
      <path d="M-5 251L69 239 124 276 196 272 291 306 395 290 492 295 546 256 680 231V324H-5Z" fill={p.rock} strokeWidth="4"/>
      <path d="M-10 244L69 232 139 263 209 270 268 291 432 281 507 278 548 250 684 218V256L601 257 469 312 155 307 90 272 0 278Z" fill={p.leaf}/>
      <path d="M118 282L186 295 138 328M488 320L529 295 608 277M12 288L55 276" stroke="#879e89" strokeWidth="5"/>
      <FanTree x={70} y={250} size={.95}/><FanTree x={650} y={248} size={.84}/>
      {Array.from({length:22}, (_,i)=><path key={i} transform={'translate('+(i%2?i*9:677-i*8)+' '+(263+i*7%26)+') rotate('+(i*13)+')'}
        d="M0 0Q-17-8-8-13L-1-4C2-22 14-7 3-1Q13 6 6 10Z" fill={i%3 ? '#fff0af' : '#fd9877'} stroke="#876753" strokeWidth="1.3"/>)}
    </g>
  </>}</Depth>
}

function MoonPool() {
  return <Depth place="pool">{p => <>
    <g stroke="#293654" strokeWidth="2.2">
      <circle cx="422" cy="72" r="31" fill="#fff9d4" stroke="#f6ecbe"/>
      <path d="M415 52q-8-3-9 7t-6 16q14 11 18 3l7-15ZM429 78q12-10 15 2l-8 6Z" fill="#ffe7ac" stroke="none" opacity=".56"/>
      {Array.from({length:47},(_,i)=><circle key={i} cx={Math.abs(Math.sin(i*77.31)*78613)%680} cy={Math.abs(Math.cos(i*16.18)*67043)%127} r={.6+i%4*.31} fill="#fff4cc" stroke="none"/>)}
      <path d="M-12 76L82 147 139 157 176 186 50 199-12 190ZM498 184L530 128 575 112 684 69V210Z" fill={p.rock}/>
      <path d="M520 146L527 123 543 120 554 110 601 122 610 144Z" fill={p.leaf}/>
      <path d="M519 123H607L602 131H528Z" fill="#66404a"/>
      <Pavilion x={560} y={124} scale={.72}/>
      <path d="M411 187L439 186M386 193L465 194M402 201L444 202" stroke="#ffe8a4" opacity=".74" strokeWidth="3.6"/>
      <path d="M0 189Q116 190 172 209T313 224L346 243C220 276 115 196 0 209ZM680 174Q620 200 566 192T481 207L430 223Q572 205 680 220Z" fill="#b8d1ba" opacity=".93"/>
      <path d="M682 206Q556 202 456 229C346 261 257 222 207 222Q74 217-5 193L-4 207Q59 239 178 239C261 240 286 282 415 268Q569 225 680 227Z" fill={p.rock}/>
      <path d="M680 207C526 220 552 192 448 220S303 250 251 230C196 209 80 226 0 189" stroke="#9aeddc" strokeWidth="5"/>
      <path d="M0 246C115 209 207 249 268 266S405 293 505 250Q598 210 680 255V321H0Z" fill={p.sea}/>
      <path d="M0 241Q95 209 239 262C350 303 421 284 491 252Q574 212 680 250" stroke="#b5fff8" strokeWidth="5"/>
      <path d="M36-10Q119 79 241 49L174 60 222 83 139 60 6 35Z" fill="#302e47"/>
      <g stroke="#34626c" strokeWidth="3">
        {Array.from({length:18},(_,i) => <g key={i} transform={'translate('+(5+11*i)+' '+(17+i*1.83)+') scale(1 '+(.23+i*13%9*.091)+')'}>
          <path d="M0 0Q21 80-4 164"/>
          {Array.from({length:7},(_,j) => <path key={j} d={j%2 ? 'M0-5Q-18 7-8 21Z' : 'M0-6Q19 5 6 19Z'} stroke="none"
            fill={i%2 ? '#2c6561' : '#438678'} transform={'translate('+(Math.sin(j*.5)*9)+' '+(31+j*19)+')'}/>)}
        </g>)}
      </g>
      <path d="M-8 290Q68 267 148 305T346 324Q530 277 687 285V331H-8Z" fill="#233653"/>
      {[[45,283,1.18],[86,303,.77],[164,256,.81],[199,302,1.01],[531,265,.72],[599,296,1.24],[658,264,.8]].map(([x,y,s],i)=>
        <g key={i} transform={'translate('+x+' '+y+') scale('+s+')'}>
          <path d="M-50 6Q-62-15-6-9L7 2 14-10C57-11 75 15 16 17Q-31 23-50 6Z" fill={p.leaf}/>
          <path d="M-38 2L-8 5-24 11M8 8L42 4" stroke="#86c697" strokeWidth="1.8"/>
          <ellipse cy="-21" rx="57" ry="40" fill={p.sky} opacity=".54" stroke="none"/>
          <path d="M0-2Q-36-5-35-29L-16-23-16-39 0-25 19-40 18-22 38-28Q28-1 0-2Z" fill="#ed8ea3" stroke="#793e5b"/>
          <path d="M-4-8Q-25-32 1-49Q23-22 3-8M0-5Q-23-7-27-27Q-11-27 0-12 13-28 28-27Q23-6 0-5Z" fill="#ffe2d9" stroke="#ac6276"/>
          <ellipse cy="-13" rx="9" ry="4" fill="#ffd176" stroke="#c87753"/>
        </g>)}
    </g>
  </>}</Depth>
}

const scenes = { inn: Inn, terraces: RiceTerraces, cliffs: SeaCliffs, pool: MoonPool, gate: Gate, market: Market, trail: Trail, river: RiverFair }

export const TripScene = memo(function TripScene({ place }: { place: Place }) {
  const id = useId()
  const Scene = scenes[place]
  return <svg className="trip-scene" viewBox="0 0 680 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
    stroke="#6e3b35" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={skies[place][0]}/><stop offset="1" stopColor={skies[place][1]}/>
    </linearGradient></defs>
    <path fill={`url(#${id})`} stroke="none" d="M0 0H680V320H0Z"/>
    {place !== 'pool' && <circle cx="422" cy="72" r="33" fill="#fff4ba" stroke="none"/>}
    <path d="M110 44h68m-20 11h52M551 61h90m-74 10h30" stroke="#fff7ce" opacity=".65" strokeWidth="6"/>
    <Scene/>
    <defs>
      <linearGradient id={id+'-glaze'} x1=".15" x2=".82" y2="1">
        <stop stopColor="#ffebae" stopOpacity=".18"/><stop offset=".49" stopColor="#ffe7a5" stopOpacity="0"/>
        <stop offset="1" stopColor="#311335" stopOpacity=".21"/>
      </linearGradient>
      <radialGradient id={id+'-rim'} r=".73">
        <stop offset=".67" stopColor="#482239" stopOpacity="0"/><stop offset="1" stopColor="#351b32" stopOpacity=".29"/>
      </radialGradient>
    </defs>
    <path d="M0 0H680V320H0Z" fill={'url(#'+id+'-glaze)'} stroke="none"/>
    <path d="M0 0H680V320H0Z" fill={'url(#'+id+'-rim)'} stroke="none"/>
  </svg>
})
