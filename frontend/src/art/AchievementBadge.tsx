import { useId } from 'react'

const ink = '#754031'
const cream = '#fff6db'
const sun = '#ffce71'
const ruby = '#d9555a'
const jade = '#88bca2'
const coral = '#fc9480'

function PetalSeal({ transform }: { transform: string }) {
  return <g transform={transform}>
    <path fill={coral} d="M-6-8C-9-22 10-21 6-8 18-14 24 2 10 4 18 15 3 22 0 11-8 22-19 12-10 4-24 2-18-14-6-8Z"/>
    <path d="M0 0v-9m0 9-8-2m8 2-4 7m4-7 5 7M0 0l8-3" stroke="#ae4843" strokeWidth="1.8"/>
    <circle r="3.8" fill={sun} strokeWidth="1.8"/>
  </g>
}

function Emblem({ code }: { code: string }) {
  switch (code) {
    case 'sealed':
      return <g transform="rotate(-6 60 55)">
        <path d="M32 36Q57 23 87 32L91 78Q57 89 29 76Z" fill="#f7ce99"/>
        <path d="M33 36L60 63L87 32M30 76L51 56M89 77L69 55"/>
        <circle cx="60" cy="57" r="18" fill={ruby}/>
        <path d="M53 51C54 38 74 46 65 55Q60 57 60 61M60 68h.2" stroke={cream} strokeWidth="4.5"/>
      </g>
    case 'lantern_chain':
      return <g>
        <path d="M30 34Q61 46 89 27M44 39V51M73 35V44" strokeWidth="4"/>
        <path fill={ruby} d="M30 62Q30 43 44 45Q60 43 59 61Q59 75 44 75Q30 75 30 62Z"/>
        <path d="M34 51H55M33 68H55M44 75V84M37 84H51" strokeWidth="3"/>
        <path fill={sun} d="M66 65V28L87 22V36L74 40V68C72 81 53 77 55 69Q55 62 66 65Z"/>
        <PetalSeal transform="translate(44 60) scale(.42)"/>
        <path d="M27 43L23 39M85 49L92 47M86 56L93 58" stroke={ruby}/>
      </g>
    case 'wisp_stack':
      return <g>
        <path fill="#bbddc7" d="M26 72Q20 57 36 59Q38 44 51 55Q77 36 82 60Q104 57 94 77L34 81Z"/>
        <path fill={cream} d="M35 52Q34 24 60 29Q86 28 82 53Q97 65 79 62L83 75Q42 77 37 63Q22 67 35 52Z"/>
        <path d="M44 50l6-4m17 0 6 4m-20 6q7 10 13 0" strokeWidth="3"/>
        <path d="M48 34L42 20L54 25L61 15L68 25L80 20L74 35Z" fill={sun}/>
        <path d="M41 57h5m25 0h6" stroke={coral} strokeWidth="4"/>
      </g>
    case 'golden_wisp':
      return <g>
        <path d="M45 31Q60 4 75 31M60 73V91M55 87V90M65 87V90"/>
        <path d="M42 32Q15 52 42 74H78Q106 52 78 32Z" fill={sun}/>
        <path d="M50 33Q36 54 51 74M68 33Q86 56 68 74" stroke="#c97438"/>
        <path d="M41 26H80V33H41ZM39 72H81V80H39Z" fill={ruby}/>
        <path d="M46 54C41 33 77 31 73 54L79 63L71 60L74 67Q50 66 46 59L39 62Z" fill={cream}/>
        <path d="M52 49L55 52M67 49L64 52M56 57Q60 61 63 57"/>
        <path d="M28 30L27 21M22 26H33M91 67V77M86 72H96" stroke={ruby}/>
      </g>
    case 'six_games':
      return <g transform="rotate(-14 60 54)">
        <path d="M31 39L77 24L90 68L46 84Z" fill={ruby}/>
        <rect x="27" y="34" width="65" height="44" rx="7" fill={cream}/>
        <path d="M33 41H87V71H33Z" stroke="#ce9250" strokeDasharray="4 4"/>
        {[44,60,76].map((x, i) => <g key={x} fill={[coral,jade,sun][i]}>
          <circle cx={x} cy="49" r="5"/><circle cx={x} cy="63" r="5"/>
        </g>)}
      </g>
    case 'pair_sleuth':
      return <g>
        <rect transform="rotate(-16 42 48)" x="27" y="29" width="34" height="49" rx="5" fill={jade}/>
        <rect transform="rotate(12 69 50)" x="49" y="25" width="35" height="51" rx="5" fill={cream}/>
        <PetalSeal transform="translate(39 46) scale(.51)"/>
        <path d="M73 64L91 82" strokeWidth="10"/><path d="M73 64L91 82" stroke={ruby} strokeWidth="5"/>
        <circle cx="63" cy="52" r="18" fill="#f5fcfc"/>
        <PetalSeal transform="translate(63 52) scale(.75)"/>
      </g>
    case 'snow_ink_gift':
      return <g transform="rotate(-9 60 50)">
        <path d="M32 51Q18 35 29 29Q48 33 47 59M75 58Q80 36 94 39Q97 54 75 58" fill={jade}/>
        <path d="M28 47L51 85L73 82L91 46L63 56Z" fill="#ce9a91"/>
        <path d="M46 84L43 48L74 65L76 81Z" fill={cream}/>
        <path d="M49 28C54 13 65 21 63 32C81 32 72 50 61 46C55 63 41 55 45 45C25 46 30 25 49 28Z" fill="#fffefd"/>
        <path d="M65 39C70 22 86 26 82 39C101 42 86 59 78 53C72 65 59 63 60 52C43 50 53 36 65 39Z" fill="#563f52" stroke={sun}/>
        <circle cx="52" cy="38" r="5" fill={sun}/><circle cx="71" cy="46" r="5" fill={sun}/>
        <path d="M60 70Q31 53 42 77L60 71L78 77Q90 54 60 70Z" fill={ruby}/>
      </g>
    case 'three_bouquets':
      return <g>
        <path d="M60 47Q35 15 48 11Q70 6 62 44M53 50Q19 26 21 51Q23 68 57 56M64 49Q94 20 99 47Q102 67 65 56" fill={jade}/>
        <path d="M57 55L30 76L45 78L47 90L62 59L76 87L79 76L93 72L64 50Z" fill={ruby}/>
        <path d="M34 51Q43 47 56 53M77 49L87 45M55 39L54 25" stroke={cream}/>
        <PetalSeal transform="translate(59 51) scale(1.1)"/>
      </g>
    case 'three_books':
      return <g transform="rotate(5 60 50)">
        <path d="M35 29H84Q95 35 84 45H35Z" fill={coral}/>
        <path d="M82 45H32Q20 53 32 62H82Z" fill={jade}/>
        <path d="M31 62H88Q101 72 88 80H31Z" fill="#97628b"/>
        <path d="M35 33H80V41H35ZM37 49H82V58H37ZM31 66H83V76H31Z" fill={cream} strokeWidth="1.3"/>
        <path d="M45 54H54V86L50 81L45 86Z" fill={ruby}/>
        <PetalSeal transform="translate(77 35) scale(.82)"/>
      </g>
    case 'nine_secrets':
      return <g>
        <circle cx="60" cy="54" r="34" fill="#5c516d"/>
        <path d="M38 63L43 36L71 28L60 51L81 54L64 76L52 62L32 49M64 76L90 68" stroke={jade} strokeWidth="1.8"/>
        {[[38,63],[43,36],[71,28],[60,51],[81,54],[64,76],[52,62],[32,49],[90,68]].map(([x,y], i) =>
          <path key={x} transform={'translate(' + x + ' ' + y + ') scale(' + (i === 3 ? 1.6 : .8) + ')'}
            d="M0-8L3-2L9 0L2 3L0 9L-3 2L-9 0L-2-3Z" strokeWidth="1.6" fill={sun}/>)}
      </g>
    case 'study_trio':
      return <g>
        <path d="M29 30H89V71Q48 80 29 68Z" fill={cream}/>
        <path d="M41 39H72M41 47H58M41 54H76" stroke="#b58061"/>
        <path d="M73 42L91 20L97 27L78 48L67 52Z" fill={ruby}/>
        <ellipse cx="60" cy="75" rx="40" ry="9" fill="#c98249"/>
        {[35,60,85].map((x, i) => <g key={x} transform={'translate(' + x + ' 65)'}>
          <path d="M-10-4Q0-8 10-4L6 11H-6Z" fill={[jade,coral,sun][i]}/>
          <ellipse cy="-4" rx="10" ry="3" fill={cream}/>
        </g>)}
      </g>
    case 'three_portraits':
      return <g>
        <path d="M20 41L55 23L78 66L43 84Z" fill={jade}/>
        <path d="M63 25L101 36L84 82L46 71Z" fill={coral}/>
        <rect x="36" y="27" width="47" height="58" rx="3" fill={cream}/>
        <path d="M42 34H77V71H42Z" fill={sun}/>
        <path d="M53 41L60 47L67 41L76 48L71 53L67 51L72 64H48L53 51L49 53L43 47Z" fill={ruby}/>
        <path d="M59 78H72" stroke="#b67756"/>
      </g>
    case 'four_roads':
      return <g>
        <path d="M56 23H64L66 82H55Z" fill="#c57b44"/>
        {[0,1,2,3].map(i => <g key={i} transform={'translate(0 ' + (i*14+23) + ')' + (i%2 ? ' translate(120 0) scale(-1 1)' : '')}>
          <path d="M45 0H83L93 7L83 14H45Z" fill={[coral,jade,sun,cream][i]}/>
          <path d="M54 7H71" strokeWidth="2"/>
        </g>)}
        <path d="M37 84Q44 73 54 81Q66 72 79 84Z" fill={jade}/>
      </g>
    case 'first_feed':
      return <g>
        <path d="M49 37q-7-5-1-11m14 9q-5-6 0-12" stroke="#b8744c"/>
        <path d="M40 55q-9-8 5-14l7-4 11 8 3 13" fill={cream}/>
        <path d="M56 55q-3-11 13-16l4-5q2 6 9 11l1 14" fill="#ffdcad"/>
        <path d="M76 53 88 27m-5 27 12-21" strokeWidth="4" stroke="#914937"/>
        <path d="M47 71v9q14 5 27 0v-9" fill={sun}/>
        <path d="M28 51q31 5 64 0-3 27-31 27T28 51Z" fill={ruby}/>
        <path d="M36 59q14 4 48 1" stroke={cream}/>
        <PetalSeal transform="translate(61 66) scale(.57)"/>
      </g>
    case 'intimacy_50':
      return <g transform="rotate(-7 60 55)">
        <path fill="#ffdeae" d="M29 43q30-6 61-2l2 38-63 1Z"/>
        <path fill={cream} d="M29 43 60 65 90 41Q62 27 29 43Z"/>
        <path d="m30 78 23-19m16 1 22 17" stroke="#b16c49"/>
        <path fill={ruby} d="M61 60C50 42 32 64 61 78 91 57 69 46 61 60Z"/>
        <path fill={coral} d="M59 29C48 12 31 31 59 48 86 27 67 17 59 29Z"/>
        <path d="M48 28q3-3 6 0m1 33-3 1" stroke={cream}/>
        <path d="M37 30 31 25m49 9 7-6" stroke="#c97344"/>
      </g>
    case 'streak_3':
      return <g transform="rotate(5 60 52)">
        <path fill={sun} d="M31 37h59l-1 47-55-1Z"/>
        <path fill={cream} d="M33 34h56l-1 42q-22 7-56 2Z"/>
        <path fill={ruby} d="M32 48V35q-1-5 6-5l43-2q9 0 9 5v14Z"/>
        <path d="M44 24v13m30-13v13" strokeWidth="5"/>
        <path d="M52 57C60 48 76 56 60 63 78 60 65 80 52 70" stroke={ruby} strokeWidth="4.5"/>
        <PetalSeal transform="translate(84 72) scale(.72)"/>
      </g>
    case 'first_outing':
      return <g>
        <path d="M33 70 30 36 51 29 72 37 89 31 92 70 71 77 50 71Z" fill={cream}/>
        <path d="M50 30v39m22-31-1 38" stroke="#d79866"/>
        <path d="M39 62q-3-9 6-6t14 1q5-1 6-10" stroke={ruby} strokeDasharray="3 5"/>
        <path d="M69 54C90 37 84 23 69 23 51 23 51 42 69 54Z" fill={ruby}/>
        <circle cx="69" cy="36" r="5" fill={cream}/>
        <path fill={jade} d="M57 77q-22 10-24-9 17-4 24 9Z"/>
        <path d="M42 73q16 4 22 13"/>
      </g>
    case 'ghost3':
      return <g transform="rotate(-7 60 55)">
        <path d="M36 51C32 18 84 15 83 51 99 60 90 71 80 63q-5 9 4 18-30 6-46-18C23 72 18 60 36 51Z" fill="#fffefa"/>
        <path d="M43 65q15 14 33 10" stroke="#f1cfbe" strokeWidth="4"/>
        <path d="m42 44 5 2-5 1m30-3-5 2 5 1" strokeWidth="3.4"/>
        <path fill={coral} d="M52 50h10q-5 13-10 0Z"/>
        <path d="M39 53h6m25-1h6" stroke="#ffa89d" strokeWidth="4"/>
        <PetalSeal transform="translate(78 34) scale(.69)"/>
        <path d="M35 28v-9m-5 5h10" stroke="#cd8445"/>
      </g>
    case 'harvest10':
      return <g>
        <path d="M39 58C34 14 84 11 82 57" strokeWidth="6" stroke="#a66342"/>
        <path d="M34 58Q20 53 26 39q19 4 18 16m27-6q7-20 24-13-5 18-24 13Z" fill={jade}/>
        <PetalSeal transform="translate(48 48) scale(.93)"/>
        <PetalSeal transform="translate(76 50) scale(1.08)"/>
        <PetalSeal transform="translate(60 54) scale(.72)"/>
        <path d="M32 59q28 6 58 0L80 80q-26 5-40 0Z" fill="#ebb064"/>
        <path d="M39 69q21 4 44 0M45 62l5 18m10-17v17m13-18-4 18" stroke="#a65d3b" strokeWidth="2"/>
        <path d="M32 58q27 4 57 0" strokeWidth="5"/>
      </g>
    case 'cook5':
      return <g>
        <path d="M46 51Q29 54 29 39q1-13 16-10C53 17 69 18 76 31 94 25 91 51 75 51Z" fill="#fffef5"/>
        <path fill={cream} d="M44 46v14h30V45"/>
        <path d="M54 49 51 36m14 12 1-10" stroke="#d5ad89"/>
        <path fill={ruby} d="M37 57h45l-4 22q-17 7-36 1Z"/>
        <path d="M40 64h40m-31 4 2 10m9-11v12m11-12-2 11" stroke={sun}/>
        <PetalSeal transform="translate(78 52) scale(.72)"/>
      </g>
    case 'work3':
      return <g transform="rotate(7 60 54)">
        <path fill="#cf7d50" d="M31 31h56l4 50q-34 5-60 0Z"/>
        <path fill={cream} d="M38 35h42l2 41-43 1Z"/>
        <path fill={sun} d="M46 28h9q1-10 11-2l1 2h7v12H46Z"/>
        <path d="m45 50 4 4 8-8m-12 19 4 4 8-8" stroke="#428a72" strokeWidth="3.6"/>
        <path d="M62 50h11M61 65h6"/>
        <path d="m70 76 2-13 17-26q10-2 10 6L80 71Z" fill={ruby}/>
        <path d="m73 63 7 7m6-27 8 6" stroke={cream}/>
      </g>
    case 'photo10':
      return <g transform="rotate(-6 60 54)">
        <path d="M34 40v-6h11v6m6 0 4-11h18l4 11" fill={ruby}/>
        <rect x="27" y="39" width="66" height="39" rx="7" fill="#6f928c"/>
        <path d="M28 50v-6q0-5 6-5h51q7 0 7 6v5Z" fill={cream}/>
        <circle cx="61" cy="60" r="18" fill={sun}/>
        <circle cx="61" cy="60" r="12" fill="#805368"/>
        <path d="M54 60q2-7 7-7" stroke={cream} strokeWidth="4"/>
        <circle cx="81" cy="45" r="3.5" fill={ruby} strokeWidth="1.5"/>
        <path d="M87 17q1 10 10 10-9 3-10 11-2-8-11-11 8-1 11-10Z" fill={sun}/>
      </g>
    case 'fourteen_curios':
      return <g>
        <path d="M60 23L90 35V71L60 90L30 71V35Z" fill={jade}/>
        <path d="M60 28L84 39V68L60 84L36 68V39Z" stroke={sun} fill="none"/>
        {[0,1,2,3,4,5,6].map(i=><g key={i} transform={'rotate('+i*360/7+' 60 55)'}>
          <path fill={sun} d="M60 33L65 42L60 52L55 42Z"/><circle cx="60" cy="29" r="3" fill={cream}/>
        </g>)}
        <path d="M36 42L38 49L36 56L34 49ZM84 42L86 49L84 56L82 49Z" stroke="none" fill={cream}/>
        <circle cx="60" cy="55" r="14" fill={ruby} stroke={cream} strokeWidth="1.2"/>
        <PetalSeal transform="translate(60 55) scale(.62)"/>
      </g>
    case 'armory_master':
      return <g>
        <path d="M23 32Q60 39 97 32L89 46H31Z" fill={ruby}/>
        <path fill={sun} d="M33 46H41V80H79V46H87V80H92V86H28V80H33Z"/>
        {[1,-1].map(i=><path key={i} d="M56 55L60 25L64 55L60 62Z M58 61H62V79H58Z M51 57H69V61H51Z"
          transform={'rotate('+i*34+' 60 60)'} fill={cream}/>)}
        <path d="M32 37Q60 44 88 37M39 49V65M81 49V65" stroke={cream} fill="none" strokeWidth="1.5"/>
        <path d="M36 71V75M84 71V75M39 83H70M77 83H85" stroke={cream} strokeWidth="1.4"/>
        <path d="M23 32L23 49M97 32V49" strokeWidth="1.5"/>
        <circle cx="23" cy="50" r="3" fill={ruby}/><circle cx="97" cy="50" r="3" fill={ruby}/>
        <PetalSeal transform="translate(60 62) scale(.53)"/>
      </g>
    case 'seven_curios':
      return <g>
        <path fill={ruby} d="M26 28H94V79H26Z"/>
        <path fill={cream} d="M32 34H88V70H32Z"/>
        <path fill={sun} d="M23 71H97V80H23ZM28 81H39V88H28ZM81 81H92V88H81Z"/>
        <path strokeWidth="5" d="M40 60L73 47"/>
        <PetalSeal transform="translate(75 47) scale(.95)"/>
      </g>
    case 'harbor_lights':
      return <g>
        <path fill={jade} d="M26 67Q33 61 43 67T60 67T77 67T94 67Q78 97 51 92Q35 88 26 67Z"/>
        <path d="M42 76Q49 72 56 76T78 74M52 84H66" stroke={cream}/>
        <path fill={ruby} d="M39 25Q60 15 81 25L78 56Q60 64 42 56Z"/>
        <path fill={sun} d="M49 23Q45 41 51 55L69 55Q76 36 71 22Z"/>
        <path d="M42 29Q59 24 78 28M46 52Q60 55 75 52M51 60L60 69L69 60M60 67V74" strokeWidth="2"/>
        <PetalSeal transform="translate(60 40) scale(.51)"/>
      </g>
    case 'story5':
      return <g>
        <path fill={ruby} d="m29 37 32 6 29-6 4 43q-20-3-33 5-13-7-35-5Z"/>
        <path fill={cream} d="M31 32q16-5 29 4 13-8 29-4l1 42q-17-3-30 6-12-8-31-6Z"/>
        <path d="M60 36v43M37 46l15 3m-15 6 15 3m-15 6 10 2m22-20 13-3m-13 13 13-3" stroke="#b57451" strokeWidth="2"/>
        <path d="M64 33 73 30v32l-5-5-4 6Z" fill={ruby}/>
        <PetalSeal transform="translate(82 69) scale(.78)"/>
      </g>
    case 'wardrobe4':
      return <g>
        <path d="M52 28C52 14 76 20 60 34v4M32 45l28-8 28 8" strokeWidth="4"/>
        <path d="M47 35q12 10 25 0l18 9 5 15-15 6-5-8 5 25q-21 4-41 0l5-26-6 9-14-6 5-15Z" fill="#cd5869"/>
        <path d="M47 35q3 12 13 17 10-6 12-17l-12 5Z" fill={cream}/>
        <path d="M59 53v29m-18-6q18 3 37 0M27 53l13 6m39-1 12-6" stroke={sun}/>
        <PetalSeal transform="translate(69 62) scale(.65)"/>
      </g>
    case 'bond100':
      return <g>
        <path d="M57 46Q46 20 29 29C12 41 40 63 59 54q12-34 30-26 24 14-21 31" fill={ruby}/>
        <path d="M37 42q12-8 23 13 16-26 24-11" stroke="#f99b78"/>
        <path d="M60 51q-4 19-23 30m23-28q13 8 19 27" stroke={ruby} strokeWidth="6"/>
        <path d="M39 80Q24 78 29 64q15 5 10 16Zm40 0q-6-12 9-17 7 12-9 17Z" fill={jade}/>
        <PetalSeal transform="translate(60 54) scale(1.26)"/>
        <path d="M56 51q3-4 5 0 5-6 6 0 0 4-6 7-5-3-5-7Z" fill={cream} strokeWidth="1.4"/>
      </g>
    default:
      return <PetalSeal transform="translate(60 54) scale(1.65)"/>
  }
}

