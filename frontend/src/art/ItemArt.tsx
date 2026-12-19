import { memo, useId, type ReactNode } from 'react'

// Shared sticker palette and rounded, uneven contours. All labels live in
// the surrounding translated card, so these drawings are decorative.
const ink = '#774438'
const cream = '#fff3d6'
const berry = '#cb5058'
const gold = '#ffcf77'
const jade = '#88b6a0'

function Sticker({ children }: { children: ReactNode }) {
  const id = 'sticker' + useId().replace(/:/g, '')
  return <svg viewBox="0 0 104 104" className="item-art" aria-hidden="true" fill="none"
    stroke={ink} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+'-gloss'} x1=".15" x2=".62" y2="1">
        <stop stopColor="#fffcbd" stopOpacity=".52"/>
        <stop offset=".32" stopColor="#fff1bd" stopOpacity=".04"/>
        <stop offset=".59" stopColor="#ee7651" stopOpacity=".02"/>
        <stop offset=".85" stopColor="#992f30" stopOpacity=".18"/>
        <stop offset="1" stopColor="#572433" stopOpacity=".36"/>
      </linearGradient>
      <radialGradient id={id+'-shadow'}><stop stopColor="#7e362f" stopOpacity=".4"/><stop offset="1" stopColor="#a65936" stopOpacity="0"/></radialGradient>
      <mask id={id+'-mask'} style={{maskType:'alpha'}}><use href={'#'+id+'-base'}/></mask>
    </defs>
    <ellipse cx="52" cy="92" rx="42" ry="7" fill={'url(#'+id+'-shadow)'} stroke="none"/>
    <g id={id+'-base'}>{children}</g>
    <g mask={'url(#'+id+'-mask)'} stroke="none">
      <path d="M0 0H104V104H0Z" fill={'url(#'+id+'-gloss)'}/>
      <path d="M0 31L63 0H85L0 50ZM0 53L100 0 0 59Z" fill="#fff9d3" opacity=".14"/>
    </g>
  </svg>
}

function Plum({ x, y, size = 1, color = '#f69b90' }: { x: number; y: number; size?: number; color?: string }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`} strokeWidth="2.2">
    <path d="M-7-9C-10-24 10-23 7-9 20-15 25 3 11 4 21 16 2 24 0 11-7 25-22 12-11 4-26 1-18-16-7-9Z" fill={color}/>
    <path d="M0 0v-10m0 10-10-3M0 0l-5 8m5-8 6 8M0 0l10-3" stroke="#af5552"/>
    <circle r="4" fill={gold} strokeWidth="1.7"/>
  </g>
}

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${size})`} strokeWidth="1.8" stroke="#b77744" fill={gold}
    d="M0-9Q1-1 8 0 2 1 0 9-1 1-8 0-1-1 0-9Z"/>
}

