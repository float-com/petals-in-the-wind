import { useId } from 'react'
import type { Accessory, Aura, Trinket } from '../adornments'
import { isAccessory } from '../adornments'
import type { OutfitId } from '../api'
import { landmarks, type Drawing } from './landmarks'
import './adornments.css'

const ink = '#774438'
const gold = ['#a9562c','#ffce63','#fff4b0','#df8a3a','#fff5b3','#bf602c']
const gleam = '#fff7c9'
type Color = 'brass' | 'petal' | 'ruby' | 'leaf' | 'pearl' | 'rim' | 'glass' | 'silk' | 'sky' | 'glow' | 'fire' | 'dust'
type Paint = (label: Color) => string
type Brush = { paint: Paint }

function Palette({ prefix, cool }: { prefix: string; cool: boolean }) {
  function gradient(key: Color, colors: string[], radial = false, fade = false) {
    const bands = colors.map((color,i) => <stop key={i} offset={i/(colors.length-1)}
      stopColor={color} stopOpacity={fade ? [1,.59,.17,0][i] : 1}/>)
    return radial
      ? <radialGradient id={prefix+key} cx={fade ? '.5' : '.38'} cy={fade ? '.5' : '.31'} r={fade ? '.5' : '.71'}>{bands}</radialGradient>
      : <linearGradient id={prefix+key} x2={key === 'silk' ? '.18' : '.82'} y2={key === 'silk' ? '1' : '.66'}>{bands}</linearGradient>
  }
  return <defs>
    {gradient('brass',gold)}
    {gradient('petal',['#fff4dc','#ff8b73','#dc3953','#871938'],true)}
    {gradient('ruby',['#fff1cd','#ff8658','#e73832','#8a122f'],true)}
    {gradient('leaf',['#d6f8ac','#56ada6','#337071','#16313b'])}
    {gradient('pearl',['#fffefd','#fff2c8','#e0a475','#f9c78f'],true)}
    {gradient('rim',['#663956','#b686a3','#4f355b','#291d38','#966478'])}
    {gradient('glass',['#82f7f2','#95bcef','#f99ccc','#faefb1'])}
    {gradient('silk',['#ff9763','#e84940','#b7263c','#791b35'])}
    {gradient('sky',['#fffbd8','#53f2f3','#70b5f3','#ab60ee','#ff9ac6'])}
    {gradient('glow',cool ? ['#fffde9','#6bf9ff','#9e66eb','#ad79ef'] : ['#fffdd5','#ffd35a','#ff7541','#fd5c58'],true,true)}
    {gradient('fire',['#fffbe0','#ffe073','#ff7f35','#ed5256'],true)}
    {gradient('dust',['#442135','#4b1933','#864049','#814042'],true,true)}
  </defs>
}

function Plum({ paint, at }: Brush & { at: string }) {
  return <g transform={at} stroke={ink} strokeWidth="1.4">
    {[0,72,144,216,288].map((angle,i) => <g key={angle} transform={'rotate('+angle+')'}>
      <path d="M0 2C-6 0-16-11-9-19Q-6-23 0-20Q5-24 10-19C17-9 6 1 0 2Z" fill={paint('petal')}/>
      <path d="M-8-14Q-6-20 0-17M-5-14L-5-13" stroke="#ffe2bb" strokeWidth="1.7" fill="none"/>
      <path d={i%2 ? 'M0-1L-3-13L2-5L5-11L3-1Z' : 'M0 0L-6-9L1-4L2-14L4-5Z'} fill="#9a243c" opacity=".52" stroke="none"/>
      <path d="M0 0L2-11M0-1L-4-7" stroke="#ffc45b" strokeWidth="1"/>
      <circle cx="2" cy="-11" r="1.9" fill="#ffea8d" stroke="none"/>
    </g>)}
    {[0,72,144,216,288].map(a=><g key={a} transform={'rotate('+a+')'}>
      <path d="M-1-2L-4-10M1-3L3-8" fill="none" stroke="#ffd977" strokeWidth=".7"/>
      <circle cx="-4" cy="-10" r="1.12" fill="#fff6a9" strokeWidth=".35"/>
      <path d="M-8-5Q-10-9-9-11M6-14L6-16" stroke="#ffe0ad" strokeWidth=".66" fill="none" opacity=".8"/>
    </g>)}
    <circle r="5" fill={paint('brass')}/><circle r="2.5" fill={gleam} stroke="none"/>
  </g>
}

function Star({ at, paint }: Brush & { at: string }) {
  return <g transform={at} stroke="#ad612e" strokeWidth="1.4">
    <path d="M0-14Q2-2 11 0Q2 2 0 14Q-2 2-11 0Q-2-2 0-14Z" fill={paint('brass')}/>
    <path d="M0-7L2 0L0 7L-2 0Z" fill={gleam} stroke="none"/>
  </g>
}

