import { useLacquer, type Paint } from './Lacquer'
import { tallPieces } from '../roomGeometry'
import './workshop.css'

const heights = {
  plum_screen: tallPieces.plum_screen.height,
  goldfish_bowl: 117,
  music_box: 120,
  incense_burner: 130,
  plum_cushion: 63,
  ink_stand: 86,
  wind_chime: 170,
  snack_cabinet: 118,
}
export type WorkshopCode = keyof typeof heights
export const isWorkshop = (code: string): code is WorkshopCode => Object.hasOwn(heights, code)

function Screen({ wood, gold, silk, plum, edge, shade, id }: Paint) {
  return <>
    <ellipse cx="50" cy="127" rx="50" ry="10" fill={shade} stroke="none"/>
    {[3,34,65].map((x, i) => <g key={x} transform={'translate(' + x + ' ' + (i === 0 ? 11 : 4) + ') skewY(' + (i === 0 ? -12 : i === 2 ? 12 : 0) + ')'}>
      <path fill={wood} d="M0 119V1H31V119H27V112H4V119Z"/>
      <path fill={gold} d="M1 4V1H30V4H28V3H3V4ZM1 115H4V119H1ZM27 115H30V119H27Z"/>
      <rect x="3" y="7" width="25" height="88" fill={silk}/>
      <defs><clipPath id={id+i}><rect x="3" y="7" width="25" height="88"/></clipPath></defs>
      <g clipPath={'url(#'+id+i+')'}><g transform={'translate('+(-31*i)+' 0)'}>
        <circle cx="78" cy="26" r="10" fill="#ffac87" stroke="none"/>
        <g stroke="#b67d4b" strokeWidth=".55" fill="none" opacity=".74">
          <path d="M4 15H11V13H9V17H6V24M89 15H82V13H84V17H87V24M4 10H90M4 92H90"/>
          <path d="M48 20Q54 19 55 21Q56 19 59 18M45 24Q48 23 49 25L52 22"/>
        </g>
        <path fill="#d5b390" stroke="none" d="M0 70Q23 56 30 61L42 56L49 59Q55 59 76 43L81 50L94 46V96H0Z"/>
        <path fill="#91a79c" stroke="none" d="M0 84L23 68L33 74Q43 69 50 74L64 64L74 66L90 56L96 96H0Z"/>
        <path fill="#4d7367" opacity=".75" stroke="none" d="M0 79Q3 75 14 74L51 90L84 77L93 78V97H0Z"/>
        <path d="M3 64H14L8 66H22M44 76H70L58 78H81M16 84H41L30 86H51M67 49H79L74 51H91" fill="none" opacity=".75" stroke="#fff9dc" strokeWidth=".9"/>
        <g fill="#547267" stroke="none">
          {[6,10,18,51,56,70,75,81,85,89].map((x,i)=><path key={x} transform={`translate(${x} ${i<3 ? 74 : 80-i*1.3}) scale(${.55+(i%3)*.35})`} d="M0 0L-4 6L-2 5L-5 10L-2 9L-5 13H5L2 9L5 10L2 5L4 6Z"/>)}
        </g>
        <path d="M50 83Q57 80 62 83M71 88H88M4 89H10" fill="none" stroke="#ffdfb3" strokeWidth=".7"/>
        <path d="M7 95Q12 77 23 64Q30 54 26 45L14 34L21 38L16 26L29 43L42 44L61 30L73 29L57 35L43 47L32 48Q32 58 27 66L38 59L53 58L67 53L49 61H39Q18 74 16 96Z" fill="#713e36" strokeWidth=".4"/>
        <path d="M23 37L22 23L27 13M22 25L39 15M42 45L41 33L36 26M54 35L56 23M50 60L65 66L76 61M65 66L71 73" fill="none"/>
        {[[18,29,1],[23,20,.68],[38,18,.65],[26,36,.73],[15,36,.84],[36,26,.62],[41,37,1.2],[53,35,.8],[55,25,.84],[71,29,.62],[71,53,.78],[42,59,1],[23,69,.82],[71,73,.8],[76,62,.6],[12,85,1.2]].map(([a,b,s])=>plum(a,b,s,b))}
      </g></g>
      <path d="M3 99H28V109H3Z" fill={edge}/>
      <path d="M5 101H9V104H7M26 101H22V104H24M10 104L15 100L21 104L15 108Z" stroke="#ffd685" fill="none" strokeWidth=".8"/>
      <path fill="none" strokeWidth=".48" stroke="#532a26" d="M1.8 22C.5 47 4 71 1.5 79M29 18Q28 63 30 86M6 110H21"/>
      <path d="M1 6V108M29 6V61" stroke="#ffda92" opacity=".6" strokeWidth=".6"/>
    </g>)}
    {[34,65].flatMap(x=>[15,55,99].map(y=><rect key={x*y} x={x-2} y={y} width="4" height="6" rx=".7" fill={gold} strokeWidth=".7"/>))}
  </>
}

