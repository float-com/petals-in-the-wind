import { useLacquer, type Paint } from './Lacquer'
import type { Piece } from '../curios'

const newPieces = ['dragon', 'crimson', 'jade', 'bamboo', 'frost', 'spyglass', 'watch'] as const
export type RarePiece = (typeof newPieces)[number]
export const isRare = (code: Piece): code is RarePiece => newPieces.some(key => key === code)

function Dragon({ gold, red, dark, light, berry }: Paint) {
  return <>
    <g className="dragon-flame" strokeWidth="1.1">
      <path fill={red} d="M80 58C53 44 74 31 62 24Q72 24 72 31Q76 23 79 4L89 29Q94 25 92 13C109 39 94 42 99 45Q90 48 80 58Z"/>
      <path fill={gold} d="M80 4Q85 22 86 33L81 58L72 41L78 29Z"/>
      <path d="M89 33L94 27L92 34L96 32L91 39M69 32L65 28L71 38L76 40" fill="#ffb85b" stroke="none"/>
      <path d="M80 19L82 34L79 43" stroke="#fff9c5" fill="none"/>
    </g>
    <path fill={dark} d="M77 45C85 43 93 42 100 33Q100 43 94 48Q90 54 80 61Q74 56 64 55L59 43L69 47Z"/>
    <path fill={gold} d="M68 52Q51 45 60 32Q61 42 66 41Q59 31 62 20Q66 37 76 39L86 35L89 41L95 43L91 48L83 47L79 52L86 58L78 56Q72 52 72 47Z"/>
    <path fill={red} d="M74 41L86 39L82 46Z"/>
    <path d="M63 33Q66 40 73 41M75 39L86 36M76 54Q66 55 65 48" stroke="#ffeba5" strokeWidth="1.2" fill="none"/>
    <circle cx="81.6" cy="42" r="1.24" fill="#ffeca5" stroke="none"/>
    <path d="M85 46L93 46L90 50L88 48L85 50Z" fill="#fff6cd" strokeWidth=".75"/>
    <path fill="none" stroke="#e4a245" strokeWidth="1.3" d="M93 46Q105 46 101 55T109 56M87 48L94 54L100 52"/>
    <circle cx="80" cy="55" r="6.5" fill={light}/><circle cx="80" cy="55" r="4" fill={berry}/>
    <path d="M84 60C105 64 81 72 73 68Q61 65 72 61Q66 65 80 63C97 60 101 83 75 84C62 84 72 92 83 97Q55 90 71 81L87 74Q95 65 84 60Z" fill={gold} strokeWidth="1"/>
    <path d="M65 52L58 49L55 38L60 41M69 54L62 56L59 51M96 40L104 35L100 46L95 48" strokeWidth="1.1" fill={red}/>
    <path d="M67 36L66 31L71 35M71 41L66 42L71 44M91 42L93 43" stroke="#fff3bb" strokeWidth="1.3" fill="none"/>
    <path d="M75 80Q75 82 77 82L80 80L83 81L85 78L89 78L90 74M69 64L72 66L77 65L80 68L83 66" stroke="#e88e4b" strokeWidth=".75" fill="none"/>
    <path d="M88 63L90 68M87 72L90 75M81 77L83 82M74 80L76 84M68 84L72 85" stroke="#9c4629" strokeWidth="1.1" fill="none"/>
  </>
}