function Comb({ paint }: Brush) {
  return <>
    <path d="M43 103L171 158Q183 169 166 165L37 119ZM48 89L176 119L186 127L173 130L45 105Z" fill={paint('brass')} strokeWidth="3"/>
    <path d="M74 124L162 160M89 105L172 124" fill="none" stroke={gleam} strokeWidth="2.5"/>
    <path d="M47 112Q79 109 97 76L96 49M82 92Q117 68 161 63M48 110Q39 95 30 94M66 120Q53 140 32 135" fill="none" stroke={ink} strokeWidth="7"/>
    <path d="M50 111Q84 105 95 78L96 52M82 91Q117 67 161 62" fill="none" stroke={paint('brass')} strokeWidth="3"/>
    {['translate(82 104) rotate(-28)','translate(111 74) rotate(57)','translate(76 124) rotate(112)','translate(52 96) rotate(-48)'].map(at => <g key={at} transform={at}>
      <path fill={paint('leaf')} d="M0 0C-14-25-7-35 9-57C18-32 22-17 0 0Z" strokeWidth="2.5"/>
      <path fill="none" d="M1-2Q0-25 9-54M3-14L11-27M3-23L-2-34" stroke="#fbe499" strokeWidth="1.7"/>
    </g>)}
    <path d="M37 114C28 144 53 149 39 170M29 123Q13 134 20 161" fill="none" stroke={paint('brass')} strokeWidth="3"/>
    {[['30 98',6],['163 62',9],['39 162',7],['21 157',5],['93 42',6],['126 111',6]].map(([p,r]) =>
      <circle key={p} transform={'translate('+p+')'} r={r} fill={paint('pearl')}/>)}
    <path d="M32 128Q25 125 24 114C10 64 44 29 82 47Q103 60 84 66Q70 64 81 54M101 56C125 25 161 41 164 60"
      stroke={paint('brass')} strokeWidth="3.4" fill="none"/>
    {[['23 92',4],['30 67',5],['45 51',6],['62 46',4],['124 40',4],['146 42',5]].map(([p,r])=>
      <circle transform={'translate('+p+')'} r={r} key={p} fill={paint('pearl')} strokeWidth="1.4"/>)}
    <path d="M41 54Q35 27 50 22Q64 27 57 51L48 42Z" fill={paint('leaf')} strokeWidth="1.7"/>
    <path d="M43 38L49 26M126 145L157 158M147 118L162 120" stroke={gleam} strokeWidth="2" fill="none"/>
    <Plum at="translate(56 110) rotate(16) scale(1.1)" paint={paint}/>
    <Plum at="translate(132 70) rotate(41) scale(1.29)" paint={paint}/>
    <Plum at="translate(86 83) rotate(-18) scale(1.98)" paint={paint}/>
    <Star at="translate(140 33) scale(.8)" paint={paint}/>
  </>
}

function Tiara({ paint }: Brush) {
  return <>
    <path d="M42 107L53 48L93 91L147 48L158 107L142 124H58Z" fill={paint('silk')} strokeWidth="3"/>
    <path d="M32 105L53 48L93 91L147 48L168 105" fill="none" stroke={paint('brass')} strokeWidth="7"/>
    {[53,147].map(x=><circle key={x} cx={x} cy="46" r="8" fill={paint('pearl')}/>)}
    <path d="M21 76Q68 117 100 34Q132 117 179 76L153 143Q100 168 47 143Z" fill={paint('brass')} strokeWidth="4"/>
    <path d="M30 86Q69 119 100 51Q131 119 170 86M42 114Q99 144 158 114" stroke={gleam} fill="none" strokeWidth="3"/>
    <path d="M43 124Q100 152 157 124L153 150Q99 173 47 150Z" fill={paint('brass')} strokeWidth="3.5"/>
    <path d="M48 132Q99 156 152 132M55 149Q100 163 145 149" stroke="#9b4727" fill="none" strokeWidth="2"/>
    {[0,1].map(side=><g key={side} transform={side?'translate(200 0) scale(-1 1)':''}>
      <circle cx="21" cy="75" r="10" fill={paint('pearl')} strokeWidth="3"/>
      <path fill={paint('rim')} d="M45 101Q58 95 72 101L68 118Q54 112 45 101Z"/>
      <path d="M53 103Q61 102 67 106L65 111Z" fill="#efc674" stroke="none"/>
      <path d="M56 138L63 134L70 143L63 147Z" fill={paint('leaf')}/>
    </g>)}
    <path d="M50 63L57 76L63 65M150 63L143 76L137 65" fill="none" stroke="#ffc76a" strokeWidth="1.7"/>
    {[0,1].map(i=><g key={i} transform={i?'translate(200 0) scale(-1 1)':''}>
      <path d="M73 128C42 122 32 104 34 100M57 123C69 124 82 119 76 111Q73 107 70 113" stroke="#a85027" strokeWidth="2.3" fill="none"/>
      <path d="M33 99Q40 120 61 124M47 80Q51 74 66 76" fill="none" stroke={gleam} strokeWidth="1.9"/>
      <circle cx="80" cy="148" r="4.4" fill={paint('pearl')} strokeWidth="1.3"/>
      <path d="M58 136L63 134L66 138L60 141Z" fill="#97efc0" stroke="none"/>
    </g>)}
    <circle cx="100" cy="37" r="11" fill={paint('brass')}/>
    <path d="M72 101L100 65L128 101L100 137Z" fill={paint('brass')} stroke="#ae602c" strokeWidth="1.7"/>
    <path d="M100 70L125 101L100 133L75 101Z" fill={paint('ruby')} strokeWidth="3"/>
    <path d="M100 75L90 103L100 128L112 102Z M78 101L90 103L100 75ZM112 102L122 101L100 128Z" fill="#ff9a75" opacity=".63" stroke="#ffcb6b"/>
    <path d="M99 81L87 98M89 108L93 113" strokeWidth="4" stroke="#fff6da"/>
    <path d="M104 84L112 101L103 118L107 102Z" fill="#fff2c4" stroke="none" opacity=".78"/>
    <path d="M51 142L58 145M142 145L149 142M95 32L99 30" stroke={gleam} strokeWidth="2.1"/>
    <Plum paint={paint} at="translate(100 148) scale(.55)"/>
    <Star at="translate(143 83) scale(.65)" paint={paint}/>
  </>
}