function Fish({ wood, jade, silk, plum, gold, shade, light, berry, edge }: Paint) {
  return <>
    <ellipse cx="50" cy="109" rx="47" ry="8" fill={shade} stroke="none"/>
    {[0,1].map(i=><g key={i} transform={i ? 'translate(100) scale(-1 1)' : ''}>
      <path fill={wood} d="M20 78Q7 95 20 107Q23 111 27 109L30 105Q17 97 30 84Z"/>
      <path fill={gold} d="M17 103L24 100L29 105L24 110Z"/>
    </g>)}
    <ellipse cx="50" cy="79" rx="37" ry="13" fill={edge}/>
    <path d="M11 25Q-1 91 50 87Q101 91 89 25Z" fill={jade}/>
    <ellipse cx="50" cy="26" rx="43" ry="21" fill={silk}/>
    <ellipse cx="50" cy="26" rx="39" ry="18" fill={jade} stroke="#438278"/>
    <ellipse cx="50" cy="29" rx="37" ry="14" fill="#87dad2" opacity=".65" stroke="#fffad7"/>
    {[[39,23,1],[61,33,-1]].map(([x,y,dir])=><g key={x} transform={`translate(${x} ${y}) scale(${dir * .84} .84)`}>
      <g className={dir>0 ? 'koi':'koi second'} strokeWidth=".65">
        <path fill={dir>0 ? light : berry} d="M-6 1C-10-5-15-4-17-2Q-13-2-13 1L-16 5Q-8 6-6 2Q2 7 7 3Q13-1 6-4Q0-7-6 1Z"/>
        <path fill="#fff1c8" d="M0-3Q-3-8-5-6L-1-2M1 3Q-1 8-5 6L-2 2M4-3L2 0L3 3" stroke="#ffac5c"/>
        <path d="M-5 0Q-2-4 1-3M-8 1L-13 0M-8 2L-12 3" stroke="#ffefad" strokeWidth=".7" fill="none"/>
        <circle cx="6" cy="1" r="1.25" fill="#3f2a31"/><circle cx="6" cy=".6" r=".48" stroke="none" fill="white"/>
      </g>
    </g>)}
    <path d="M18 22Q25 15 44 15M68 39Q80 36 82 32M23 51Q50 63 79 50M19 57L21 64M28 71L29 72" fill="none" stroke="#fffde8" strokeWidth="1.8"/>
    <g className="fish-pearls" fill="#e0ffff" stroke="white" strokeWidth=".5">
      <circle cx="51" cy="26" r="1.5"/><circle cx="48" cy="22" r="1"/><circle cx="52" cy="17" r="2"/>
    </g>
    <path d="M13 40Q50 59 87 40M23 74Q50 89 77 74" stroke="#ffd591" strokeWidth=".68" fill="none"/>
    <path d="M21 29Q24 34 34 34M59 21Q74 21 77 27M44 37Q48 39 51 38" stroke="#edffe3" fill="none" opacity=".82" strokeWidth=".68"/>
    <path d="M18 87Q45 99 82 87" fill="none" stroke="#ffcc8b" strokeWidth="1"/>
    <path fill="none" stroke="#ffd79a" d="M20 65Q44 91 80 61M39 72L33 61M61 73L65 61"/>
    <path d="M20 62Q24 53 30 63Q24 65 20 62M39 76Q38 70 32 71Q33 77 39 76M59 74Q61 68 56 66Q52 72 59 74M71 68Q77 69 79 63Q72 62 71 68" stroke="#3b7164" strokeWidth=".55" fill="#ccf3cf"/>
    {plum(50,75,1.5)}{plum(34,63,.8)}{plum(68,64,1)}
  </>
}