function Standard({ silk, gold, red, berry, light, plum }: Paint) {
  return <>
    <path fill={gold} d="M80 3C84 19 95 23 87 38L82 50H78L72 38Q65 28 80 3Z"/>
    <path fill={silk} d="M80 4L80 39L74 29Z"/>
    <path fill={red} d="M80 19L85 31L80 40L77 31Z"/>
    <path d="M73 29L80 10" stroke="#fffcef" strokeWidth="1.6"/>
    <g className="standard-fringe">
      <path d="M78 46Q51 45 57 62C64 81 45 77 42 96Q37 77 46 72L53 67Q44 39 78 46Z" fill={red}/>
      <path d="M82 46C93 35 104 42 104 52Q103 63 119 58Q115 73 99 66Q91 60 94 53Q97 42 82 51Z" fill={red}/>
      <path fill={red} d="M77 45Q57 55 66 73L68 67L72 77L77 67L81 83Q94 73 92 60L99 66Q97 50 84 45Z"/>
      <path d="M74 52Q65 59 69 66M79 54L81 71M84 52Q90 59 88 66M53 76L44 85M99 58Q104 65 112 62" fill="none" stroke="#ffb066" strokeWidth="1.2"/>
      <path fill={gold} d="M56 69L60 75L52 79L49 73ZM95 60L101 57L105 64L99 66Z"/>
    </g>
    <path d="M64 41L77 44L80 40L84 44L96 41L93 49L80 54L67 49Z" fill={gold}/>
    <circle cx="80" cy="46" r="7" fill={light}/>{plum(80,46,1.25)}
    <path d="M77 50C47 57 70 81 50 89Q66 86 68 75L73 59ZM86 51C112 76 78 78 109 87Q95 80 104 70L98 62L96 64Z" strokeWidth="1" fill={red}/>
    <path d="M60 63Q61 72 56 79M91 51Q97 57 94 62M64 47L73 49M89 47L93 45" stroke="#ffe59a" strokeWidth=".8" fill="none"/>
    <path d="M64 58C60 70 64 73 59 80M98 70L100 78M71 55L69 59M77 66L76 73M88 55L87 61" stroke="#ffc09a" strokeWidth="1" fill="none"/>
    <path d="M83 36L88 29L84 38M75 33L72 29" stroke="#fff6cc" strokeWidth=".9" fill="none"/>
    <circle cx="80" cy="31" r="2.4" fill={berry}/>
  </>
}

function Spear({ jade, gold, light, silk }: Paint) {
  return <>
    {[0,1].map(i=><g key={i} transform={i ? 'translate(160) scale(-1 1)':''}>
      <path fill={jade} d="M77 67Q51 51 54 26Q58 31 65 33L61 20L76 42Z"/>
      <path fill={gold} d="M74 69Q54 62 47 43L70 52L78 60Z"/>
      <path fill="#caffdd" stroke="none" d="M55 29Q61 42 71 48L64 36Z"/>
      <path d="M56 48L72 57" stroke="#fffad2" strokeWidth="1.4"/>
    </g>)}
    <path d="M80 3Q95 37 91 48L80 65L69 48Q67 35 80 3Z" fill={jade}/>
    <path d="M80 7L76 41L80 57L85 40Z" fill="#d5ffe1" stroke="#266b5a" strokeWidth="1"/>
    <path d="M80 20L84 40L80 49Z" stroke="none" fill="#57ac84"/>
    <path d="M66 49L71 58L80 54L89 58L94 49Q93 69 80 76Q67 69 66 49Z" fill={gold}/>
    <path fill={jade} d="M80 54L88 63L80 74L72 63Z"/>
    <path fill={silk} stroke="none" d="M80 56L81 62L75 63Z"/>
    <path fill="#438870" stroke="none" d="M62 30L60 41L66 47L69 46ZM97 32L99 40L89 49Z"/>
    <path d="M80 11L73 37L75 46M63 35L66 39M95 42L99 38" stroke="#e7fff1" strokeWidth="1.15" fill="none"/>
    <path d="M79 75Q64 78 69 92Q79 88 79 75ZM81 74Q96 74 94 85Q84 86 81 74Z" fill={jade} strokeWidth="1.1"/>
    <path d="M72 40L78 22L76 42L72 47ZM86 34L89 43L84 49Z" fill="#99ecbd" stroke="none"/>
    <path d="M81 104L84 110L80 116L76 110Z" fill={jade} strokeWidth=".9"/>
    <path d="M78 77L72 86M84 77L91 82M59 51L65 58M102 52L96 57" stroke="#ffedb5" strokeWidth="1" fill="none"/>
    <circle cx="80" cy="63" r="3.6" fill={light}/>
  </>
}

