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
  const ribbon = ['first_outing', 'harvest10', 'photo10'].includes(code) ? '#66a794'
    : ['ghost3', 'story5', 'wardrobe4'].includes(code) ? '#a67796' : ruby
  return <svg viewBox="0 0 120 126" width="100%" height="100%" aria-hidden="true" fill="none"
    stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M30 79 18 115l19-6 10 13 15-34 13 34 10-14 18 6-14-37Z" fill={ribbon}/>
    <path d="M40 91 34 104m47-13 5 12" stroke={sun} strokeWidth="4"/>
    <path d="M61 4C75 1 86 16 97 21c5 13 18 22 14 36-3 13-9 27-20 35-13 8-26 15-41 11-16-4-30-13-35-28C5 61 6 45 15 31 25 15 42 5 61 4Z" fill="#edaa53"/>
    <path d="M16 48Q22 17 52 12" stroke="#fff0a3" strokeWidth="5"/>
    <circle cx="60" cy="54" r="42" fill="#ffe9b4" strokeWidth="2"/>
    <path d="M27 27q25-27 62-4L27 75Q15 47 27 27Z" stroke="none" fill="#fff5da"/>
    <Emblem code={code}/>
    <path d="M96 12q1 8 10 10-7 1-10 10-2-9-10-10 8-2 10-10Z" fill={cream} strokeWidth="2"/>
    <path d="m54 97 7-6 6 6-6 6Z" strokeWidth="2" fill={ribbon}/>
  </svg>
}