function Gramophone({ wood, gold, plum, edge, dark, light, shade }: Paint) {
  return <>
    <ellipse cx="51" cy="112" rx="48" ry="8" stroke="none" fill={shade}/>
    <path fill={wood} d="M15 102L17 113H26L30 104H70L74 113H83L85 103Z"/>
    <path fill={edge} d="M9 76L20 63H82L92 76V105Q55 110 9 105Z"/>
    <path fill={wood} d="M13 78H88V102Q54 106 13 102Z"/>
    <path fill={gold} d="M8 76H93V80H8ZM8 103Q56 107 93 103V107Q55 111 8 107Z"/>
    <path d="M18 83V99H83V83ZM23 86Q24 89 21 89V94Q24 94 24 97H77Q77 94 80 94V89Q77 89 77 86Z" fill={gold} fillRule="evenodd" strokeWidth=".7"/>
    <path d="M27 93Q32 87 37 92T50 92Q62 86 66 92T73 92M34 94L32 92L34 90L36 92ZM65 94L63 92L65 90L67 92Z" stroke="#ffd686" strokeWidth=".75" fill="none"/>
    {plum(50,92,1.35)}
    <path d="M14 82Q28 80 43 82T86 82M17 101Q44 103 71 101M19 110H25M76 110H82" stroke="#ffbf71" strokeWidth=".58" fill="none"/>
    <path d="M62 23Q87 31 83 57Q81 67 70 69V63Q90 44 54 40Z" fill={gold}/>
    <path d="M72 22Q78 44 58 56Q44 66 25 50Q8 49 6 29Q3 18 19 13Q27-1 43 7Q62-1 72 22Z" fill={gold}/>
    <path d="M66 25Q76 42 55 52Q42 59 28 46Q11 43 11 28Q7 20 23 16Q32 5 43 12Q59 5 66 25Z" fill={light}/>
    <path d="M21 16Q32 31 54 38Q38 26 43 12M12 32Q33 42 54 38Q58 23 66 24M28 46Q48 47 54 38L50 52M54 38L65 44" fill="none" stroke="#9a5432" opacity=".75"/>
    <path d="M16 26Q17 20 25 20Q31 11 41 16M41 6Q48 4 56 10M16 37Q26 45 41 43M55 48Q60 47 62 44" stroke="#fffad6" strokeWidth="1.3" fill="none"/>
    <path fill="#b26c33" opacity=".42" stroke="none" d="M16 22Q31 24 46 36L35 32Q27 29 16 22M44 12Q53 16 54 35Q46 28 44 12M31 48Q44 52 49 41Z"/>
    <ellipse cx="53" cy="37" rx="10" ry="8" transform="rotate(-28 53 37)" fill={edge}/>
    <ellipse cx="54" cy="38" rx="5" ry="4" fill={dark}/>
    <g transform="translate(43 69) scale(1 .28)">
      <g className="plum-record">
        <circle r="30" fill={dark}/>{[15,18,25,28].map(r=><circle key={r} r={r} fill="none" stroke="#e6b9a0" strokeWidth=".7" opacity=".45"/>)}<circle r="22" stroke="#e1b89f" fill="none"/>
        <path d="M0 0L-22-17L-15-23ZM0 0L25 13L19 20Z" fill="#fff6db" opacity=".6"/>
        <circle r="10" fill={gold}/>{plum(0,0,1.6)}
      </g>
    </g>
    <path d="M82 65L69 61L57 68L59 71L71 65L81 69Z" fill={gold}/>
    <circle cx="58" cy="69" r="3" fill={light}/>
  </>
}