function Wanderer({ gold, red, jade, wood, light, plum }: Paint) {
  return <>
    <path d="M78 56C86 14 119 23 103 51" stroke="#a72429" fill="none" strokeWidth="3"/>
    <path d="M77 53C60 54 54 56 57 64Q67 63 77 53" fill={jade}/>
    <path d="M79 17Q46 9 48 44Q62 41 79 17ZM77 16Q60 4 43 17Q56 20 77 16ZM78 21Q64 37 72 46Q84 35 78 21" fill={jade}/>
    <path d="M52 38Q59 22 74 19M51 15L68 15" stroke="#ebffd4" fill="none" strokeWidth="1"/>
    <path d="M77 4L85 6L87 19L77 23Z" fill={gold}/>
    <path d="M80 23Q81 31 79 40M79 87L80 96M81 112L79 130" stroke="#456832" strokeWidth=".9" fill="none"/>
    <path fill={red} d="M77 52Q43 58 52 43Q61 29 77 53Q48 55 58 64Q62 65 74 52Z"/>
    <path d="M75 53Q58 72 60 89L65 82L70 87L68 71L81 55Z" fill={red}/>
    <path d="M71 76Q62 66 59 71Q61 81 75 79ZM86 111Q96 102 102 108Q97 117 86 111Z" strokeWidth="1.2" fill={jade}/>
    <path d="M58 45Q62 42 69 49L62 48M69 57L61 72M60 58Q61 61 66 60" fill="none" stroke="#ffb176" strokeWidth="1.5"/>
    <path d="M78 54Q89 38 93 37M107 33Q112 37 107 43" stroke="#ffab56" strokeWidth=".9" fill="none"/>
    <g className="lucky-gourd">
      <path fill={wood} d="M97 46H109L107 55H99Z"/>
      <rect x="96" y="51" width="14" height="3" rx="1.5" fill={gold} strokeWidth="1"/>
      <path fill={light} d="M99 52Q87 61 95 70C62 99 132 102 111 71Q118 60 107 52Z"/>
      <path fill={red} d="M93 66Q103 69 112 66L113 72Q102 76 92 72Z"/>
      <path fill="none" d="M96 61L99 58M91 81L94 76" stroke="#fff4c7" strokeWidth="2.3"/>
      <path d="M95 69Q105 73 109 70M97 90Q104 93 110 89" stroke="#ffe7a4" strokeWidth=".95" fill="none"/>
      {plum(103,82,1.35)}
    </g>
  </>
}

function Crystal({ gold, url, jade, light }: Paint) {
  return <>
    <g stroke="#5c5572" strokeWidth="1.3">
      {[0,60,120,180,240,300].map(angle=><g key={angle} transform={'rotate('+angle+' 80 38)'}>
        <path fill={url('ice')} d="M80 3L88 19L80 37L72 19Z"/>
        <path fill="white" stroke="none" opacity=".85" d="M80 6V25L75 19Z"/>
        <path d="M81 26L85 20L80 32Z" fill="#388bbb" stroke="none"/>
        <path d="M80 35L93 17L91 27L96 24L93 32Z" fill={jade}/>
        <path d="M80 5L86 18L80 16L75 18ZM80 23L85 20L80 32" fill="#bceaff" stroke="#5197c2" strokeWidth=".5" opacity=".75"/>
        <path d="M80 10L81 14L85 15L81 16L80 20L79 16L76 15L79 14Z" fill="#fff" stroke="none"/>
        <circle cx="94" cy="15" r="2.5" fill={light}/>
      </g>)}
    </g>
    <path d="M80 17L84 30L98 28L89 38L98 48L84 46L80 59L76 46L62 48L71 38L62 28L76 30Z" fill={gold}/>
    <path d="M76 71Q66 95 54 83L61 81L58 70Q68 81 76 71M84 71Q99 88 105 75L99 75L102 63Q91 75 84 71" fill={url('ice')} strokeWidth="1.1"/>
    <path d="M80 71L87 77L80 86L73 77Z" fill={gold}/>
    <path d="M80 73L83 77L80 81L77 77Z" fill={url('ice')} strokeWidth=".85"/>
    <path d="M63 77L69 78M90 76L97 74M80 88V98" stroke="#eafaff" strokeWidth="1.15" fill="none"/>
    <circle cx="80" cy="38" r="10" fill={url('ice')}/>
    <path d="M80 31L82 36L88 38L82 40L80 46L78 40L73 38L78 36Z" fill="white" stroke="none"/>
  </>
}