function Lens({ paint }: Brush) {
  return <>
    <path d="M40 62C-10 132 97 208 149 148" fill="none" stroke={ink} strokeWidth="6"/>
    <path d="M40 62C-10 132 97 208 149 148" fill="none" stroke={paint('brass')} strokeWidth="4" strokeDasharray="3 3"/>
    <circle cx="93" cy="77" r="55" strokeWidth="13.7" fill="none"/>
    <circle cx="93" cy="77" r="55" strokeWidth="9" fill="none" stroke={paint('brass')}/>
    <circle cx="93" cy="77" r="49" fill={paint('glass')} fillOpacity=".15" stroke={gleam} strokeWidth="2"/>
    <circle cx="93" cy="77" r="47" fill="#fff7db" fillOpacity=".06" stroke={ink} strokeWidth="2"/>
    {Array.from({length:36},(_,i)=><path key={i} transform={'rotate('+10*i+' 93 77)'}
      stroke={i%3?'#b76b37':'#834329'} d={i%3?'M93 19V21':'M93 19V24'} strokeWidth={i%3?1.3:2}/>)}
    <path d="M53 41Q85 7 123 30M128 34L132 38M53 116Q70 132 95 132" stroke={gleam} fill="none" strokeWidth="2.3"/>
    <path d="M58 55Q70 32 99 36M57 64L55 71M128 94L119 105" stroke="#fffde7" strokeWidth="4" fill="none"/>
    <path d="M63 100L114 43L118 48L67 105ZM83 116L131 61L133 65L89 116Z" fill="#fff9d0" opacity=".25" stroke="none"/>
    <path d="M31 59Q18 61 25 80L45 87L49 62Z" fill={paint('brass')}/>
    <circle cx="31" cy="73" r="4" fill={paint('ruby')}/>
    <path d="M142 109Q160 112 151 131L144 149" stroke={ink} strokeWidth="6" fill="none"/>
    <path d="M143 110Q158 112 149 131L144 149" stroke="#f9bf55" strokeWidth="3" fill="none"/>
    <path d="M24 81Q14 109 36 120L31 114L32 122L37 130M149 123L156 127L151 131" fill="none" stroke={paint('brass')} strokeWidth="2.4"/>
    <circle cx="36" cy="126" r="6.4" fill={paint('pearl')}/>
    <circle cx="110" cy="165" r="4.3" fill={paint('pearl')}/>
    <Plum paint={paint} at="translate(148 146) scale(.67)"/>
    <circle cx="149" cy="159" r="3" fill={paint('brass')} strokeWidth=".87"/>
    <path d="M149 159Q168 177 150 183Q132 179 149 159Z" fill={paint('leaf')}/>
    <path d="M146 167L144 173M148 177L150 178" stroke="#b5edd6" strokeWidth="2.4"/>
  </>
}