function Incense({ wood, clay, edge, gold, shade, plum, dark, light }: Paint) {
  return <>
    <ellipse cx="50" cy="123" rx="47" ry="7" fill={shade} stroke="none"/>
    <ellipse cx="50" cy="117" rx="39" ry="9" fill={edge}/>
    <ellipse cx="50" cy="114" rx="39" ry="7" fill={wood}/>
    {[0,1].map(i=><g key={i} transform={i ? 'translate(100) scale(-1 1)' : ''}>
      <path fill={clay} d="M32 97Q21 108 24 117Q25 122 34 117L40 102Z"/>
      <path fill={gold} d="M16 78C-4 70 6 48 16 57Q25 64 12 65C11 73 18 72 22 67L28 78Z"/>
    </g>)}
    <path d="M21 73C-2 90 25 110 50 110C75 110 102 90 79 73Z" fill={clay}/>
    <path d="M18 114Q53 121 80 114M20 121Q49 128 80 121" strokeWidth=".7" stroke="#ebb36e" fill="none"/>
    <path d="M23 83C25 88 38 87 44 91M64 88Q74 88 76 83" stroke="#f6c290" strokeWidth="1.2" opacity=".75" fill="none"/>
    <path d="M20 91Q24 105 49 106T80 91M25 98L32 100M75 98L68 100" stroke="#ecaa74" opacity=".72" strokeWidth=".8" fill="none"/>
    <path fill={gold} d="M19 70Q50 79 81 70L84 74Q50 87 16 74Z"/>
    <path fill={dark} d="M19 70Q50 34 81 70Q50 81 19 70Z"/>
    <path fill={gold} fillRule="evenodd" d="M18 70Q50 26 82 70Q52 83 18 70ZM26 69L34 61L33 70ZM41 72L49 57L46 72ZM54 72L51 57L61 72ZM66 70L65 60L76 69Z"/>
    <path fill={edge} d="M40 52Q50 43 60 52Q50 57 40 52Z"/>
    {[29,36,43,50,57,64,71].map(x=><circle key={x} cx={x} cy={73-(50-x)**2*.007} r=".85" strokeWidth=".55" fill="#fff0ae"/>)}
    <circle cx="50" cy="46" r="6.5" fill={light}/>
    <path d="M21 84Q16 90 27 90Q34 89 29 85Q20 87 33 96Q42 100 47 93M79 84Q84 90 73 90Q66 89 71 85Q80 87 67 96Q58 100 53 93" stroke="#eda55d" fill="none" strokeWidth="1"/>
    {plum(50,94,1.9)}
    <path d="M6 67Q6 59 14 60M86 60Q92 59 93 65M23 69Q29 62 38 57" fill="none" stroke="#fff4be" strokeWidth="1.1"/>
    <g fill="none" strokeWidth="1.3" stroke="#e5f5ec">
      {[0,1,2].map(i=><g key={i} className="incense-cloud" style={{animationDelay: -i * 1.37 + 's'}}>
        <path d="M48 38C65 26 29 32 39 20S59 16 56 7" stroke="#89b0b6" strokeWidth="3" opacity=".25"/>
        <path d="M46 40C71 26 14 30 48 14Q69 6 54 3" opacity=".8"/>
        <path d="M53 39C70 17 27 28 50 16" stroke="#9eccc8" opacity=".8" strokeWidth="1.3"/>
      </g>)}
    </g>
  </>
}