function Glass({ gold, edge, wood, silk, jade, red, dark, url, plum }: Paint) {
  return <>
    <path d="M63 15H97L91 68H69Z" fill={gold}/>
    <path d="M68 47H93L90 99H70Z" fill={wood}/>
    <path d="M70 97H90L87 128H73Z" fill={gold}/>
    <path d="M73 127H87V148H73Z" fill={dark}/>
    {[34,44,49,95,101,126,143].map((y,i)=><rect key={i} x={i<=2?64:i<5?67:70} y={y} width={i<=2?32:i<5?26:20} height="5" rx="2" fill={i===1?edge:gold}/>)}
    <path d="M60 15V29Q80 37 100 29V15Z" fill={gold}/>
    <ellipse cx="80" cy="16" rx="20" ry="9.7" fill={gold}/>
    <ellipse cx="80" cy="16" rx="16" ry="7" fill={url('ice')}/>
    <path d="M70 16Q75 10 83 13M74 59V77M79 108V120" stroke="#fffbd0" strokeWidth="2.2" fill="none"/>
    <path fill={red} d="M68 63L91 74V82L68 71Z"/>
    <path fill="none" stroke="#fcce68" d="M87 80Q86 96 103 96L110 85"/>
    <path d="M87 80Q87 99 106 98L110 91" stroke="#74462e" strokeWidth="1.15" fill="none"/>
    <path d="M86 80Q86 98 105 97L110 91" stroke="#ffcd59" strokeWidth="1.4" fill="none"/>
    <path d="M72 38H87M72 44H89M75 130V140M79 130V140M83 130V140" stroke="#fff5b1" strokeWidth="1" fill="none"/>
    <circle cx="92" cy="89" r="4" fill={jade}/>
    <path d="M94 91L101 100" stroke="#ffd37b" strokeWidth="1.4"/>
    <path d="M76 70L80 73L84 72L88 77M76 90L79 87L83 90L86 87" stroke="#f1a457" strokeWidth=".85" fill="none"/>
    <path d="M87 18L92 17M64 24L69 26M71 45L72 45" stroke="#fff6c4" strokeWidth="1.5"/>
    <g transform="translate(103 100) rotate(-23)" strokeWidth="1.5">
      <path d="M-4 4L-24-17L-7-10L-2-4L20-26L17-1L5 6Z" fill={silk}/>
      <path d="M-6-1L-19-7L-26 0L-19-3L-9 9L3 13L23 5L3 5Z" fill={silk}/>
      <path d="M-7-1L-2 9L22 21L7 3L5-3Z" fill={gold}/>
      <path d="M4 2L18-21L9 0ZM-14-4L-10 5L0 9Z" fill="#d46a4f" stroke="none"/>
      {plum(1,1,.65)}
    </g>
  </>
}

function Watch({ gold, edge, silk, jade, light, red, dark, plum }: Paint) {
  return <>
    <path d="M68 53C36 34 19 43 18 65S25 105 49 108" stroke="#774438" strokeWidth="5" fill="none"/>
    <path d="M68 53C36 34 19 43 18 65S25 105 49 108" stroke="#ffda7a" strokeWidth="3.8" fill="none" strokeDasharray="2 3.5"/>
    <path d="M32 106L17 125Q13 136 21 140Q28 144 33 137L49 118Z" fill={edge}/>
    <path d="M31 110L36 104L49 117L43 123Z" fill={gold}/>
    <path d="M20 133L30 121M26 135L34 125" stroke="#f9c58e" strokeWidth="1.4" fill="none"/>
    <circle cx="49" cy="97" r="27" fill={gold}/>
    <circle cx="49" cy="97" r="21" fill={jade}/>
    <path fill="none" stroke="#fffade" d="M34 96Q36 84 47 82M37 108L51 90" strokeWidth="3"/>
    <g transform="rotate(16 95 77)">
      <circle cx="95" cy="23" r="13" strokeWidth="4" fill="none" stroke="#9a4c2a"/>
      <circle cx="95" cy="23" r="13" strokeWidth="2.2" fill="none" stroke="#ffca68"/>
      <rect x="86" y="26" width="18" height="13" rx="4" fill={edge}/>
      <circle cx="95" cy="81" r="48" fill={edge}/>
      <circle cx="95" cy="77" r="48" fill={gold}/>
      <circle cx="95" cy="77" r="41" fill={silk}/>
      {Array.from({length:12},(_,i)=><path key={i} d={i%3?'M95 39V43':'M95 39V46'} transform={'rotate('+i*30+' 95 77)'} stroke={i%3?'#ad6742':'#8b4230'} strokeWidth={i%3?1.5:3}/>)}
      <circle cx="95" cy="77" r="43.8" stroke="#fff7be" strokeWidth="1.16" strokeDasharray="1.5 2.35" fill="none"/>
      {Array.from({length:60},(_,i)=><path key={i} d="M95 39V40.6" transform={'rotate('+i*6+' 95 77)'} stroke="#ac7a4a" strokeWidth=".65"/>)}
      <path fill="#bc844c" stroke="none" d="M114 56L115 61L120 62L115 63L114 69L113 63L108 62L113 61ZM70 77L71 80L74 81L71 82L70 85L69 82L66 81L69 80Z"/>
      <path d="M73 72Q89 56 112 58Q97 59 95 74Q100 88 116 85Q89 99 73 72" fill={light} stroke="none" opacity=".72"/>
      <path d="M84 95C74 84 81 82 87 92C85 81 92 83 91 94C98 90 103 95 102 100C110 97 108 107 102 104L99 108H86L87 104Q75 102 84 95Z" fill="#fffcf3" strokeWidth="1.2"/>
      <path d="M91 107Q92 100 98 102M88 96L90 97" fill="none" strokeWidth=".8"/>
      <path d="M82 89L85 93M89 89L89 92" stroke="#f29583" strokeWidth="1.1"/>
      <path d="M67 59Q78 43 100 46" stroke="#fff" opacity=".7" strokeWidth="2.5" fill="none"/>
      <circle cx="85" cy="98" r="1.3" stroke="none" fill={dark}/>
      <path d="M94 76L80 61L86 61L98 75Z" fill={dark}/>
      <g className="moon-hand"><path d="M94 86L95 47L97 86Z" fill={red} strokeWidth="1.2"/></g>
      <circle cx="95" cy="77" r="4.5" fill={gold}/>
      {plum(56,58,1.5)}{plum(133,98,1.5)}
    </g>
  </>
}