function Visor({ paint }: Brush) {
  return <>
    <path d="M7 84L26 79V117L11 111ZM193 84L174 79V117L189 111Z" fill={paint('brass')} strokeWidth="3"/>
    <path d="M16 74Q31 47 91 66H109Q169 47 184 74L181 108Q175 133 132 134Q116 134 105 110H95Q84 134 68 134Q25 133 19 108Z M27 81C28 65 81 65 89 83Q92 111 73 121Q42 125 32 111Z M173 81C172 65 119 65 111 83Q108 111 127 121Q158 125 168 111Z" fillRule="evenodd" fill={paint('rim')} strokeWidth="3.5"/>
    <path d="M17 75Q38 50 89 70L109 70Q154 50 183 74M32 120Q58 135 81 124M118 124Q142 136 166 120" stroke={paint('sky')} strokeWidth="5" fill="none"/>
    {[0,1].map(i=><g key={i} transform={i?'translate(200 0) scale(-1 1)':''}>
      <path d="M27 81C28 65 81 65 89 83Q92 111 73 121Q42 125 32 111Z" fill={paint('glass')} fillOpacity=".18" stroke="#63ffff" strokeWidth="3"/>
      <path d="M38 91L53 75L62 76L39 100ZM51 109L78 79L81 83L55 112Z" fill="#eefff9" opacity=".23" stroke="none"/>
      <path d="M12 88L19 85L19 95L12 98ZM33 73L42 69" fill="#ff80a9" stroke="#ffacdc" strokeWidth="2"/>
      <path d="M78 114H71V119M59 69H48" fill="none" stroke={gleam} strokeWidth="3"/>
    </g>)}
    {[0,1].map(i=><g key={i} transform={i?'translate(200 0) scale(-1 1)':''} fill="none">
      <path d="M18 80L24 83L28 106L20 111M65 62L77 64M45 63L50 62" stroke={gleam} strokeWidth="1.75"/>
      <path d="M24 95L25 102M46 126L56 128M92 99V93" stroke="#84fafa" strokeWidth="2.7"/>
      <circle cx="31" cy="117" r="3" stroke="#ffcabe" strokeWidth="1.3"/>
      <path d="M39 79H46M36 82V89M71 111H79V104" stroke="#41dfed" strokeWidth="1.9"/>
      <path d="M32 75L29 67L39 60L47 65" stroke="#735065" strokeWidth="2.1"/>
    </g>)}
    <path d="M100 74L110 88L100 103L90 88Z" fill={paint('sky')}/>
    <path d="M8 103L17 99M183 99L192 103M77 63L82 65M123 63L118 65" stroke="#ad6874" strokeWidth="1.8"/>
    <path d="M27 105L31 111M170 111L173 105M17 69L21 65M179 65L183 69" stroke="#fffcdc"/>
    <path d="M100 80L104 88L100 94L96 88Z" fill="#fff3c5" stroke="none"/>
  </>
}

function Pendant({ paint }: Brush) {
  return <>
    <path d="M100 36Q123 17 103 11Q87 10 91 28V45" fill="none" stroke={ink} strokeWidth="6"/>
    <path d="M99 36Q122 17 103 11Q87 10 91 28V45" fill="none" stroke={paint('brass')} strokeWidth="3"/>
    <path d="M92 51Q72 89 94 104M107 51Q123 91 102 105M99 52V103" fill="none" stroke="#ae4f38" strokeWidth="5"/>
    <path d="M92 51Q72 89 94 104M107 51Q123 91 102 105M99 52V103" fill="none" stroke={paint('brass')} strokeWidth="3"/>
    <path d="M93 102Q96 139 64 167L81 164L84 178L98 162L99 184L112 177L121 181Q109 144 105 101Z" fill={paint('silk')} strokeWidth="3"/>
    <path d="M94 122Q96 134 77 161M100 124Q95 150 88 164M104 125L104 175M107 138L115 171" fill="none" stroke="#ffb05d" strokeWidth="2"/>
    <path d="M88 98H110L116 119Q98 126 82 119Z" fill={paint('brass')}/>
    <path d="M86 116Q99 121 111 116M89 108L94 101L99 109L104 101L110 108" fill="none" stroke="#a95431" strokeWidth="1.6"/>
    {Array.from({length:6},(_,i)=><path key={i} d={'M'+(93+i*3)+' 122 Q'+(91+i*3)+' 149 '+([76,86,92,101,108,116][i])+' '+([160,168,158,171,166,169][i])} stroke="#ffc274" strokeWidth="1.3" fill="none"/>)}
    <path d="M76 80Q71 96 60 98Q49 95 53 86M122 80Q127 96 138 98Q149 95 145 86" fill="none" stroke={paint('brass')} strokeWidth="2.7"/>
    {[59,139].map(x=><path key={x} transform={'translate('+x+' 97)'} d="M0-4Q15 14 0 21Q-14 15 0-4Z" fill={paint('ruby')} strokeWidth="1.6"/>)}
    <circle cx="99" cy="78" r="12" fill={paint('leaf')} stroke="#ffc567" strokeWidth="3"/>
    <ellipse cx="96" cy="74" rx="4" ry="3" fill="#fffacc" stroke="none"/>
    {[75,123].map(x=><g key={x}><path d={'M'+x+' 38v33'} stroke="#da883c" strokeWidth="3"/>
      <circle cx={x} cy="75" r="6.2" fill={paint('pearl')}/></g>)}
    <Plum paint={paint} at="translate(99 40) scale(1.35)"/>
    {[59,139].map(x=><path key={x} transform={'translate('+x+' 97)'} d="M-3 6L-4 11" fill="none" stroke="#ffecbc" strokeWidth="2.7"/>)}
    <path d="M94 95Q99 97 104 95M100 110V116" stroke="#fff5ab" fill="none"/>
    <Star at="translate(125 112) scale(.67)" paint={paint}/>
  </>
}