function Cushion({ gold, shade, berry, red, plum, silk }: Paint) {
  return <>
    <ellipse cx="50" cy="51" rx="49" ry="11" stroke="none" fill={shade}/>
    <path fill={red} d="M5 27C2 5 96 5 95 27Q101 55 50 56Q-1 55 5 27Z"/>
    <path fill="none" d="M7 38Q16 52 50 52T93 38M12 41L15 46M88 41L85 46M35 48L39 54M65 48L61 54" stroke="#ffc470" strokeWidth="1"/>
    <ellipse cx="50" cy="26" rx="45" ry="21" fill={berry}/>
    <path fill="none" stroke="#ffe1a7" strokeWidth=".55" opacity=".8" d="M17 42Q24 44 32 47M42 50L50 48L58 50L50 51ZM69 46Q78 44 83 42"/>
    <ellipse cx="50" cy="26" rx="42" ry="19" fill="none" stroke="#ffde87" strokeWidth=".9"/>
    <g transform="translate(50 26) scale(1 .48)">
      {[0,72,144,216,288].map(a=><g key={a} transform={'rotate('+a+')'}>
        <path fill={gold} d="M0 0C-5-7-26-24-8-31Q0-39 8-31C26-24 5-7 0 0Z"/>
        <path fill={silk} d="M0-2Q-27-37 0-28Q27-37 0-2Z"/>
        <path d="M-10-20Q-14-33 0-30Q14-33 10-20" stroke="#b96941" strokeDasharray="1.3 1.8" fill="none" strokeWidth=".7"/>
        <path d="M0-2L0-22M0-2L-6-17M0-2L6-17" stroke="#cb7754"/>
      </g>)}
      <circle r="37" fill="none" stroke="#ffdf93" strokeWidth="1.25" strokeDasharray="2 3"/>
      {[36,108,180,252,324].map(a=><path key={a} transform={'rotate('+a+')'} fill={gold} d="M0 19Q12 25 0 34Q-12 25 0 19M0 23V30"/>)}
      {plum(0,0,2.6)}
    </g>
    {[0,1].map(i=><g key={i} transform={i ? 'translate(100) scale(-1 1)' : ''}>
      <path d="M9 35Q4 42 9 46M10 39Q10 44 8 46" fill="none" stroke="#fcd077"/>
      <path fill={red} d="M8 44Q5 51 2 54L10 58Q14 51 9 44Z"/>
      <path d="M7 48L4 54M8 48L7 55M10 48L10 56" stroke="#ffa775" strokeWidth=".6"/>
      <circle cx="9" cy="45" r="3" fill={gold}/>
    </g>)}
  </>
}

function Desk({ wood, dark, plum, edge, gold, silk, jade, shade, berry }: Paint) {
  return <>
    <ellipse cx="50" cy="78" rx="49" ry="8" stroke="none" fill={shade}/>
    {[0,1].map(i=><g key={i} transform={i ? 'translate(100) scale(-1 1)' : ''}>
      <path d="M16 49L18 70H23L26 48Z" fill={wood}/>
      <path d="M11 48Q7 62 9 79Q12 84 17 80L19 67L34 59V51Z" fill={wood}/>
      <path d="M9 76L17 75V80L9 81Z" fill={gold}/>
      <path d="M22 55Q18 65 35 56L41 57" fill="none" stroke="#fdd592"/>
    </g>)}
    <path d="M7 47H93L90 58Q73 55 66 61H34Q27 55 10 58Z" fill={edge}/>
    <path d="M19 54H32L36 58H64L68 54H80" fill="none" stroke="#ffca7f"/>
    <path fill={edge} d="M3 44H97V51Q50 54 3 51Z"/>
    <path fill={wood} d="M12 29H88L97 45Q54 48 3 45Z"/>
    <path d="M19 34Q48 32 66 36T90 35M10 42Q32 43 32 40T70 41T92 43" fill="none" stroke="#ebb076" strokeWidth=".55"/>
    <path d="M9 49Q48 52 72 49T93 49M13 61L12 74M86 61L88 74M34 55H48M51 55H66" stroke="#f6bf7f" fill="none" strokeWidth=".7"/>
    <path fill={silk} d="M25 33L65 31L72 42L23 44Z"/>
    <path d="M62 40Q55 40 50 35L52 38L46 38Q40 37 38 35L43 38L39 40M54 38L51 40L47 39M42 37L43 35M46 38L45 41" stroke="#4e3434" strokeWidth=".85" fill="none"/>
    {[[39,35],[44,36],[51,35],[45,41]].map(([x,y])=>plum(x,y,.31))}
    <path d="M77 37Q79 36 81 37M74 38L75 38M64 30L66 12M83 30L81 14" stroke="#ffdcad" fill="none" strokeWidth=".55"/>
    <path fill={berry} d="M32 39H36V42H32Z" stroke="none"/>
    <ellipse cx="79" cy="39" rx="9" ry="4" fill={dark}/><ellipse cx="79" cy="37" rx="9" ry="3" fill="#7a6661"/>
    <ellipse cx="79" cy="37" rx="6" ry="2" fill={dark}/>
    <path d="M63 30L65 9H61L58 5Q74 7 89 5L86 9H82L84 30H87V33H60V30Z" fill={edge}/>
    <path d="M68 10H79V30H68Z" fill="#542c25"/>
    {[69,74,79].map((x,i)=><g key={x} transform={`translate(${x} ${9+i})`} strokeWidth=".7">
      <path d="M0-2V2" stroke={gold}/><path d="M-1 1H1V12H-1Z" fill={i===1 ? jade : gold}/>
      <path fill={silk} d="M-1 12Q-3 16 0 19Q2 15 1 12Z"/>
    </g>)}
    <path fill={jade} d="M14 20H26L24 33Q20 36 16 33Z"/>
    <path d="M19 23L13 7M20 21L20 4M22 23L27 6" stroke="#ab582e" strokeWidth="2"/>
    <path fill={dark} strokeWidth=".65" d="M13 11Q10 8 11 4Q15 6 15 10ZM26 10Q26 6 29 4Q30 9 28 11Z"/>
    <path stroke="#ffd785" d="M17 19L16 14M20 12V7M23 19L25 13M61 7H74" strokeWidth=".85"/>
    {plum(20,28,.85)}
  </>
}