const art = { dragon: Dragon, crimson: Standard, jade: Spear, bamboo: Wanderer, frost: Crystal, spyglass: Glass, watch: Watch }

export function RareArt({ code, mounted }: { code: RarePiece; mounted?: boolean }) {
  const paint = useLacquer()
  const Drawing = art[code]
  const pole = code !== 'watch' && code !== 'spyglass'
  const shaft = code === 'jade' || code === 'bamboo' ? paint.jade : code === 'frost' ? paint.url('ice') : code === 'dragon' ? paint.dark : paint.red
  return <svg className="curio-illustration" aria-hidden viewBox="0 0 160 160" width={mounted ? 160 : undefined} height={mounted ? 160 : undefined}
    stroke="#774438" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none">
    {paint.defs}
    <defs><linearGradient id={paint.id+'ice'} x2=".94" y2=".2">
      <stop stopColor="#5469a3"/><stop offset=".25" stopColor="#92e1ff"/><stop offset=".44" stopColor="#f5ffff"/>
      <stop offset=".73" stopColor="#72c8e8"/><stop offset="1" stopColor="#65539b"/>
    </linearGradient></defs>
    <g transform={'rotate('+(code === 'watch' ? 0 : mounted ? 80 : 34)+' 80 80)'}>
      <ellipse cx="84" cy="85" rx={code==='watch'?75:26} ry="72" fill={paint.shade} stroke="none" opacity=".43"/>
      {pole && <>
        <path d="M76 15H84L83 145L80 154L77 145Z" fill={shaft}/>
        <path d="M79 61V136" stroke={code==='bamboo'?'#d5f59b':'#ffc57a'} strokeWidth="1.1"/>
        {(code==='bamboo' ? [21,49,79,113,142] : code==='jade' ? [91,96,120,142] : [48,69,102,108,136,142]).map((y,i)=><rect key={i} x="74.8" y={y} width="10.4" height="4" rx="1" fill={code==='bamboo' ? paint.jade : paint.gold} strokeWidth="1.2"/>)}
        <path d="M77 138L81 139" stroke="#fff4ae" strokeWidth="1"/>
        <path fill={paint.gold} d="M75 143L80 156L85 143Z"/>
        {code==='bamboo' ? <path d="M76 79L70 75M84 113L90 107" stroke="#49715c"/> :
          code==='jade' ? <path d="M80 98L88 110L80 122L72 110Z" fill={paint.gold}/> :
          code==='frost' ? [108,114,120,126].map(y=><path key={y} d={`M77 ${y}l6 4`} stroke="#eeeaff" strokeWidth="2"/>) :
          <path d="M77 115L83 120L77 125L83 130" stroke="#ffce83" strokeWidth="1.2"/>}
      </>}
      <Drawing {...paint}/>
    </g>
  </svg>
}