function Silk({ paint }: Brush) {
  return <>
    <path d="M75 89Q100 149 61 170L45 139Q60 127 50 97Z" fill={paint('silk')} strokeWidth="3"/>
    <path d="M37 57Q82 18 152 47L161 75L47 82Z" fill="#842738" strokeWidth="3"/>
    <path d="M36 50Q93 83 160 46Q185 67 163 88Q116 122 47 96Q24 80 36 50Z" fill={paint('silk')} strokeWidth="4"/>
    <path d="M40 55Q91 91 157 52M47 83Q93 108 142 82" stroke="#ffb466" strokeWidth="3" fill="none"/>
    <path d="M41 62Q81 92 147 65Q89 104 51 75Z" fill="#881c37" opacity=".72" stroke="none"/>
    <path d="M58 83C44 127 114 130 150 113L174 158Q116 174 76 152Q29 130 37 92Z" fill={paint('silk')} strokeWidth="4"/>
    <path d="M52 93Q54 129 98 134T149 123M136 124L155 160M142 121L161 157" stroke="#ffc269" strokeWidth="3.1" fill="none"/>
    {Array.from({length:7},(_,i)=><path d={'M'+(154+i*3)+' '+(117+i*6)+'q7 4 14 1'} key={i} stroke="#c44d3b" fill="none" strokeWidth="5"/>)}
    {Array.from({length:11},(_,i)=><g key={i} transform={'translate('+(66+i*7)+' '+(76-i*.88+(i<5?i:10-i)*1.05)+') rotate(-4)'} fill="none" strokeWidth="1.24">
      <path d="M0 1L2 6L4 1" stroke="#ec9063"/><path d="M1 7L3 11L5 7" stroke="#ffad6c" opacity=".72"/>
    </g>)}
    <path d="M155 119L166 114M159 126L177 124M162 132L177 132M164 140L181 141M169 149L182 148M171 154L183 155" fill="none" stroke="#ff9962" strokeWidth="1.5"/>
    <path d="M57 89Q122 112 160 75M51 131Q80 169 144 156M51 150L61 164" stroke="#ffcc76" strokeDasharray="2 3.1" strokeWidth="1.8" fill="none"/>
    <path d="M69 60Q105 46 137 55Q90 50 84 61M63 123Q84 157 124 150Q79 162 63 123Z" stroke="none" fill="#852139" opacity=".72"/>
    <path d="M92 59Q126 65 155 51M65 122L72 126" stroke="#ffb38a" strokeWidth="2" fill="none"/>
    <path d="M37 68Q21 83 38 103L62 109Q82 92 59 66Z" fill={paint('ruby')} strokeWidth="3"/>
    <Plum paint={paint} at="translate(47 86) scale(.87)"/>
    <path d="M105 141Q94 128 80 131Q89 144 105 141M126 143Q126 132 136 133Q139 142 126 143" fill={paint('leaf')} stroke="#eabc76" strokeWidth="1.2"/>
    <Plum paint={paint} at="translate(118 142) scale(.51)"/>
  </>
}

const body = { blossom: Comb, crown: Tiara, monocle: Lens, goggles: Visor, tassel: Pendant, scarf: Silk }