function Bell({ gold, jade, silk, red, plum, light, edge }: Paint) {
  return <>
    <path d="M50 2V32M50 16C20 11 38-4 50 16C62-4 80 11 50 16L43 24M50 16L57 24" fill="none" stroke="#ba3230" strokeWidth="3"/>
    <g className="bronze-bell">
      <path d="M49 63L50 107" strokeWidth="3"/>
      <path fill={silk} d="M40 100Q50 104 62 99Q69 128 60 163Q46 164 36 154Q47 128 40 100Z"/>
      <path d="M44 151Q55 140 53 121L47 113M52 134L59 127" fill="none"/>
      {plum(48,117,1.4)}{plum(57,129,1.25)}{plum(46,143,.7)}
      <circle cx="50" cy="100" r="6" fill={red}/>
      <circle cx="50" cy="82" r="7.5" fill={jade}/>
      <path d="M17 69C32 62 14 26 50 24C86 26 68 62 83 69Q51 90 17 69Z" fill={gold}/>
      <path d="M34 34Q50 41 66 34M26 60Q51 72 74 60" fill="none" stroke="#995f31"/>
      <path d="M17 66Q50 82 83 66Q95 77 50 80Q5 77 17 66Z" fill={edge}/>
      <path d="M17 66Q50 81 83 66" stroke="#ffffcf" fill="none" strokeWidth="3"/>
      <path d="M38 29L45 22H55L62 29Q50 34 38 29Z" fill={jade}/>
      <circle cx="50" cy="19" r="6" fill={light}/>
      <path d="M35 38Q32 43 33 47M33 58L33 60M47 38L56 37M61 72L72 70M45 83Q48 86 50 85" fill="none" stroke="#fff7c6" strokeWidth="2"/>
      <path d="M41 151L55 155L54 158L45 156M45 110L57 112" stroke="#b57154" fill="none" strokeWidth=".8"/>
      {plum(50,51,2.3)}
        <path d="M50 108Q46 127 33 124M50 108Q54 127 67 124" stroke="#b63b39" strokeWidth="1.1" fill="none" opacity=".65" transform="translate(0 -26)"/>
      <path d="M50 87Q26 88 39 106M50 87Q76 88 62 106" stroke="#b63b39" strokeWidth="1.6" fill="none"/>
      <path d="M35 31Q50 38 65 31M27 63Q51 75 73 63" stroke="#fff5be" strokeWidth="1" strokeDasharray="1.2 2.1" fill="none"/>
      <path d="M29 45Q41 52 32 55L28 51M71 45Q59 52 68 55L72 51" fill="none" stroke="#98522a"/>
    </g>
  </>
}