export function AchievementBadge({ code }: { code: string }) {
  const id = 'medal' + useId().replace(/:/g, '')
  const ribbon = ['first_outing', 'harvest10', 'photo10', 'study_trio', 'four_roads', 'snow_ink_gift', 'pair_sleuth'].includes(code) ? '#66a794'
    : ['ghost3', 'story5', 'wardrobe4', 'wisp_stack', 'nine_secrets', 'three_books', 'three_portraits'].includes(code) ? '#a67796' : ruby
  return <svg viewBox="0 0 120 126" width="100%" height="100%" aria-hidden="true" fill="none"
    stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+'-rim'} x1=".14" x2=".78" y2="1">
        <stop stopColor="#fff4b2"/><stop offset=".29" stopColor="#eeab55"/>
        <stop offset=".52" stopColor="#ffe887"/><stop offset=".83" stopColor="#d9793b"/><stop offset="1" stopColor="#a94831"/>
      </linearGradient>
      <linearGradient id={id+'-silk'} x1="0" x2="1" y2=".26">
        <stop stopColor={ribbon}/><stop offset=".35" stopColor="#733b44"/><stop offset=".68" stopColor={ribbon}/><stop offset="1" stopColor="#8c4644"/>
      </linearGradient>
      <radialGradient id={id+'-enamel'} cx=".36" cy=".31" r=".76">
        <stop stopColor="#fffcef"/><stop offset=".72" stopColor="#ffedbd"/><stop offset="1" stopColor="#ebad68"/>
      </radialGradient>
    </defs>
    <path d="M30 79 18 115l19-6 10 13 15-34 13 34 10-14 18 6-14-37Z" fill={'url(#'+id+'-silk)'}/>
    <path d="M32 91L24 110 36 104M84 92L96 109 86 105" stroke="#ffc69c" strokeWidth="1.8"/>
    <path d="M40 91 34 104m47-13 5 12" stroke={sun} strokeWidth="4"/>
    <path d="M61 4C75 1 86 16 97 21c5 13 18 22 14 36-3 13-9 27-20 35-13 8-26 15-41 11-16-4-30-13-35-28C5 61 6 45 15 31 25 15 42 5 61 4Z" fill={'url(#'+id+'-rim)'}/>
    <path d="M16 48Q22 17 52 12" stroke="#fff0a3" strokeWidth="5"/>
    <circle cx="60" cy="54" r="42" fill={'url(#'+id+'-enamel)'} strokeWidth="2"/>
    <circle cx="60" cy="54" r="45.3" stroke="#fff4ac" strokeWidth="2" strokeDasharray="1.1 5.4"/>
    <path d="M26 39Q41 6 78 23M82 25l2 2" stroke="#fffbed" strokeWidth="3"/>
    <g transform="translate(7.2 6.48) scale(.88)"><Emblem code={code}/></g>
    <path d="M21 48Q26 15 67 15L33 80Q19 65 21 48Z" stroke="none" fill="#fff7d6" opacity=".12"/>
    <path d="M87 85Q109 67 102 42" stroke="#fff1a5" strokeWidth="2.1"/>
    <path d="M96 12q1 8 10 10-7 1-10 10-2-9-10-10 8-2 10-10Z" fill={cream} strokeWidth="2"/>
    <path d="m54 97 7-6 6 6-6 6Z" strokeWidth="2" fill={ribbon}/>
  </svg>
}
