/** Static artwork. The Vite plugin builds each scene once, with no runtime SVG generation. */
import { panoramas, type Panorama } from '../panoramas.ts'

const wood = {
  bamboo: ['#442d28','#774732','#b67843','#e4ba72','#ffdf95','#89934c','#4c7350','#255955'],
  harbor: ['#371e2c','#6a2d2a','#a7492e','#d96d38','#ffb857','#f39d44','#aa3037','#5b2231'],
  snow_lodge: ['#39252c','#643b32','#975739','#ca8654','#f8c778','#886441','#76503b','#402533'],
}

function repeat(n: number, fn: (i: number) => string) {
  return Array.from({length: n}, (_, i) => fn(i)).join('')
}

const round = (v: number) => Math.round(v * 10) / 10
const use = (id: string, x: number, y: number, scale = 1, turn = 0) =>
  `<use href="#${id}" transform="translate(${round(x)} ${round(y)}) rotate(${turn}) scale(${round(scale)})"/>`

function ramp(id: string, colors: string[], horizontal = false, radial = false) {
  const tag = radial ? 'radialGradient' : 'linearGradient'
  return `<${tag} id="${id}" ${radial ? '' : horizontal ? 'x2="1" y2=".03"' : 'x2=".03" y2="1"'}>
    ${colors.map((c,i) => `<stop offset="${i/(colors.length-1)}" stop-color="${c.slice(0,7)}" stop-opacity="${c.length===9?round(parseInt(c.slice(7),16)/255):1}"/>`).join('')}
  </${tag}>`
}