function Haw({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="13" fill={berry}/>
    <path d="M-11 1C-12-13 5-14 9-6 11 5-6 10-11 1" fill="#f47353" stroke="none"/>
    <path d="M-7-3q1-4 6-4" stroke={cream} strokeWidth="3.5"/>
    <path d="M1 7l3 1 2-3" strokeWidth="1.6"/>
  </g>
}

function Lantern({ summer = false }: { summer?: boolean }) {
  return <>
    <path d="M39 24Q50-2 65 24M52 74v18"/>
    <path d="M47 96l1-12h8l3 12" fill={berry}/>
    <rect x="35" y="20" width="34" height="58" rx="4" fill="#945044"/>
    <rect x="24" y="27" width="56" height="44" rx="18" fill={summer ? '#608887' : '#e96753'}/>
    <path d="M43 28q-14 21 0 41m18-41q14 21 0 41" stroke={summer ? jade : '#ffae72'} strokeWidth="4"/>
    <path d="M29 36q2-5 10-6" stroke={cream}/>
    {summer ? <g fill="#fff693" stroke="#ecd75d">
      <circle cx="46" cy="45" r="3"/><circle cx="62" cy="54" r="2"/><circle cx="55" cy="37" r="1"/>
      <path d="M31 22l-6-5m-1 11-9-2M71 76l5 5m0-12 9 2"/>
    </g> : <Plum x={52} y={49} color={gold} size={.65}/>}
  </>
}

function Ghost({ plush = false }: { plush?: boolean }) {
  return <>
    <path d="M20 43C15 3 84 0 82 45 97 55 89 68 78 60Q73 77 87 82C92 91 33 90 20 61 4 68 4 50 20 43Z"
      fill="#fffbef" stroke="#9a5350" strokeWidth="3.4"/>
    <path d="M23 61Q38 79 74 77L83 84Q39 85 23 61Z" fill="#f4dcce" stroke="none"/>
    <path d="M26 48h7m32 0h7" stroke="#faaba3" strokeWidth="6"/>
    {plush ? <>
      <path d="M29 36l6 4m-6 0 6-4m26 0 6 4m-6 0 6-4M43 45q3 7 6 1 4 6 7-1" stroke="#91434d"/>
      <path d="M36 25q23-16 38 7M29 64q11 14 37 14" stroke="#cf907e" strokeWidth="1.6" strokeDasharray="3 4"/>
      <path d="M50 59q-22-13-15 6l15-3q21 14 16-8Z" fill={berry}/>
      <Plum x={26} y={22} size={.58}/>
    </> : <>
      <path d="M29 36l7 3m26 0 7-3" strokeWidth="4"/>
      <ellipse cx="49" cy="49" rx="3" ry="4" fill="#faa398"/>
      <path d="M76 20q-5-9 4-10c10-1 12 8 4 12l-1 4m-1 6h.2" stroke="#864848" strokeWidth="4"/>
    </>}
  </>
}

const saucer = <>
  <path d="M9 68q-1 19 43 20c29 0 43-9 43-20" fill="#739f96"/>
  <ellipse cx="52" cy="67" rx="43" ry="15" fill="#fff5df"/>
  <ellipse cx="52" cy="67" rx="34" ry="10" stroke="#a5c6ae"/>
</>
const leaves = <path fill={jade} d="M53 43Q36 49 27 23 48 20 53 43 53 16 77 15 74 36 53 43Z"/>
const skewer = <>
  <path d="M19 93L81 11" strokeWidth="8"/>
  <path d="M19 93L81 11" stroke="#f3c587" strokeWidth="4"/>
  <Haw x={41} y={64}/><Haw x={57} y={43}/><Haw x={73} y={22}/>
  <path d="M26 48q2 31 30 18m24-25q12-4 11-19" stroke="#eda858" strokeWidth="2"/>
</>

const goods: Record<string, ReactNode> = {
  plum_cake: <>
    {saucer}
    <path d="M22 44v14q0 9 15 9 12 15 29 1 14 0 16-11V43Z" fill="#d87958"/>
    <path d="M37 56v10m29-9v10" stroke="#a55846"/>
    <path d="M40 30c-3-15 25-16 24 0 18-3 25 16 10 19 3 12-12 17-22 9-13 9-27 1-23-9-16-4-6-22 11-19Z" fill="#ffbc81"/>
    <path d="M28 41q1-6 10-6m7-7q5-4 11-3" stroke={cream}/>
    <Plum x={52} y={41} size={.68} color="#f58972"/>
    <Spark x={82} y={19}/>
  </>,
  tanghulu: <>{skewer}<Spark x={26} y={28}/><Spark x={70} y={68} size={.7}/></>,
  snow_plum: <>
    {saucer}
    <path d="M18 57C14 29 52 14 72 38Q98 69 57 74 26 75 18 57Z" fill="#e39957"/>
    <path d="M20 56q16 14 46 8m-39 2 16 5" stroke="#ae633e" strokeWidth="2"/>
    <path d="M19 45Q28 15 58 23 71 25 78 42L67 39Q60 54 49 44 40 55 32 43Z" fill="#fffbeb"/>
    <path d="M53 63q-4-20 19-17 12 1 13 13l-7 10-20 2Z" fill="#ffe4ac"/>
    <path d="M62 62q-2-13 11-10 8 1 4 10l-10 3Z" fill={berry} strokeWidth="2"/>
    <Plum x={46} y={25} size={.6} color="#ef8282"/>
    <Spark x={76} y={18}/><Spark x={16} y={25} size={.7}/>
  </>,
  milk_tea: <>
    <path d="M54 45L72 7l8 4-17 35" fill="#a5cabc"/>
    <path d="M23 31h58L72 85q-20 10-40 0Z" fill="#ffe4bd"/>
    <path d="M28 45q10 4 21-1t27 0l-6 38q-18 10-36 1Z" fill="#ce9064" stroke="none"/>
    <rect x="19" y="24" width="66" height="12" rx="6" fill="#dc766f"/>
    <path d="M27 29h19M34 43l3 20" stroke={cream} strokeWidth="4"/>
    {[40,50,60,66].map((x,i) => <circle key={x} cx={x} cy={i % 2 ? 74 : 80} r="3" fill="#815045"/>)}
    <Plum x={55} y={55} size={.65} color={cream}/>
    <Spark x={17} y={60} size={.7}/>
  </>,
  plum_tea: <>
    {saucer}
    <path d="M40 25C30 18 50 16 44 6M57 24q-4-4 3-10" stroke="#c98e72"/>
    <path d="M21 40Q23 72 52 73 78 73 83 40" fill={jade}/>
    <path d="M34 55q6 10 15 11" stroke={cream}/>
    <ellipse cx="52" cy="40" rx="31" ry="11" fill={cream}/>
    <ellipse cx="52" cy="42" rx="25" ry="7" fill="#f2a14e" strokeWidth="1.6"/>
    <Plum x={54} y={40} size={.4}/>
    <Plum x={77} y={70} color="#ef796d" size={.56}/>
  </>,
  plum_hairpin: <>
    <path d="M39 42L19 91Q24 96 53 49L34 93Q39 98 66 43" fill={gold}/>
    <path d="M61 44q23 6 15 31"/>
    <path d="M70 89l2-14h8l4 14Z" fill={berry}/>
    <circle cx="76" cy="68" r="6" fill={gold}/>
    {leaves}
    <Plum x={42} y={37} size={1.35} color="#e46d68"/>
    <Plum x={65} y={42} size={.78} color="#ffdeb3"/>
    <Spark x={85} y={23} size={.7}/>
  </>,
  ghost_plush: <Ghost plush/>,
  parlor_lantern: <Lantern/>,
  seed: <>
    <g transform="rotate(-10 52 52)">
      <rect x="22" y="14" width="58" height="74" rx="5" fill="#f6cc8f"/>
      <path d="M22 32h58V18q0-4-4-4H26q-4 0-4 4Z" fill="#82ad91"/>
      <path d="M30 23h43" stroke={cream} strokeDasharray="4 6"/>
      <Plum x={51} y={56} size={.92} color="#f1826d"/>
    </g>
    <path d="M64 85q4-11 16-12-1 12-12 14Zm14 3q5-9 16-6-6 11-16 6Z" fill="#bd8058"/>
  </>,
  sugar: <>
    <path d="M35 13Q52 4 67 13L60 30C90 46 95 86 64 88H37C8 87 16 48 41 30Z" fill="#fff4dd"/>
    <path d="M41 33q-13 16-10 30m30-28q10 10 10 15M45 16l4 9m7 0 3-9" stroke="#ddae91"/>
    <path d="M39 29h23" stroke={berry} strokeWidth="6"/>
    <g fill="#fffaf4" strokeWidth="2">
      <path d="M49 68l13-9 13 6v18l-12 9-14-6Z"/><path d="M49 68l13 7 13-10M62 75v16"/>
      <path d="M67 59l12-8 13 6v16l-11 9-14-6Z"/><path d="M67 59l14 7 11-9M81 66v15"/>
    </g>
    <Spark x={81} y={32}/>
  </>,
  water: <>
    <path d="M26 50C6 2 91 0 70 48" strokeWidth="7"/>
    <path d="M26 50C6 2 91 0 70 48" stroke="#da9466" strokeWidth="3"/>
    <path d="M28 40C6 65 25 88 48 88Q83 87 77 62L93 42 81 38Q76 48 69 46L64 39Z" fill="#90c6bc"/>
    <path d="M27 67q5 12 19 14" stroke={cream} strokeWidth="4"/>
    <path d="M24 41q19-25 43 0-20 7-43 0Z" fill="#f6e2bf"/>
    <circle cx="45" cy="27" r="5" fill={berry}/>
    <path d="M84 30Q77 24 87 18M94 30q-4-5 0-8" stroke="#c48667"/>
    <Plum x={54} y={62} size={.56} color={cream}/>
  </>,
  hawthorn: <>
    {leaves}
    <Haw x={36} y={50}/><Haw x={60} y={42}/><Haw x={73} y={56}/><Haw x={49} y={59}/>
    <path d="M16 56Q51 67 88 56 83 86 53 87 21 84 16 56Z" fill="#f6bd75"/>
    <path d="M29 70q20 7 47 0M34 78q16 5 34 0M42 62l3 21m16-21-3 21" stroke="#b27046" strokeWidth="2"/>
  </>,
  plum: <>{leaves}<Plum x={40} y={56} size={1.4}/><Plum x={68} y={61} size={1.1} color={cream}/></>,
}

// Souvenirs echo their story: a paper wish, a firefly lamp, a golden
// letter, bird tracks and the folding fan that almost got away.
const badges: Record<string, [string, ReactNode]> = {
  windbell: ['#f6c79c', <>
    <path d="M50 0V18M51 60V89" stroke="#bf4552" strokeWidth="4"/>
    <circle cx="50" cy="18" r="5" fill={gold}/>
    <path d="M16 55Q21 17 50 18T86 55Z" fill="#72acac"/>
    <path d="M26 50Q28 24 52 24L40 50Z" fill="#b9efd6" stroke="none"/>
    <path d="M23 40Q29 24 40 23" stroke="#fffbea" strokeWidth="4"/>
    <ellipse cx="51" cy="55" rx="35" ry="8" fill="#f3c06c"/>
    <ellipse cx="51" cy="55" rx="26" ry="4" fill="#96503e" strokeWidth="1.4"/>
    <Plum x={59} y={36} size={.57}/>
    <circle cx="51" cy="59" r="6" fill={berry}/>
    <path d="M43 70L61 67 73 96 54 100Z" fill={cream}/>
    <path d="M53 75L61 91M60 77L64 85" stroke={berry}/>
  </>],
  heron: ['#c7deaa', <>
    <path d="M4 84Q15 60 31 63M86 79Q91 50 97 54M30 91Q38 74 49 73" stroke="#689153" strokeWidth="5"/>
    <path d="M20 88H87" stroke="#77b7ac" strokeWidth="6"/>
    <path d="M51 60L48 84 41 86M64 62L73 80 68 83" strokeWidth="4"/>
    <path d="M12 65Q24 37 50 43C65 45 64 40 57 31Q42 9 72 9L81 20C70 22 66 24 72 35Q87 54 64 68 42 78 26 63Z" fill={cream}/>
    <path d="M76 16L101 25 76 24Z" fill={gold}/>
    <path d="M53 47Q32 46 19 66L28 64 22 71Q55 69 60 52" fill="#d6e9dc"/>
    <path d="M64 12L46 10" stroke="#4a5456" strokeWidth="4"/>
    <circle cx="70" cy="18" r="2.8" fill={ink} stroke="none"/>
  </>],
  conch: ['#9bd9ce', <>
    <path d="M11 73L29 56 34 24 52 12 72 18 84 34 82 49 95 56 74 67 57 89 42 76 25 85Z" fill="#f3a474"/>
    <path d="M43 74Q9 46 41 23C59 10 82 28 75 47Q68 66 47 56C29 47 50 27 60 40Q67 48 54 48" fill="#ffdfa0"/>
    <path d="M60 82Q41 74 33 61L12 74 24 87Z" fill="#fff2d4"/>
    <path d="M55 16L54 24M69 23L65 29M81 38L74 40M39 30L32 24M27 38L35 40" stroke="#ba604d" strokeWidth="2"/>
    <path d="M38 39Q41 29 53 29" stroke="#fffaf0" strokeWidth="4"/>
    <Spark x={84} y={22}/><Spark x={17} y={44} size={.72}/>
  </>],
  lotus: ['#59749a', <>
    <circle cx="53" cy="32" r="25" fill="#ffe49b" strokeWidth="2"/>
    <path d="M37 34Q37 18 52 15" stroke="#fff9d9" strokeWidth="3"/>
    <ellipse cx="51" cy="81" rx="44" ry="11" fill={jade}/>
    <path d="M52 80Q20 81 13 44L32 57 31 29 50 45 76 27 73 56 93 42Q88 78 52 80Z" fill="#f38a9c"/>
    <path d="M51 76Q23 61 51 24Q79 59 51 76Z" fill="#ffd2c7"/>
    <path d="M51 77Q24 75 24 52Q43 54 51 67Q59 51 78 51Q77 73 51 77Z" fill="#fff2da"/>
    <ellipse cx="51" cy="64" rx="9" ry="4" fill={gold}/>
    <Spark x={17} y={18} size={.7}/><Spark x={86} y={22} size={.56}/>
  </>],
  granny: ['#ffdaae', <>{skewer}<Plum x={27} y={74} size={.62} color={cream}/></>],
  lost: ['#b4c3df', <Ghost/>],
  petal: ['#ffdad1', <>
    <circle cx="36" cy="66" r="19" fill={gold}/>
    <path d="M30 60h12v12H30Z" fill="#dc9e53"/>
    <path d="M44 58C39 17 71 4 71 24 90 18 95 49 44 58Z" fill="#f38b90"/>
    <path d="M51 50l14-14" stroke="#af5358"/>
    <Spark x={75} y={71}/>
  </>],
  friend: ['#ffe8ab', <>
    <path d="M51 84L5 46 19 25 40 17 62 16 84 25 99 46Z" fill={jade}/>
    <path d="M51 84L19 25m32 59L40 17m11 67 11-68M51 84l33-59" stroke="#427b72" strokeWidth="2"/>
    <path d="M26 63q26-19 49 0L51 84Z" fill="#eba975"/>
    <Plum x={53} y={39} size={.82} color={cream}/>
  </>],
  spring: ['#bfdbc3', <>
    <path d="M9 58Q43 47 75 15M31 49l-8-22" strokeWidth="6"/>
    <path d="M56 33q27-11 14 11" stroke={berry}/>
    <g transform="rotate(13 69 64)">
      <rect x="54" y="39" width="29" height="51" rx="3" fill={cream}/>
      <path d="M66 51h6m-9 10h10m-9 9h8m-8 9h6" stroke={berry}/>
    </g>
    <Plum x={28} y={31} size={.88}/><Plum x={39} y={52} size={.56} color="#fff3eb"/>
  </>],
  summer: ['#a0c7c0', <Lantern summer/>],
  autumn: ['#ffd3a4', <>
    <rect x="10" y="39" width="84" height="48" rx="6" fill={cream}/>
    <path d="M10 43l42 28 42-28M15 83l26-19m48 19L62 64" strokeWidth="2"/>
    <path d="M48 51Q15 37 25 16L48 8l6 15 7-14q18 4 19 18z" fill="#f7b34f"/>
    <path d="M50 65l-2-14-9-24m9 24 19-27" strokeWidth="2"/>
  </>],
  winter: ['#bad3db', <>
    <path d="M9 69Q48 57 95 67L78 85 43 92 23 83Z" fill="#fffbef" stroke="none"/>
    <path d="M32 63l-20-9 11-3-4-10 15 2C37 9 77 5 81 34L94 39 81 44C78 62 58 73 32 63Z" fill="#bf8e6b"/>
    <path d="M38 60q33-4 41-22-3 33-41 22" fill={cream} stroke="none"/>
    <circle cx="68" cy="32" r="2.6" fill={ink}/>
    <path d="M30 76l4-7 6 6m-6-6v12m17-3 5-7 5 6m-5-6v13" strokeWidth="2"/>
  </>],
  welcome: ['#f3c5ad', <>
    <path d="M20 74C24 53 29 22 52 22S77 55 86 74Z" fill={gold}/>
    <path d="M30 55q3-14 12-20" stroke={cream} strokeWidth="5"/>
    <path d="M14 74h76v10H14Z" fill="#aa624e"/>
    <circle cx="52" cy="17" r="7" fill="#ea8555"/>
    <Plum x={60} y={55} size={.62}/>
    <path d="M20 34l-6-6m68 6 6-6" strokeWidth="4"/>
  </>],
  books: ['#badbc4', <>
    <path d="M21 26h59v60H21Z" fill={cream}/>
    <path d="M21 16h59v60H21Z" fill="#7dafac"/>
    <path d="M33 19v55m-16-45h11m-11 16h11M17 61h11" strokeWidth="4"/>
    <path d="M54 24h16v39H54Z" fill={cream}/>
    <path d="M60 32h4m-4 10h4m-4 11h4" strokeWidth="2"/>
    <path d="M41 78v17l7-6 6 6V78" fill={berry}/>
  </>],
  patrol: ['#bcb4d4', <>
    <path d="M50 9C4 15 7 82 53 83Q76 83 89 58C47 73 29 27 50 9Z" fill={gold}/>
    <g transform="translate(33 21) scale(.68)"><Lantern/></g>
    <Spark x={75} y={22}/>
  </>],
}

export const ItemArt = memo(function ItemArt({ code }: { code: string }) {
  const key = code.replace(/^homemade_/, '')
  const badge = badges[key]
  return <Sticker>
    {badge ? <>
      <circle cx="52" cy="51" r="45" fill="#ffe5a2"/>
      <circle cx="52" cy="51" r="39" fill={badge[0]} strokeWidth="2"/>
      <path d="M17 50Q20 26 41 20M66 19L73 23" stroke="#fff8ce" strokeWidth="3.5" opacity=".78"/>
      <path d="M35 89Q73 104 89 61" stroke="#c37743" strokeWidth="2"/>
      <g transform="translate(17.5 16.5) scale(.67)" strokeWidth="3.3">{badge[1]}</g>
    </> : goods[key] ?? <Plum x={52} y={52} size={2}/>}
    {key !== code && <g>
      <path d="M71 75l-3 20 10-4 7 6 3-20" fill={berry}/>
      <Plum x={80} y={73} size={.66} color="#ffe39c"/>
    </g>}
  </Sticker>
})

type Stage = 'empty' | 'seed' | 'sprout' | 'bud' | 'ripe' | 'dry'

export const GardenPot = memo(function GardenPot({ stage }: { stage: Stage }) {
  return <Sticker>
    <path d="M22 63q3 19 11 25 20 8 39-1 8-7 10-24Z" fill="#d67d5b"/>
    <path d="M30 73q20 9 44 0L69 84q-18 6-33 0Z" fill="#f2ab70" stroke="none"/>
    <path d="M17 59v7c0 10 70 10 70 0v-7Z" fill="#f4ae7e"/>
    <ellipse cx="52" cy="59" rx="35" ry="7" fill="#ffe2af"/>
    <ellipse cx="52" cy="60" rx="30" ry="5" fill="#956147" strokeWidth="1.6"/>
    <path d="M31 61h2m8-2h1m19 2h2m9-2h1" stroke="#edba7f"/>
    <Plum x={52} y={81} size={.39} color={cream}/>
    {stage === 'seed' && <>
      <path d="M45 61q-4-12 14-14 2 13-14 14Z" fill={gold}/>
      <path d="M52 40v-7m-9 11-5-6m24 4 5-6" stroke="#c98652"/>
    </>}
    {stage === 'sprout' && <><path d="M52 60V41" strokeWidth="4"/>{leaves}<Spark x={23} y={37} size={.62}/></>}
    {(stage === 'bud' || stage === 'ripe') && <>
      <path d="M50 60Q49 39 33 32L23 17m20 22 10-13 2-11M48 45q8-9 22-12l11-14" strokeWidth="4"/>
      <path d="M34 32Q13 36 11 22 23 20 34 32M51 44q14 15 25 1-9-8-25-1M56 28Q67 27 70 9 55 10 56 28" fill={jade} strokeWidth="2"/>
      {stage === 'bud' ? <g fill="#dc7581">
        <ellipse cx="25" cy="16" rx="6" ry="8"/><ellipse cx="53" cy="17" rx="5" ry="7"/><ellipse cx="79" cy="20" rx="7" ry="9"/>
      </g> : <>
        <Plum x={25} y={20} size={.86} color="#e96d6d"/><Plum x={53} y={17} size={.73}/>
        <Plum x={76} y={24} size={.87} color="#fff4de"/><Plum x={39} y={38} size={.59}/>
        <Spark x={13} y={43} size={.66}/><Spark x={88} y={44} size={.58}/>
      </>}
    </>}
    {stage === 'dry' && <>
      <path d="M48 60q9-32-14-40m14 21L26 30 13 38m38 5 14-15 15 6" strokeWidth="4"/>
      <path d="M76 31q17-2 10 14-12-4-10-14m-48 4q4 12-10 14-1-12 10-14Z" fill="#d3a560"/>
      <Plum x={36} y={22} size={.62} color="#dda48d"/>
      <path d="M12 87q-10-11 9-9l-4 9Zm64 5q2-11 16-8-9 11-16 8Z" fill="#e9a296" strokeWidth="1.6"/>
    </>}
  </Sticker>
})