function Motif({ code, paint }: Brush & { code: Aura }) {
  if (code === 'butterflies') return <>
    {[0,1].map(i=><g key={i} transform={i?'scale(-1 1)':''}>
      <path d="M0 2C-9-13-16-11-22-14C-19 0-14 3-8 4Q-21 13-8 16Q-4 15 0 5Z" fill={paint('ruby')} strokeWidth="1.3"/>
      <path d="M-2 2Q-5-9-18-10Q-11 0-2 2ZM-3 4L-12 10L-9 13Z" fill={paint('fire')} stroke="none"/>
      <path d="M-5 7L-9 15M-6 1L-12-4" stroke="#ffe17a" fill="none" strokeWidth=".83"/>
      <path d="M-3 .4Q-11-5-12-9M-5-1Q-12-2-18-9M-2 5L-10 13" stroke="#922c35" fill="none" strokeWidth=".59"/>
      <circle cx="-16" cy="-6" r="1.8" fill="#fff5c1" strokeWidth=".53"/>
      <path fill="#ffd587" d="M-8 14Q-15 18-14 22Q-10 21-8 14Z" strokeWidth=".84"/>
    </g>)}
    <path d="M-16-10Q-10-9-8-6M16-10Q10-9 8-6M-10 10L-7 7M10 10L7 7" fill="none" stroke="#ffefaa" strokeWidth=".98"/>
    <path d="M0 9V-6Q1-14 7-15M0-6Q-1-12-7-15" stroke="#9e352b" fill="none" strokeWidth="2"/>
    <path d="M-7-15L-9-14M7-15L9-14M0 4V6" stroke="#ffd578" strokeWidth="1.63"/>
    <circle cy="-5" r="2.4" fill={gleam} stroke="none"/>
  </>
  if (code === 'moon') return <>
    <path d="M5-19C-18-22-24 8-6 17C7 24 22 14 20 1C8 17-12-3 5-19Z" fill={paint('brass')} strokeWidth="1.5"/>
    <path d="M-4-13Q-20 2-2 15" fill="none" stroke={gleam} strokeWidth="2.1"/>
    <path d="M-11-2Q-16 6-5 14T15 12M-11 5Q-6 0-4 6T2 11Q9 12 11 9" stroke="#bd6a27" strokeWidth=".84" fill="none"/>
    <path d="M-4 12Q0 17 10 13M-11-9L-8-12" stroke="#fff6bb" strokeWidth="1.25" fill="none"/>
    <path d="M-13-2L-10-6L-8-5M-2 7Q4 14 11 10" stroke="#fcde84" strokeWidth="1.05" fill="none"/>
    <circle cx="-11" cy="4" r="1.02" fill={gleam} stroke="none"/>
    <circle cx="-6" cy="8" r="1.75" fill={paint('ruby')} strokeWidth=".43"/>
    <Star paint={paint} at="translate(10 -8) scale(.72)"/>
  </>
  if (code === 'petals') return <>
    <path d="M-11 19C-7 11-17 2-11-11Q-6-18 2-12L3-7Q10-17 14-9C20 5 1 12-11 19Z" fill={paint('petal')} stroke="#a74a4c" strokeWidth="1.36"/>
    <path d="M-9 17Q-5 7-7-4Q-4 3-3 8Q3 4 10-4Q7 6-9 17Z" fill="#ff9d81" opacity=".54" stroke="none"/>
    <path d="M-10 18Q-1 9 1-3M-7 12Q6 6 10 1M-7 13Q-3 3-7-5" fill="none" stroke="#ffd394" strokeWidth=".68"/>
    <path d="M4 8Q13 4 15-4Q14 3 4 8" stroke="#ff9095" strokeWidth=".7" fill="none"/>
    <path d="M-7-9Q-11-4-9 0M10-6L11-4" stroke={gleam} strokeWidth="2" fill="none"/>
  </>
  if (code === 'cranes') return <>
    <path d="M-24-5L-17-10L-7 1L12-16L7 0L25-4L9 9L-5 12L-17-6Z" fill={paint('pearl')} strokeWidth="1.5"/>
    <path d="M-7 1L1-2L12-16L9 6L-5 12Z" fill={paint('brass')} strokeWidth="1"/>
    <path d="M-8 2L20 15L-5 12L-12 6L-17-6Z" fill={paint('pearl')} strokeWidth="1.2"/>
    <path d="M-22-5L-17-10L-14-7Z" fill={paint('silk')} strokeWidth=".75"/>
    <path d="M-7 1L0 2L12-16L1 7ZM10 0L21-3L9 5Z" fill={paint('silk')} opacity=".73" strokeWidth=".4"/>
    <path d="M-8 2L-5 12L1 8Z" fill={paint('leaf')} opacity=".76" strokeWidth=".49"/>
    <path d="M-17-8L-13-7L-14-5ZM8 7L14 6M6 9L12 11L8 11Z" fill="#db4750" stroke="none"/>
    <circle cx="-16" cy="-7.7" r=".69" fill="#512130" stroke="none"/>
    <path d="M1-1L3 0L7-8M-6 5L-4 8L-3 7" stroke="#ffebb1" strokeWidth=".82" fill="none"/>
    <path d="M-6 3L7 11M8-8L3 0" stroke="#fffce1" strokeWidth="1.8"/>
  </>
  if (code === 'pixel') return <>
    <path d="M-18 9V-7H-15V-15H-10V-12H-6V-8H6V-12H10V-15H15V-7H18V9H14V13H8V16H-8V13H-14V9Z" stroke="#59385e" strokeWidth="2.6" fill={paint('sky')}/>
    <path d="M-11 8V2H-8V-3H9V2H12V8H6V12H-6V8Z" fill="#fce8c8" stroke="none"/>
    <path d="M-9 0H-5V5H-9ZM5 0H9V5H5ZM-2 5H2V8H-2Z" fill="#5c3550" stroke="none"/>
    <path d="M-6-6H0V-3H-6ZM4-6H9V-3H4ZM-16 5H-11V8H-16ZM11 5H16V8H11Z" fill="#ff8fa6" stroke="none"/>
    <path d="M-14-12H-11V-9H-14ZM10-11H14V-9H10ZM-8 0H-6V2H-8ZM6 0H8V2H6Z" fill="#fffbe8" stroke="none"/>
    <path d="M-10 12H-7V15H-4M6 14H9" fill="none" stroke="#5a67bd" strokeWidth="1.4"/>
    <path d="M-7 9H-3V7H-1V9H2V7H4V9H7V10H-7Z" fill="#6c365c" stroke="none"/>
    <path d="M-18 0H-15V3H-18ZM15 0H18V3H15ZM1-6H3V-4H1Z" fill="#b8fbff" stroke="none"/>
    <path d="M-14-8H-10V-5H-14ZM10-8H14V-5H10Z" fill="#ff809d" stroke="none"/>
  </>
  return <>
    <path d="M0 0Q-15-20-20-7Q-21 4-3 3M0 0Q15-20 20-7Q21 4 3 3" fill={paint('pearl')} strokeWidth="1.2"/>
    <path d="M0 6Q-14 2-17 10Q-9 17 0 6Q14 2 17 10Q9 17 0 6" fill={paint('brass')}/>
    {[1,-1].map(i=><g key={i} transform={'scale('+i+' 1)'}>
      <path d="M6-6Q11-19 14-14M4 1L17-10M9-3L17-4M12-6L13-10" stroke="#c6854c" fill="none" strokeWidth=".77"/>
      <path d="M7-5Q15-14 18-8M11 8L15 9" fill="none" stroke="#fff9cb" strokeWidth="1.55"/>
    </g>)}
    <ellipse cy="4" rx="7" ry="12" fill={paint('fire')} strokeWidth="1.4"/>
    <circle cy="-6" r="5" fill={paint('rim')}/>
    <path d="M-5 1Q0 4 5 1" stroke="#aa4d2c" fill="none" strokeWidth=".94"/>
    <circle cy="-7" cx="-2" r="1.29" fill={gleam} stroke="none"/>
    <path d="M-6 6Q0 10 6 6M-4 12L-1 14" fill="none" stroke="#f7cf74" strokeWidth="1.2"/>
    <ellipse cy="10" rx="12" ry="11" fill={paint('glow')} stroke="none"/>
    <circle cy="8" r="3" fill={gleam} stroke="none"/>
  </>
}