function Sweets({ edge, gold, wood, berry, light, plum, jade, silk, shade, red }: Paint) {
  return <>
    <ellipse cx="50" cy="112" rx="50" ry="6" fill={shade} stroke="none"/>
    <path d="M11 12H89V112H82L77 105H23L18 112H11Z" fill={wood}/>
    <rect x="17" y="15" width="67" height="63" fill={edge}/>
    <path d="M19 20V36M82 19V51M19 52V70M20 50H51M59 21H80" fill="none" stroke="#663226" strokeWidth="2" opacity=".7"/>
    <path fill={red} d="M6 9L18 5Q51 12 82 5L94 9L89 16Q52 21 11 16Z"/>
    <path fill="none" d="M11 11Q50 18 89 11" stroke="#ffd68c"/>
    <path fill={wood} d="M16 43L58 42V49H16ZM16 76H84V82H16ZM53 17H58V76H53Z"/>
    <path fill="none" stroke="#faba73" strokeWidth=".8" d="M13 27Q15 52 13 87M87 48L87 77M20 46H49M18 78H70M72 78H79"/>
    <path fill={gold} d="M7 102H93V107H7ZM53 17H58V21H53ZM11 17H17V22H11ZM84 17H89V22H84Z"/>
    {[0,1].map(i=><g key={i} transform={'translate(0 '+(i*32)+')'}>
      <ellipse cx="35" cy="40" rx="16" ry="3" fill={jade}/>
      {[[34,31],[28,36],[41,36]].map(([x,y])=><g key={x} transform={`translate(${x} ${y})`} strokeWidth=".7">
        <path fill={i ? silk : light} d="M-7 0Q-9-3-5-4Q0-8 6-4Q9-3 7 2Q6 6-5 4Z"/>
        <ellipse cy="-2" rx="7" ry="3.5" fill={i ? '#ffdbea' : '#fff2b7'}/>
        {plum(0,-2,.57)}
      </g>)}
    </g>)}
    {[-14,1,15].map((a,i)=><g key={a} transform={`rotate(${a} 70 69)`}>
      <path d="M70 70V23" stroke="#fed39a"/>
      {[30,38,46].map(y=><g key={y} transform={'translate(70 '+(y+4*(i%2))+')'}>
        <circle r="4.6" fill={berry} strokeWidth=".8"/>
        <path d="M-3-1Q-2-3 0-3M2 2L2.5 1.6" stroke="#fff1cf" strokeWidth=".9" fill="none"/>
      </g>)}
    </g>)}
    <path d="M61 56H80Q76 66 78 72Q70 77 63 72Z" fill={jade}/>
    <ellipse cx="70.5" cy="56" rx="10" ry="2.6" fill={gold}/>
    <path d="M64 60L65 64M74 71L75 70M59 26L61 25" stroke="#fffddd" strokeWidth=".95"/>
    {plum(70,66,1)}
    {[17,51].map(x=><g key={x} transform={'translate('+x+' 84)'}>
      <rect width="32" height="16" rx="1" fill={red}/>
      <path d="M3 3H29V13H3Z" stroke="#ffdc88" fill="none" strokeWidth=".8"/>
      <path d="M4 5H7V7L10 8L7 9V11H4M28 5H25V7L22 8L25 9V11H28" fill="none" stroke="#f3bb74" strokeWidth=".6"/>
      <circle cx="16" cy="9" r="4" fill="none" stroke="#ffd784"/>
      <circle cx="16" cy="5" r="2.5" fill={gold}/>
    </g>)}
  </>
}

const drawings = {
  plum_screen: Screen, goldfish_bowl: Fish, music_box: Gramophone, incense_burner: Incense,
  plum_cushion: Cushion, ink_stand: Desk, wind_chime: Bell, snack_cabinet: Sweets,
}

export function WorkshopArt({ code, active, flipped, foreground }: {
  code: WorkshopCode; active?: boolean; flipped?: boolean; foreground?: boolean
}) {
  const paint = useLacquer()
  const Drawing = drawings[code]
  return <svg aria-hidden="true" viewBox={'0 0 100 '+heights[code]} className={'item-art workshop-art'+(active ? ' playing':'')}>
    {paint.defs}
    {foreground && <defs><clipPath id={paint.id+'front'}><path d="M0 37Q51 40 100 37V86H0Z"/></clipPath></defs>}
    <g stroke="#774438" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round"
      transform={flipped ? 'translate(100 0) scale(-1 1)' : undefined} clipPath={foreground ? paint.url('front') : undefined}>
      <Drawing {...paint}/>
    </g>
  </svg>
}