function palette(scene: Panorama) {
  const [black,um,mid,tan,gilt,bright,base,deep] = wood[scene]
  return `
    ${ramp('wall',[black,um,mid,um,black], true)}
    ${ramp('oak',[black,um,mid,tan,mid,um,black], true)}
    ${ramp('trim',[gilt,tan,mid,um,black])}
    ${ramp('column',[deep,base,bright,base,deep], true)}
    ${ramp('floor',[um,mid,tan,mid,um])}
    ${ramp('brass',['#914623','#efa54b','#ffe7a7','#e5973e','#b4612a','#ffcd64'],true)}
    ${ramp('paper',['#fffec3','#fff09b','#ffc065','#e3803c','#a9432b'],false,true)}
    ${ramp('lamp',['#fff6b1','#ffb5489c','#fa7e372b','#ff791100'],false,true)}
    ${ramp('light',['#fffad5','#ffd98eaa','#ffa56200'],false,true)}
    ${ramp('shade',['#291024b3','#29162a70','#2d101d00'],false,true)}
    ${ramp('edge',['#280d2200','#3b1a1d00','#230b1851','#190e2288'],false,true)}
    ${ramp('satin',['#872939','#eb6751','#ffb471','#b33b33','#6d262f'],true)}
    ${ramp('mist',['#fce2bd00','#ffefc8c0','#f0eedbc6','#fff5d100'])}
    ${ramp('jade',['#b4d481','#569581','#2b6456','#173a3b'])}
    ${ramp('haze',['#80c4d4','#d6e2c0','#fff0c8','#fab983'])}
    ${ramp('crane',['#fbdf99','#b98855','#763829'])}
    ${ramp('snow',['#fffff0','#c6e5f9','#8caec6','#6685a7'])}
    ${ramp('porcelain',['#34535b','#a5d7c5','#fffecc','#76aa9a','#244956'],true)}
    ${ramp('seam',['#160f16f5','#21131b49','#2a111c00'])}
    <pattern id="grain" patternUnits="userSpaceOnUse" width="313" height="119">
      <g stroke="#ffd197" stroke-width="1.15" fill="none" opacity=".62">
      <path d="M0 10Q32 15 78 11T188 13T313 10M0 31Q187 23 238 34T313 31M0 36Q184 29 225 37T313 36M0 67Q47 65 62 60C124 42 135 69 195 70Q283 74 313 67M0 98Q100 103 198 94T313 98"/>
      <path d="M34 69Q73 63 98 66Q114 70 97 71T68 69M130 40H217M14 92L63 95M193 77L275 75"/>
      </g>
      <path d="M0 18Q80 21 123 17T313 18M0 47Q67 50 88 46T313 47M0 79Q52 76 74 82Q87 87 102 79Q112 73 180 80T313 79M0 111Q128 115 226 108T313 111" fill="none" stroke="#491b20" stroke-width="1.4"/>
      <path d="M66 66Q83 56 108 65Q117 73 89 72Q79 72 66 66M163 20L212 19M4 99H34" fill="none" stroke="#57202b" stroke-width="1.1"/>
    </pattern>
    <pattern id="oakboards" href="#grain" patternTransform="matrix(1.41 .009 .4 .78 44 -22)"/>
    <pattern id="endgrain" href="#grain" patternTransform="rotate(90)"/>
    <pattern id="weave" patternUnits="userSpaceOnUse" width="64" height="42">
      <path fill="none" stroke="#ffe59e" stroke-width="1.3" d="M0 0L32 21L64 0M0 42L32 21L64 42M0 32L18 21L0 10M64 32L46 21L64 10M17 0L32 10L47 0M17 42L32 32L47 42"/>
      <path d="M28 21L32 17L36 21L32 25Z" fill="#ffe0a1"/>
    </pattern>
    <pattern id="flecks" patternUnits="userSpaceOnUse" width="177" height="113">
      ${repeat(120,i=>`<circle cx="${i*173%177}" cy="${i*i*7%113}" r="${.45+i%9*.16}" fill="${i%2?'#ffebac':'#181222'}"/>`)}
    </pattern>
    <g id="blossom" stroke="#8a3a32" stroke-width="1.4">
      ${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0C-18-11-9-24 0-19C11-23 17-9 0 0Z" fill="url(#satin)"/>`)}
      <circle r="5" fill="#ffe592"/>
      <path stroke="#ffe59f" d="M0 0V-10M0 0L-9-4M0 0L8-5M0 0L7 7M0 0L-7 7"/>
    </g>
    <g id="tie">
      <path stroke="#5f2f24" stroke-width="1.6" fill="url(#satin)" d="M-5-4H5L11 46L5 42L2 51L-2 42L-9 47Z"/>
      <path stroke="#ffd47a" stroke-width="1.7" fill="none" d="M-3 7L-5 40M1 6L1 42M4 8L8 40"/>
      <ellipse rx="11" ry="8" fill="url(#brass)" stroke="#673421" stroke-width="2"/>
    </g>
    <g id="carving">
      <path fill="none" d="M-98 0H-62L-46-14H-19L0 3L19-14H46L62 0H98M-50 0L-38-10L-27 0L-37 8L-42 3M50 0L38-10L27 0L37 8L42 3M-21 0L0 15L21 0" stroke="#ffdb86" stroke-width="2.5"/>
      <path d="M-7-8L0-15L7-8L0-2Z" fill="url(#brass)"/>
    </g>
    <g id="brace">
      <path d="M0 0H134Q125 19 109 15L82 37L72 32L43 59L48 70L15 102Q19 124 0 128Z" fill="url(#trim)" stroke="#4b2829" stroke-width="4"/>
      <path d="M7 6H110L96 20H73L60 31L51 22L29 45L37 53L14 79L7 102ZM17 16V38L39 16ZM50 16L56 12L62 16L56 21Z" fill="none" stroke="url(#brass)" stroke-width="3.2"/>
    </g>
    <g id="lantern">
      <ellipse rx="174" ry="194" fill="url(#lamp)" opacity=".8"/>
      <path d="M0-221V-56M0 58V105" stroke="#552830" stroke-width="5"/>
      <path d="M-23-68H23L28-53H-28ZM-30 53H30L22 67H-22Z" fill="url(#brass)" stroke="#633426" stroke-width="3"/>
      <path d="M-26-56Q-78 0-26 56H26Q78 0 26-56Z" fill="${scene==='harbor'?'url(#satin)':'url(#paper)'}" stroke="#743829" stroke-width="3"/>
      <ellipse rx="47" ry="56" fill="url(#light)" opacity="${scene==='harbor'?'.75':'.45'}"/>
      <g fill="none" stroke="#a45329" stroke-width="1.5" opacity=".62">
        <path d="M-22-56Q-61 0-22 56M-12-56Q-31 0-12 56M22-56Q61 0 22 56M12-56Q31 0 12 56"/>
        ${repeat(7,i=>`<path d="M-${50-2*(i-3)**2} ${(i-3)*15}Q0 ${(i-3)*12} ${50-2*(i-3)**2} ${(i-3)*15}"/>`)}
      </g>
      <path d="M-32 46Q-14 20-11-10L-18-34M-14 13L7-7L23-11M-15 23L-27 8" fill="none" stroke="#ac552b" stroke-width="2.6"/>
      ${use('blossom',8,-8,.6)}${use('blossom',-18,-24,.5)}${use('blossom',-27,11,.38)}
      <circle cy="77" r="9" fill="url(#porcelain)" stroke="#753727" stroke-width="2"/>
      ${use('tie',0,94,.8)}
    </g>`
}

function floor(scene: Panorama) {
  const [black, , , , gilt] = wood[scene]
  const lines = [602,621,644,671,705,749,802,865,941]
  return `<rect y="602" width="1672" height="339" fill="url(#floor)"/>
    ${repeat(8,i=>{
      const y=lines[i], h=lines[i+1]-y
      return `<rect x="0" y="${y}" width="1672" height="${h}" fill="${i%2?black:gilt}" opacity="${i%2?.085:.055}"/>
        <path d="M0 ${y}H1672" stroke="${black}" stroke-width="${1.5+i*.14}" opacity=".76"/>
        <path d="M0 ${y+2}H1672" stroke="${gilt}" stroke-width="${.7+i*.11}" opacity=".65"/>
        ${repeat(6,j=>{
           const x=(j-2.5+(i%2)*.45)*((y-360)*.82)+836
           const x2=(x-836)*(y+h-360)/(y-360)+836
           return `<path d="M${round(x)} ${y}L${round(x2)} ${y+h}" stroke="${black}" stroke-width="2.4" opacity=".58"/>`
         })}`
    })}
    <rect y="602" width="1672" height="339" fill="url(#oakboards)" opacity=".31"/>
    ${repeat(17,i=>`<g transform="translate(${128+(i*593+i*i*11)%1389} ${630+(i*157)%282}) scale(${round(.7+(i%5)*.26)} ${round(.55+(i%4)*.2)})">
      <path d="M-90-3Q-34-3-24-8Q-8-15 14-8T78-4M-58 4Q-31 4-16 9T14 9Q38 3 119 4M-24 3Q-15-5 2-3T25 3Q1 10-24 3Z" fill="none" stroke="#491e2a" stroke-width="1.6" opacity=".24"/>
      <path d="M-64 6Q-36 6-19 12Q-7 18 12 11T84 7M-105-9Q-53-9-22-12" fill="none" stroke="#ffd490" opacity=".46"/>
    </g>`)}
    <ellipse cx="${scene==='snow_lodge'?1348:682}" cy="663" rx="315" ry="92" fill="url(#lamp)" opacity="${scene==='snow_lodge'?.41:.12}"/>
    <rect y="602" width="1672" height="58" fill="url(#seam)" opacity=".84"/>
    <path d="M460 614L102 941H123L474 615ZM798 613L672 941H735L823 613ZM1156 613L1421 941H1465L1173 613Z" fill="#321e29" opacity=".069"/>
    <ellipse cx="835" cy="728" rx="783" ry="138" fill="url(#light)" opacity=".22"/>
    ${repeat(7,i=>`<path d="M${380+i*133} 610l${(i-3)*93} 281h122l${(3-i)*93-25}-281Z" fill="#ffe4a6" opacity=".043"/>`)}
    <path d="M0 602L340 603L185 941H0ZM1672 602H1332L1487 941H1672Z" fill="#271221" opacity=".17"/>
    <path d="M0 602L284 602L80 941M1672 602H1388L1592 941" fill="none" stroke="#ffcf83" stroke-width="3" opacity=".36"/>`
}

function interior(scene: Panorama) {
  const [black, um, , , gilt] = wood[scene]
  return `
    <path d="M0 0H1672V605H0Z" fill="url(#wall)"/>
    <rect width="1672" height="601" fill="url(#endgrain)" opacity=".35"/>
    <rect width="1672" height="597" fill="url(#weave)" opacity=".12"/>
    ${repeat(13,i=>`<g transform="translate(${i*134-34} 0)">
      <path d="M0 0V565M4 0V565" stroke="${black}" stroke-width="3" opacity=".64"/>
      <path d="M7 0V565" stroke="${gilt}" stroke-width="2" opacity=".46"/>
    </g>`)}
    <rect x="21" y="517" width="1630" height="85" fill="url(#trim)" stroke="${black}" stroke-width="5"/>
    ${repeat(8,i=>`<g transform="translate(${106+208*i} 562)">
      <rect x="-98" y="-26" width="196" height="49" rx="7" fill="url(#column)" stroke="${um}" stroke-width="4"/>
      <rect x="-90" y="-20" width="180" height="36" rx="5" fill="none" stroke="${gilt}" stroke-width="1.6" opacity=".65"/>
      ${use('carving',0,0,.71)}
    </g>`)}
    <path fill="url(#trim)" stroke="${black}" stroke-width="3" d="M0 513H1672V530H0ZM0 587H1672V602H0Z"/>
    <path d="M0 519H1672M0 590H1672" stroke="${gilt}" stroke-width="2"/>
    ${[0,1].map(i=>`<g transform="translate(${i*1672} 0) scale(${i?-1:1} 1)">
      <path d="M0 0H215L195 602L0 839Z" fill="url(#wall)" stroke="${black}" stroke-width="6"/>
      <path d="M0 0H215L195 602L0 839Z" fill="url(#endgrain)" opacity=".55"/>
      <path d="M0 30L194 94V133L0 98ZM0 676L194 511V536L0 704ZM0 800L194 580V602L0 839Z" fill="url(#trim)" stroke="${black}" stroke-width="4"/>
      <path d="M0 640L190 491V140L0 110Z" fill="url(#column)" stroke="${um}" stroke-width="6"/>
      <path d="M6 620L180 484V151L6 126Z" fill="url(#weave)" opacity=".24" stroke="${gilt}" stroke-width="4"/>
      ${[44,185].map((x,j)=>`<g transform="translate(${x} 0)">
        <rect x="-26" width="52" height="${j?604:798}" fill="url(#oak)" stroke="${black}" stroke-width="4"/>
        <rect x="-24" width="48" height="${j?600:791}" fill="url(#endgrain)" opacity=".4"/>
        <path d="M-27 506H27V537H-27Z" fill="url(#column)" stroke="${black}" stroke-width="3"/>
        <path d="M-27 513H27M-27 530H27" stroke="url(#brass)" stroke-width="3"/>
        <path transform="translate(0 ${j?597:788})" d="M-30-44H30V-19L35-10V7H-35V-10L-30-19Z" fill="url(#trim)" stroke="${black}" stroke-width="3"/>
      </g>`).join('')}
    </g>`).join('')}
    <rect width="1672" height="95" fill="url(#trim)" stroke="${black}" stroke-width="8"/>
    <rect width="1672" height="75" fill="url(#grain)" opacity=".5"/>
    <path d="M0 18H1672M0 80H1672" stroke="${gilt}" opacity=".56" stroke-width="2.4"/>
    ${repeat(9,i=>use('carving',36+i*200,49,.91))}`
}

function windowFrame(scene: Panorama) {
  const {glass,columns,edge,rows,rail}=panoramas[scene]
  return `
    <path d="${glass}" stroke="#42232a" stroke-width="38" fill="none"/>
    <path d="${glass}" stroke="url(#oak)" stroke-width="29" fill="none"/>
    <path d="${glass}" stroke="url(#brass)" stroke-width="18" fill="none"/>
    <path d="${glass}" stroke="#55292a" stroke-width="12" fill="none"/>
    <g clip-path="url(#panes)">
      <rect width="1672" height="567" fill="url(#haze)"/>
      ${scene==='bamboo'?cloudForest():scene==='harbor'?port():winter()}
      <path d="${glass}" fill="none" stroke="#4d1e26" stroke-width="23" opacity=".12"/>
      ${columns.map(x=>`<rect x="${x-edge}" y="0" width="${edge*2}" height="559" fill="url(#oak)" stroke="#512826" stroke-width="3"/>`).join('')}
      ${rows.map(y=>`<rect x="0" y="${y-rail}" width="1672" height="${rail*2}" fill="url(#trim)" stroke="#49252a" stroke-width="2"/>`).join('')}
    </g>`
}

function cloudForest() {
  return `
    <defs>
      <g id="reed">
        <path d="M0 0Q-35-125-12-448" fill="none" stroke="#204b43" stroke-width="13"/>
        <path d="M2 0Q-28-125-10-448" fill="none" stroke="#7c9e5b" stroke-width="6"/>
        <path d="M6 0Q-23-125-7-448" fill="none" stroke="#ced676" stroke-width="1.6"/>
        <path d="M-21-68L-5-71M-28-147L-12-149M-29-226L-14-227M-28-307L-13-307M-23-393H-8" stroke="#385738" stroke-width="5" fill="none"/>
      </g>
      <g id="frond">
        <path d="M0 0Q84-12 158-56M41-7Q67-33 70-65M110-36Q148-17 190-35" stroke="#325b43" stroke-width="4" fill="none"/>
        ${[[19,0,31],[43,-9,13],[62,-36,-48],[67,-50,-72],[69,-59,-123],[81,-20,27],[119,-38,-47],[145,-48,-13],[151,-28,29],[173,-31,7]].map(([x,y,a])=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0Q41-24 83 1Q30-7 0 0Z" fill="url(#jade)"/>`).join('')}
      </g>
    </defs>
    <path d="M160 385Q313 299 482 351Q526 340 556 312T630 274L646 286L663 284L690 300Q730 294 747 251L764 249L781 228L793 241L805 240Q810 269 826 277L831 293L856 305L888 296Q904 268 924 275L943 316L970 336Q1040 303 1056 267L1078 268L1112 248L1127 254L1141 287L1185 271L1356 366L1482 266V555H160Z" fill="#87a6a0"/>
    <path d="M670 326L727 295L753 255L768 252L780 232L769 264L757 269L741 306L780 290L766 311ZM1046 327L1063 274L1084 271L1112 249L1098 305L1080 298L1089 306Z" fill="#cbe0bc"/>
    <path d="M184 400L381 294L436 314L500 269L583 347L642 319Q710 345 743 383Q799 347 823 323Q865 333 892 366L916 388L998 349L1067 373L1187 305L1255 353L1449 274V557H180Z" fill="#548788"/>
    <path d="M705 373L822 324L812 340L830 338L814 362Q817 381 859 396L806 384L797 365L770 374Z" fill="#b6cfab"/>
    <path d="M680 359Q728 367 793 358T915 377Q827 369 760 381Z" fill="#ffe9b0" opacity=".63"/>
    <path d="M598 309C636 286 703 315 811 296S936 311 1067 286Q996 315 862 308Q803 310 763 320T598 309" fill="url(#mist)" opacity=".82"/>
    <g fill="#416261">
      ${[[910,218,.97],[956,193,.68],[998,198,.45],[882,243,.4]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k})" d="M-25-9Q-9-9 0-1Q6-14 24-17Q9-11 2 2L-4 5L-2 1Q-6-5-25-9Z"/>`).join('')}
    </g>
    <rect x="176" y="301" width="1318" height="131" fill="url(#mist)"/>
    ${repeat(17,i=>`<ellipse cx="${240+i*79}" cy="${372+Math.round(19*Math.sin(i*1.2))}" rx="${71+11*(i%8)}" ry="${13+i%6}" fill="#fff7d4" opacity=".65"/>`)}
    <path d="M159 398Q390 268 535 391Q622 336 750 442L896 414L1059 375L1099 392Q1188 298 1487 378V552H151Z" fill="#426959"/>
    <path d="M635 445Q775 401 808 408T935 387Q977 397 991 366L1062 374L1078 424V488Z" fill="#39685e" opacity=".78"/>
    <path d="M888 397L913 390Q911 423 867 465L882 424L866 433ZM827 415L842 407L822 440L799 449Z" fill="#98baa3"/>
    <path d="M926 388Q936 412 912 445T904 495L879 487Q873 460 903 433T920 393Z" fill="#c5ece0" opacity=".8"/>
    <path d="M937 386Q938 422 905 461M919 398Q919 418 897 436" stroke="#fffdcc" stroke-width="2.3" fill="none"/>
    ${repeat(23,i=>`<path transform="translate(${714+i*14} ${Math.round(428-i*2.3+7*Math.sin(i*.7))}) scale(${.4+i%4*.25})" fill="#2c5e53" d="M0 4L-1-4L-15-2L-7-9L-11-11L-5-18L-8-17L0-37L6-21L4-20L12-12L8-11L15-4L4-5L4 4Z"/>`)}
    <path d="M213 429Q356 347 550 415T844 443Q1233 372 1500 424V540H172Z" fill="#78a486"/>
    <rect x="177" y="390" width="1361" height="171" fill="url(#mist)"/>
    ${[0,1].map(i=>`<g transform="translate(${i*1672} ${i?39:0}) scale(${i?-1:1} 1)">
      ${repeat(9,j=>use('reed',235+j*36,541,.8+(j%3)*.2,(j%4-2)*8))}
      ${repeat(10,j=>use('frond',227+(j*61)%271,197+(j*127)%326,.6+(j%4)*.19, (j%5)*25-55))}
    </g>`).join('')}`
}

function moonRoom() {
  return `
    <path d="M218 102H1454V520H218Z" fill="url(#column)" stroke="#402321" stroke-width="8"/>
    <path d="M219 102H1455V520H219Z" fill="url(#weave)" opacity=".24"/>
    <ellipse cx="836" cy="317" rx="502" ry="232" fill="#57362a" stroke="#e5b778" stroke-width="4"/>
    <ellipse cx="836" cy="317" rx="496" ry="226" fill="none" stroke="url(#brass)" stroke-width="6" stroke-dasharray="10 5 2 7"/>
    ${windowFrame('bamboo')}
    ${[0,1].map(i=>`<g transform="translate(${i*1672} 0) scale(${i?-1:1} 1)">
      ${use('brace',218,99,1.04)}
      <path d="M370 120H573Q445 171 370 225ZM376 493H526Q428 451 376 410Z" stroke="#ba844b" fill="url(#weave)" stroke-width="4"/>
      <path d="M218 107H356V521H218Z" fill="none" stroke="#713e2a" stroke-width="6"/>
      ${repeat(4,j=>`<path d="M${222+j*30} 160V109M${222+j*30} 517V503" fill="none" stroke="#debc72" stroke-width="5"/>`)}
      <path d="M346 108V248M346 282V330" stroke="#ebb34f" stroke-width="3"/>
      <circle cx="346" cy="267" r="17" fill="url(#jade)" stroke="#ffdb75" stroke-width="3"/>
      <path d="M337 264Q342 254 348 258" stroke="#fffaaf" fill="none" stroke-width="4"/>
      ${use('tie',346,294,.78)}
      ${use('lantern',136,263)}
      <ellipse cx="118" cy="571" rx="87" ry="18" fill="url(#shade)"/>
      ${repeat(5,j=>use('frond',57+j*26,407+j*10,.64, j*24-121))}
      <path d="M122 485Q118 401 60 381M94 483Q104 449 57 407M107 482Q120 437 162 447M144 484Q147 436 185 394" fill="none" stroke="#274437" stroke-width="5"/>
      <path d="M76 483Q43 508 92 573H161Q205 506 168 483Z" fill="url(#porcelain)" stroke="#542f2a" stroke-width="4"/>
      <ellipse cx="122" cy="482" rx="52" ry="11" fill="url(#oak)" stroke="#ffdc80" stroke-width="3"/>
      <path d="M72 504Q114 522 176 504M86 550Q122 560 169 551" fill="none" stroke="#ffe398" stroke-width="4"/>
      <path d="M100 476Q80 444 57 408M118 482L109 426M123 482Q136 449 164 445M144 480Q152 417 185 394" stroke="#51794a" stroke-width="5" fill="none"/>
      <path d="M100 476Q80 444 57 408M118 482L109 426M144 480Q152 417 185 394" stroke="#b0c46c" stroke-width="1.4" fill="none"/>
      <path d="M84 492Q69 509 89 538L95 536Q81 516 89 497Z" fill="#fff9c7" opacity=".77"/>
      ${use('blossom',127,534,.95)}
      <path d="M62 572H190L178 593H74Z" fill="url(#trim)" stroke="#4b2a29" stroke-width="4"/>
    </g>`).join('')}`
}

function port() {
  return `
    <defs>
      ${ramp('water',['#487c98','#578c95','#254962','#245268'])}
      <g id="roof" stroke="#532733" stroke-width="2">
        <path d="M-70-8Q-36-3-25-22H25Q36-3 70-8Q64 5 48 7L0 4L-48 7Q-64 5-70-8Z" fill="#383446"/>
        <path d="M-66-5Q-49 0-19-7H19Q49 0 66-5" stroke="#ffc268" fill="none" stroke-width="3"/>
        ${repeat(11,i=>`<path d="M${i*4.6-23}-19L${i*7.2-36}-7" stroke="#937383" opacity=".7" stroke-width="1.6"/>`)}
        <path d="M-28-22Q0-18 28-22" stroke="#edb67e" fill="none"/>
      </g>
      <g id="pier-house">
        <path d="M-48 0H48V54H-48Z" fill="#753e38" stroke="#432833" stroke-width="3"/>
        ${repeat(5,i=>`<path d="M${i*18-42} 12h12v24h-12Z" fill="url(#paper)" stroke="#6c3842" stroke-width="2"/>`)}
        <path d="M-54 41H54V47H-54Z" fill="#472b35"/>
        ${use('roof',0,0)}
      </g>
      <g id="junk">
        <path d="M-65 0Q-3 14 63-10L36 12Q0 24-45 14Z" fill="#633140" stroke="#4a2833" stroke-width="3"/>
        <path d="M-47 5Q-4 17 49 1" stroke="#ffc363" fill="none" stroke-width="3"/>
        <path d="M-59 1L-38-59L-2-88L60-9M-39-58Q-19-27 0-39" fill="none" stroke="#553034" stroke-width="1.8"/>
        <path d="M-75 15Q-14 30 65 14M-27 26L10 28M-52 30L-4 34" stroke="#ffcb77" stroke-width="3" opacity=".64" fill="none"/>
        <path d="M-2 5V-96M-37 5V-66" stroke="#522435" stroke-width="4"/>
        <path d="M2-91Q56-67 48-18L2-9ZM-32-66Q-15-42-16-11H-33Z" fill="url(#satin)" stroke="#743430" stroke-width="2"/>
        <path d="M2-79L23-71M2-60L38-55M2-41L46-37M2-24L46-26M-31-48L-25-45M-32-30L-21-30" fill="none" stroke="#ffb853" stroke-width="2"/>
        <path d="M-1-94L-26-100L-8-85Z" fill="#ffcf60"/>${use('blossom',22,-50,.72)}
      </g>
    </defs>
    <path d="M191 278L307 229L402 299L553 243L611 286L717 258L884 320L995 268L1027 294L1104 241L1165 290L1350 204L1509 321V411H181Z" fill="#74617b"/>
    <path d="M170 298Q352 258 470 307T750 314T1108 288T1490 277V431H170Z" fill="#494664"/>
    <rect y="301" width="1672" height="63" fill="url(#mist)" opacity=".7"/>
    <path d="M174 369H1494V550H174Z" fill="url(#water)"/>
    ${repeat(17,i=>use('pier-house',240+i*77,343-Math.floor(9*Math.sin(i)),.6))}
    ${[330,560,888,1174,1365].map((x,i)=>repeat(i===1||i===3 ? 4:2,j=>use('pier-house',x,340-j*33,1-j*.12))).join('')}
    <g opacity=".84">
      ${repeat(41,i=>`<g transform="translate(${252+(i*157)%1155} ${158+i*79%162}) scale(${.24+(i%5)*.134})">
        <circle r="28" fill="url(#lamp)"/><path d="M-8-10H8L6 9H-6Z" fill="url(#paper)" stroke="#c54a28" stroke-width="2"/>
        <path d="M-6 8H6" stroke="#fff4ab" stroke-width="3"/>
      </g>`)}
    </g>
    <path fill="#624046" d="M199 363H1466V379H199Z"/>
    <path d="M199 366H1466M199 375H1466" stroke="#ec9a54" stroke-width="4" fill="none"/>
    ${repeat(51,i=>`<rect x="${213+i*25}" y="357" width="6" height="31" fill="#542935"/>`)}
    ${repeat(23,i=>`<g transform="translate(${259+i*51} 381)">
      <ellipse cy="15" rx="${16+i%4*6}" ry="${32+(i*47)%59}" fill="url(#lamp)" opacity=".38"/>
      ${repeat(9,k=>`<path d="M${((i*13+k*17)%23)-18} ${(k*k+2*k)*(.6+i%4*.2)}q12 2 ${26-(i+k*7)%20} 0" fill="none" stroke="#ffba55" opacity="${.7-.058*k}" stroke-width="${1.1+(k*i%5)*.6}"/>`)}
    </g>`)}
    ${repeat(193,i=>`<path d="M${228+i*113%1160} ${384+(i*71)%122}l${6+(i*17)%39} ${i%3-1}" stroke="${i%4===1?'#84d8d8':'#ffcf73'}" opacity="${.28+.1*(i%6)}" stroke-width="${1+i%3}"/>`)}
    <path d="M714 392Q790 292 862 392H837Q789 329 738 392Z" fill="#984d40" stroke="#532632" stroke-width="3"/>
    <path d="M708 389Q790 277 870 389M723 391Q790 302 852 391" stroke="#ffbf5c" stroke-width="3" fill="none"/>
    ${repeat(9,i=>`<g transform="translate(${718+i*18} ${Math.round(337+2.6*(i-4)**2)})">
        <path d="M0-14V12" stroke="#6f3439" stroke-width="4"/><circle cy="-12" r="5.3" fill="url(#paper)"/><circle cy="-12" r="14" fill="url(#lamp)" opacity=".63"/>
    </g>`)}
    ${use('junk',600,427,.77)}${use('junk',1039,444,1.03)}${use('junk',1198,408,.46)}
    <path d="M195 419L411 449L485 509H195ZM1478 427L1377 416L1207 486L1440 512Z" fill="#633342" stroke="#451f2a" stroke-width="3"/>
    ${[0,1].map(i=>`<g transform="translate(${i*1672} 0) scale(${i?-1:1} 1)">
      <path d="M232 410Q266 451 290 423Q317 459 346 436Q370 469 402 449Q429 481 459 462" stroke="#4a2634" stroke-width="7" fill="none"/>
      <path d="M232 409Q266 450 290 422Q317 458 346 435Q370 468 402 448Q429 480 459 461" stroke="#ffc06d" stroke-width="3" stroke-dasharray="4 3" fill="none"/>
      <path d="M249 428L451 471M255 443L467 494" stroke="#de8849" stroke-width="4"/>
      ${repeat(5,j=>`<g transform="translate(${226+j*56} ${j*13+424})">
        <rect y="-19" width="16" height="53" fill="url(#oak)" stroke="#472233" stroke-width="3"/>
        <ellipse cx="8" cy="-17" rx="10" ry="4" fill="#f7aa57"/>
      </g>`)}
    </g>`).join('')}`
}

function harborRoom() {
  return `
    <rect y="64" x="195" width="1282" height="461" fill="url(#column)" stroke="#42242b" stroke-width="6"/>
    <rect y="80" x="203" width="1266" height="438" fill="url(#weave)" opacity=".45"/>
    <path d="M0 52Q65 118 299 104Q623 93 836 86Q1049 93 1373 104Q1607 118 1672 52L1672 0H0Z" fill="url(#trim)" stroke="#502433" stroke-width="10"/>
    ${repeat(23,j=>`<g transform="translate(${j*74} 0)"><path d="M0 0L${(j*74-836)*.22} 83" stroke="#47243a" stroke-width="9"/><path d="M7 0L${(j*74-836)*.22+8} 82" stroke="#f6b15b" stroke-width="2.2" opacity=".67"/></g>`)}
    <path d="M600 75Q770 61 836 3Q902 61 1072 75Z" fill="url(#satin)" stroke="#512438" stroke-width="5"/>
    ${use('carving',836,53,.8)}
    ${windowFrame('harbor')}
    <path d="M16 65Q103 116 349 94Q813 48 1323 94Q1569 116 1656 65L1607 125Q1421 151 1255 111H417Q251 151 65 125Z" fill="url(#trim)" stroke="#492832" stroke-width="5"/>
    <path d="M40 86Q128 127 352 104Q818 59 1320 104Q1544 127 1632 86" stroke="#ffca69" fill="none" stroke-width="5"/>
    ${repeat(9,i=>use('carving',350+i*122,99,.57))}
    ${[0,1].map(i=>`<g transform="translate(${i*1672} 0) scale(${i?-1:1} 1)">
      <path d="M59 95Q150 133 358 110L289 155L67 181Z" fill="url(#satin)" stroke="#462537" stroke-width="6"/>
      <path d="M65 98Q152 195 92 325L74 349Q91 381 68 541L14 611Q43 350 0 128Z" fill="url(#satin)" stroke="#612a38" stroke-width="6"/>
      <path d="M67 144Q122 245 75 325Q27 460 48 520M51 135Q75 243 58 308" stroke="#f4a34f" stroke-width="6" opacity=".7" fill="none"/>
      <path d="M23 285L109 312L99 335L28 307Z" fill="url(#brass)" stroke="#5f2c26" stroke-width="3"/>
      ${use('tie',82,331,1.4)}
      <path d="M202 515H347L360 539H197ZM188 115H244V506H188Z" fill="url(#oak)" stroke="#4d2026" stroke-width="5"/>
      <path d="M197 151H236V485H197Z" fill="url(#weave)" opacity=".55"/>
      ${use('brace',205,116,.9)}
      ${use('lantern',174,269,1.3)}
      ${use('tie',299,164,.8)}
      <path d="M365 124H557M306 503H504" stroke="#fed281" stroke-width="6"/>
    </g>`).join('')}
    <path d="M227 524H1445L1476 551H196Z" fill="url(#trim)" stroke="#492129" stroke-width="4"/>
    <path d="M210 542H1460" stroke="#feb252" stroke-width="3"/>`
}

function winter() {
  return `
    <defs>
      <g id="pine">
        <path d="M-8 0V-157H8V0Z" fill="#4b3d4b"/>
        ${repeat(5,j=>`<g transform="translate(0 ${j*33-169}) scale(${.46+j*.17})">
          <path d="M0-42L17-14L10-13L47 17L37 17L58 38L14 32L0 44L-21 32L-57 40L-41 22L-48 18L-13-13L-19-11Z" fill="#23475b"/>
          <path d="M0-42L17-14L10-13L47 17Q20 19 15 13Q6 30-4 21L-16 12Q-27 19-47 17L-13-13L-19-11Z" fill="url(#snow)"/>
          <path d="M-24 5Q5 14 22 2M-7-16L4-23" stroke="#fffef8" fill="none" stroke-width="3"/>
        </g>`)}
      </g>
      <g id="hut" stroke="#593843" stroke-width="3">
        <path d="M-31-98C-79-139-14-137-54-175C-3-152-64-133-23-104" fill="#f6f6e9" stroke="none" opacity=".66"/>
        <path d="M-33-70V-110H-19V-69Z" fill="#68353a"/>
        <path d="M-39-111Q-27-122-14-111V-105H-39Z" fill="url(#snow)"/>
        <path d="M-52 0V-65L0-100L54-60V0Z" fill="url(#trim)"/>
        <path d="M-72-59L0-111L74-59Q48-49 31-66L0-89L-32-67Q-53-46-72-59Z" fill="url(#snow)"/>
        <path d="M-39-16V-52H-10V-16ZM7-4V-58H35V-4Z" fill="url(#paper)"/>
        <path d="M-25-53V-16M-39-37H-8"/>
      </g>
    </defs>
    <path d="M0 350L334 197L424 304L565 205L617 268L698 223L798 303L913 252L1000 300L1079 205L1320 303V465H0Z" fill="#6986a3"/>
    <path d="M250 258L334 196L390 255L349 238L329 251L328 225ZM485 260L565 205L613 268L584 243L570 252L560 225L533 260L530 245ZM1018 270L1079 205L1189 256L1104 243L1091 259L1063 240Z" fill="url(#snow)"/>
    <rect x="157" y="269" width="1082" height="98" fill="url(#mist)" opacity=".62"/>
    <g opacity=".54">${repeat(25,i=>use('pine',154+i*46,388-(i*17)%48,.3+(i%5)*.06))}</g>
    <path d="M127 374Q423 326 616 370Q900 410 1259 311V558H101Z" fill="url(#snow)"/>
    ${use('hut',579,402,.79)}${use('hut',758,396,.5)}
    ${repeat(7,i=>use('pine',171+i*52,451-(i*7)%30,.8+(i%4)*.16))}
    ${repeat(8,i=>use('pine',844+i*51,423+i*6,.62+(i%4)*.22))}
    <path d="M157 438Q313 373 484 420Q600 454 720 411Q1000 337 1246 444V550H145Z" fill="url(#snow)"/>
    <path d="M606 394Q665 415 603 445T822 548H661Q536 484 563 455T606 394" fill="#e5f7ff"/>
    <path d="M614 410Q626 414 608 424M593 450Q543 477 697 505M712 511L748 520" stroke="#b0c6d9" stroke-width="4" fill="none"/>
    <g stroke="#524153" stroke-width="2">
      <path d="M723 456L1012 408L1017 419L723 469Z" fill="url(#trim)"/>
      <path d="M721 455Q745 443 775 445L1009 405" stroke="#e9fcff" stroke-width="8" fill="none"/>
      ${repeat(7,i=>`<g transform="translate(${724+i*46} ${468-i*8}) scale(${round(1-i*.065)})"><path d="M-7 18V-26H7V18Z" fill="url(#oak)"/><path d="M-11-24Q-12-40 2-39T13-24Q8-21-11-24Z" fill="url(#snow)"/></g>`)}
    </g>
    ${repeat(9,i=>`<ellipse cx="${521+i*27}" cy="${441+(i*i*13)%59}" rx="${2+i%4}" ry="1.9" fill="#fff7e7"/>`)}
    ${use('pine',231,528,1.3)}${use('pine',1102,530,1.5)}
    <path d="M164 507Q328 473 510 510T807 519Q928 469 1203 491V554H135Z" fill="url(#snow)"/>`
}

function lodge() {
  return `
    <path d="M100 201L686 18L1265 203V560H100Z" fill="url(#wall)" stroke="#351f27" stroke-width="6"/>
    ${windowFrame('snow_lodge')}
    <path d="M0 0H1280V204L673 51L0 233Z" fill="url(#wall)"/>
    <path d="M0 0H1280V202L673 51L0 230Z" fill="url(#grain)" opacity=".6"/>
    ${repeat(13,i=>`<path d="M${i*104} 0L${(i*104-686)*1.3+686} ${Math.round(Math.abs(i*104-686)*.36)}" stroke="#43242c" stroke-width="14" opacity=".86"/>`)}
    <path d="M0 167L580 0H799L1360 181L1320 236L686 39L0 248Z" fill="url(#trim)" stroke="#42252b" stroke-width="7"/>
    <path d="M0 186L665 0M758 22L1333 198M0 218L686 23L1300 218" stroke="#e7af6d" stroke-width="4" fill="none"/>
    <path d="M140 532H1240L1269 565H117Z" fill="url(#trim)" stroke="#4b292b" stroke-width="6"/>
    <path d="M135 542H1230" stroke="#ffdea1" stroke-width="4"/>
    <path d="M204 136L686 0L1171 136M316 153L686 48L1051 153" stroke="#ffcc7a" stroke-width="2" opacity=".8" fill="none"/>
    ${[0,1].map(i=>`<g transform="translate(${i*1372} 0) scale(${i?-1:1} 1)">
      <path d="M167 173Q397 176 676 23" stroke="#562d30" fill="none" stroke-width="4"/>
      ${repeat(19,k=>`<g transform="translate(${171+k*27} ${Math.round(173-k*k*.424)})">
        <ellipse cy="1" rx="19" ry="25" fill="url(#lamp)" opacity=".63"/>
        <ellipse cy="4" rx="5" ry="7" fill="#ffea8e"/>
      </g>`)}
    </g>`).join('')}
    ${use('lantern',108,310,.93)}
    <rect x="1270" width="290" height="398" fill="url(#wall)" stroke="#522d2c" stroke-width="7"/>
    <rect x="1279" y="7" width="271" height="344" fill="url(#grain)" opacity=".38"/>
    <path d="M1230 590V355H1594V590Z" fill="#532e2a" stroke="#3d222a" stroke-width="6"/>
    ${repeat(6,i=>repeat(5+(i%2),j=>{
      const half=i%2 && (j===0||j===5)
      const w=half ? 33 : 69
      return `<g transform="translate(${1233+j*72-(i%2&&j?36:0)} ${356+i*40})">
        <rect width="${w}" height="36" rx="${4+(i+j)%6}" fill="url(#trim)" opacity="${.59+.095*((i*4+j)%5)}"/>
        <path d="M5 17L8 7Q${w/2} 3 ${w-8} 6M9 19L15 15" fill="none" stroke="#ffe3a4" stroke-width="2.3" opacity=".44"/>
        <path d="M4 31L${w-9} 31L${w-4} 23L${w-9} 27L14 28" fill="#2c1822" opacity=".4"/>
      </g>`
    }))}
    <path d="M1292 590V487C1292 368 1535 368 1535 487V590Z" fill="#291923" stroke="#4e2c2c" stroke-width="22"/>
    <path d="M1288 581V488C1288 360 1539 360 1539 488V581" stroke="url(#crane)" stroke-width="19" stroke-dasharray="29 6" stroke-linecap="butt" fill="none"/>
    <path d="M1301 580V490C1301 377 1526 377 1526 490V580" stroke="#ffbf78" stroke-width="3.4" opacity=".8" fill="none"/>
    <path d="M1389 379L1438 379L1431 420L1397 420Z" fill="url(#trim)" stroke="#67362e" stroke-width="4"/>
    <path d="M1406 394L1414 387L1423 394L1414 405Z" fill="url(#brass)"/>
    <path d="M1199 324H1628L1615 359H1209ZM1201 574H1627L1652 610H1176Z" fill="url(#trim)" stroke="#45232a" stroke-width="6"/>
    <path d="M1205 334H1622M1204 587H1623" stroke="#ffd391" stroke-width="4"/>
    <ellipse cx="1413" cy="511" rx="163" ry="148" fill="url(#lamp)" opacity=".84"/>
    ${repeat(4,i=>`<path d="M${1320+i*42} 554Q${1306+i*42} 527 ${1328+i*42} ${474+(i%3)*13}Q${1341+i*42} 511 ${1358+i*42} 554Z" fill="url(#paper)" stroke="#ff892e" stroke-width="3"/>`)}
    <path d="M1354 550Q1416 518 1397 430C1410 453 1452 493 1439 521L1471 472Q1504 541 1460 557Z" fill="#ff9a25"/>
    <path d="M1381 552Q1406 525 1415 487Q1413 522 1428 535L1442 508Q1476 553 1442 557Z" fill="#fff6ac"/>
    ${repeat(3,i=>`<g transform="translate(${1331+i*49} ${550+i%2*12}) rotate(${i%2===0?8:-16})">
      <rect x="-10" y="-12" width="88" height="25" rx="11" fill="url(#trim)" stroke="#532321" stroke-width="4"/>
      <ellipse rx="12" ry="13" fill="url(#oak)" stroke="#392025" stroke-width="3"/>
      <path d="M14 7L27 2L41 3L51-6L59-2" fill="none" stroke="#ff883d" stroke-width="3"/>
    </g>`)}
    <ellipse cx="1410" cy="238" rx="91" ry="87" fill="none" stroke="#234d44" stroke-width="13"/>
    ${repeat(27,i=>`<g transform="translate(1410 238) rotate(${round(i*360/27)})">
      <path d="M0-80Q-36-88-28-108Q-7-107 0-80Q-34-77-29-65Q0-67 0-80Z" fill="url(#jade)" stroke="#32574a" stroke-width="1.5"/>
      <circle cy="-80" r="${i%3===0?9:4}" fill="${i%3===0?'url(#satin)':'url(#brass)'}"/>
    </g>`)}
    <path d="M1410 160V215M1396 224Q1410 196 1424 224" stroke="url(#brass)" stroke-width="4" fill="none"/>
    <circle cx="1410" cy="263" r="9" fill="url(#brass)"/>
    <path d="M1378 261C1398 246 1379 217 1410 217C1441 217 1422 246 1442 261Q1410 252 1378 261Z" fill="url(#brass)" stroke="#633331" stroke-width="3"/>
    <path d="M1386 249Q1410 242 1434 249M1399 229L1396 235" stroke="#fff2ad" stroke-width="4" fill="none"/>
    <path d="M1409 210Q1367 186 1380 223Q1392 235 1409 213Q1435 235 1441 218Q1449 187 1409 210" fill="url(#satin)" stroke="#733537" stroke-width="3"/>
    ${use('blossom',1412,308,1.54)}${use('blossom',1354,187,.69)}
    ${[1554,1584].map((x,i)=>`<g transform="translate(${x} 324)">
      <rect y="${-52+i*18}" x="-10" width="20" height="${48-i*18}" rx="3" fill="url(#satin)" stroke="#793431" stroke-width="2"/>
      <path d="M-14-11H14V-1H-14Z" fill="url(#brass)"/>
      <g transform="translate(0 ${-56+i*18})"><circle r="56" fill="url(#lamp)" opacity=".58"/><path d="M0 0Q-12-2 0-23Q14-2 0 0Z" fill="url(#paper)"/></g>
    </g>`).join('')}
    <path d="M1227 280C1193 252 1243 247 1216 211C1255 240 1209 254 1234 276" fill="#f8f3d3" opacity=".61"/>
    <path d="M1261 306Q1238 261 1297 273C1312 254 1324 281 1309 297L1303 322H1257L1253 303L1222 280L1248 285Z" fill="url(#porcelain)" stroke="#562f2c" stroke-width="4"/>
    <ellipse cx="1282" cy="276" rx="27" ry="8" fill="url(#brass)" stroke="#633330" stroke-width="3"/>
    <circle cx="1282" cy="266" r="7" fill="url(#oak)"/>
    <path d="M1267 301Q1289 307 1300 294M1264 282L1259 290" stroke="#ffe0a2" stroke-width="4" fill="none"/>`
}

export function paintPanorama(scene: Panorama) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1672 941" width="1672" height="941" stroke-linejoin="round" stroke-linecap="round">
    <defs>${palette(scene)}
      <clipPath id="panes"><path d="${panoramas[scene].glass}"/></clipPath>
    </defs>
    <rect width="1672" height="941" fill="#512a29"/>
    ${floor(scene)}
    ${interior(scene)}
    ${scene==='bamboo' ? moonRoom() : scene==='harbor' ? harborRoom() : lodge()}
    <rect width="1672" height="941" fill="url(#flecks)" opacity=".095"/>
    <rect width="1672" height="941" fill="url(#edge)" opacity=".63"/>
  </svg>`
}