const orbits: Record<Aura, number[][]> = {
  butterflies: [[36,60,1,-29],[146,27,.64,24],[171,127,.78,17],[79,175,.65,-20]],
  moon: [[148,31,1.06,13],[25,96,.59,-35],[154,158,.58,67]],
  petals: [[32,51,.78,42],[68,20,.49,-59],[142,26,.7,-31],[177,89,.56,73],[32,133,.58,16],[119,179,.57,25],[68,166,.44,-68],[158,151,.78,-41]],
  cranes: [[34,67,1.05,-27],[153,34,.73,13],[167,132,.88,-6],[69,170,.63,-23]],
  fireflies: [[39,54,.96,36],[166,64,.64,-46],[24,119,.58,14],[151,154,.91,-17],[73,174,.43,12]],
  pixel: [[31,73,1.03,-8],[144,30,.61,8],[166,141,.81,6],[54,157,.5,-9]],
}

function Orbit({ paint, code, preview }: Brush & { code: Aura; preview: boolean }) {
  const digital = code === 'pixel'
  const moon = code === 'moon'
  const colors = digital ? 'sky' : code === 'butterflies' || code === 'petals' ? 'silk' : 'brass'
  return <>
    <g stroke="none" opacity=".74">
      {Array.from({length:42},(_,i)=>{
        const a=i*2.18
        const x=100+Math.sin(a)*(71+i%22)
        const y=99+Math.cos(a)*(78-i%9)
        return <circle key={i} cx={x} cy={y} r={.61+(i%5)*.22} fill={paint(i%3 ? 'brass' : colors)}/>
      })}
    </g>
    <g fill="none" stroke={paint(colors)} opacity={moon ? .84 : .49}>
      <path d="M40 47C81-7 180 18 178 98M169 139Q124 197 49 151M30 132Q10 92 33 62" strokeWidth={moon ? 2.1 : 1.2}/>
      <path d="M24 77C16 144 93 201 150 157M37 44Q74 11 119 27" strokeDasharray={digital?'4 7':'1 4 5 6'} strokeWidth="1.6"/>
    </g>
    {Array.from({length:21}, (_,i)=>{
      const a = i*2.4
      const x = 100 + Math.cos(a)*(72+(i*9)%17), y = 101 + Math.sin(a)*(73+(i*7)%17)
      return <g key={i} transform={'translate('+x+' '+y+')'}>
        <g className="spark-drift" style={{ animationDelay: -i*.39+'s' }}>
          <circle r={6+i%5} fill={paint('glow')} stroke="none"/>
          {i%4===1 ? <Star paint={paint} at="scale(.5)"/> : digital
            ? <path d="M-2-2H2V2H-2Z" fill="#a0ffff" stroke="#6a4467" strokeWidth=".66"/>
            : <circle r={1.33+i%3*.42} fill="#fff4bb" stroke="#e79746" strokeWidth=".59"/>}
        </g>
      </g>
    })}
    {preview && <path d="M-51 30Q-72-11-37-48M45-43Q69-16 55 24" transform="translate(100 100)" stroke={paint(colors)} fill="none" opacity=".55" strokeWidth="1.46" strokeDasharray="9 3 1 4"/>}
    <g className="spark-orbit">
      {orbits[code].map(([x,y,k,turn],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
        <g className="spark-level">
          <g transform={'rotate('+turn+') scale('+k+')'}>
            <g className="spark-sway" style={{ animationDelay: -i*1.16+'s' }}>
              <circle r="24" fill={paint('glow')} opacity=".86" stroke="none"/>
              <g className="spark-motif" style={{ animationDelay: -i*.31+'s' }}>
                <Motif code={code} paint={paint}/>
              </g>
            </g>
          </g>
        </g>
      </g>)}
    </g>
    {preview && <g transform="translate(100 100)">

      <Star paint={paint} at="translate(-36 45) scale(.57)"/><Star paint={paint} at="translate(28 -41) scale(.41)"/>
      <circle r="56" fill={paint('glow')} stroke="none"/>
      <g transform="scale(1.96)"><Motif code={code} paint={paint}/></g>
    </g>}
  </>
}

function Illustration({ code, preview = false }: { code: Trinket; preview?: boolean }) {
  const prefix = useId().replaceAll(':','') + '-adornment-'
  const paint: Paint = key => 'url(#'+prefix+key+')'
  const Piece = isAccessory(code) ? body[code] : null
  return <g stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" pointerEvents="none">
    <Palette prefix={prefix} cool={code === 'pixel' || code === 'goggles'}/>
    {preview && Piece && <ellipse cx="100" cy="172" rx="81" ry="16" fill={paint('dust')} stroke="none" opacity=".31"/>}
    {Piece ? <Piece paint={paint}/> : <Orbit paint={paint} code={code as Aura} preview={preview}/>}
  </g>
}

export function TrinketArt({ code }: { code: Trinket }) {
  return <svg viewBox="0 0 200 200" role="presentation" aria-hidden="true" className="trinket-art">
    <Illustration code={code} preview/>
  </svg>
}

export function AuraLayer({ code }: { code?: Aura | null }) {
  if (!code) return null
  return <g data-aura={code} transform="translate(2 16) scale(1.58)">
    <Illustration code={code}/>
  </g>
}

export function AccessoryLayer({ code, outfit, pose, portrait = false }: {
  code?: Accessory | null; outfit: OutfitId; pose: Drawing; portrait?: boolean
}) {
  if (!code) return null
  const { x,y,span,angle,scale,profile,drawing } = landmarks(outfit, pose, portrait)
  const side = profile === -1 ? 1 : -1
  const rest = drawing === 'lie'
  const holding = ['sip','cocoa','read','doze','sleep','hug','tea','milk'].includes(drawing)
  const head = outfit === 'pajamas' || outfit === 'jade' ? 55 : 72
  const k = scale
  const cap = Math.min(k, (y-9)/(head+74), rest ? .83 : 1.1)
  const fit = (dx: number, dy: number, w: number, h: number, cx: number, cy: number, tilt = 0) =>
    'translate('+dx+' '+dy+') rotate('+tilt+') scale('+w+' '+h+') translate('+(-cx)+' '+(-cy)+')'
  const location = {
    blossom: fit((rest ? -26 : side*51)*k,-59*k,.4*k,.4*k,96,90,side*16),
    crown: fit(-profile*26*cap,-head*cap,.47*cap,.47*cap,100,145,-profile*7),
    monocle: fit(side*span/2,0,.41*k,.41*k,93,77),
    goggles: fit(0,0,span/87,.47*k,100,94),
    tassel: fit((rest ? 52 : side*54)*k,11*k,.35*k,.35*k,99,40,-angle*.82),
    scarf: fit(-profile*16*k+(rest?15:0),(holding?68:47)*k,(holding?.52:.56)*k,rest?.32:(holding?.4:.51)*k,98,71,rest?-24:0),
  }[code]
  return <g data-accessory={code} transform={'translate('+x+' '+y+') rotate('+angle+')'}>
    <g transform={location}><g className="adornment-pin"><Illustration code={code}/></g></g>
  </g>
}
