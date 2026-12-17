import type { Cue, Furnishing } from './lifeScene'
import { approach } from './roomGeometry.ts'

export type TeaChoice = 'stay' | 'wisp' | 'knock' | 'listen' | 'plum' | 'moon'
type TeaAnswer = { id: TeaChoice; reply: () => Cue[] }
export type TeaBeat = {
  part: 1 | 2 | 3
  answers?: [TeaAnswer, TeaAnswer]
  mark?: 'plum' | 'moon'
  final?: boolean
}

export const teaCopy = {
  zh: {
    title: '一起喝杯茶', invite: '茶刚泡好，坐一会儿吗？', start: '坐下喝茶', replay: '重看喝茶',
    skip: '跳过这段', saving: '正在保存…', failed: '没能保存这次首访。', retry: '重试保存',
    chapters: ['第三只茶杯', '杯里的敲门声', '给你留个座'],
    next: '下一句', finish: '喝完啦', pause: '暂停', resume: '继续', walking: '这边坐，茶还热着呢。',
    stay: '挨着你坐', wisp: '让{ghost}先闻闻', knock: '也轻敲两下', listen: '贴近杯口听听',
    plum: '画一朵梅花', moon: '画一弯月牙',
  },
  en: {
    title: 'Tea for Two', invite: 'The tea is ready. Have a seat?', start: 'Have tea', replay: 'Replay tea',
    skip: 'Skip scene', saving: 'Saving…', failed: 'Couldn’t save your first visit.', retry: 'Retry saving',
    chapters: ['A third cup', 'A knock in the cup', 'A seat for you'],
    next: 'Next', finish: 'Finish tea', pause: 'Pause', resume: 'Resume', walking: 'Over here, while the tea’s hot!',
    stay: 'Sit by you', wisp: 'Let {ghost} sniff', knock: 'Tap twice back', listen: 'Listen closely',
    plum: 'A plum blossom', moon: 'A crescent moon',
  },
}

const title: NonNullable<Cue['title']> = [teaCopy.zh.title, teaCopy.en.title]

// Each question builds only its chosen continuation. Earlier replies belong to
// this performance, so an interruption or a replay needs no saved branch state.
export function teaOpening(table?: Furnishing): Cue[] {
  const station = table ? { furniture: table.code, point: approach(table), flipped: table.flipped } : {}
  const sit = table ? 'sit' : 'glance'
  const sip = table ? 'sip' : 'reach'

  function beat(part: TeaBeat['part'], action: Cue['action'], wisp: Cue['wisp'], zh: string, en: string,
    detail: Omit<TeaBeat, 'part'> = {}): Cue {
    return {
      ...station, action, wisp, title, line: [zh, en], tea: { part, ...detail },
      ms: detail.answers ? 0 : detail.final ? 6000 : 4600,
    }
  }

  function pour(first: 'stay' | 'wisp'): Cue[] {
    return [
      first === 'stay'
        ? beat(1, sit, 'peek', '好，往里挪半寸。咦，怎么有条小尾巴夹在咱俩中间？',
          'Scoot over just a bit. Wait, whose little tail is that between us?')
        : beat(1, 'glance', 'orbit', '慢点儿吸！梅花香都叫你卷走了，留点儿给人家呀。',
          'Easy there! Leave a little plum blossom scent for our guest!'),
      beat(1, 'reach', 'table', '有啦！把壶盖翻过来，刚好是只小茶杯。',
        'I know! Turn the teapot lid upside down. One tiny teacup.'),
      beat(1, sip, 'peek', '你喝茶，我喝茶，{ghost}嘛……专喝茶上头那一缕白烟。',
        'Tea for you, tea for me… and that curl of steam for {ghost}.'),
      beat(2, 'glance', 'hide', '笃、笃。……你也听见了？我去瞧瞧是谁敲门。',
        'Tap, tap. …You heard that too? I’ll see who’s at the door.'),
      beat(2, 'window', 'table', '门外没人。笃、笃……哎，声音是从你杯子里传出来的！',
        'Nobody there. Tap, tap… Hey, it’s coming from your cup!', { answers: [
          { id: 'knock', reply: () => secret(first, 'knock') },
          { id: 'listen', reply: () => secret(first, 'listen') },
        ] }),
    ]
  }

  function secret(first: 'stay' | 'wisp', second: 'knock' | 'listen'): Cue[] {
    return [
      ...(second === 'knock' ? [
        beat(2, 'glance', 'peek', '笃、笃。你一回它，壶盖底下就冒出两个小泡泡！',
          'Tap, tap. You answered, and two little bubbles popped up under the lid!'),
        beat(2, 'reach', 'orbit', '逮到啦！{ghost}，拿尾巴尖敲人家的杯子，好玩吗？',
          'Caught you, {ghost}! Tapping our guest’s cup with the tip of your tail, eh?'),
        beat(2, sit, 'follow', '不如就拿它当暗号。以后你敲两下，我就知道该添水啦。',
          'Let’s make that our signal. Two taps from you and I’ll put the kettle on.'),
      ] : [
        beat(2, 'glance', 'peek', '嘘……听见没有？两声响之后，还有一声小小的呼噜。',
          'Shh… Hear that? Two taps, then the tiniest little snore.'),
        beat(2, sit, 'table', '原来{ghost}趴在壶盖上睡着了。尾巴一垂，就敲一下你的杯沿。',
          '{ghost} fell asleep on the lid. Every time that tail droops it taps your cup.'),
        beat(2, sip, 'follow', '先不叫醒它。咱们偷一会儿懒，谁也不许催谁。',
          'Let’s let our little friend sleep. We can be lazy too. No hurrying each other.'),
      ]),
      beat(3, 'reach', 'table', '哎呀，你瞧这张纸。我备了一肚子迎客词，一句也没用上。',
        'Oh, look at this. I wrote a whole welcome speech and didn’t use a word of it.'),
      beat(3, 'read', 'peek', '“贵客光临，蓬荜生……”噗，还是刚才那声“笃”好听。',
        '“Honoured guest, your presence graces…” Pfft. I liked that little tap better.'),
      beat(3, 'write', 'follow', '翻过来，折成杯垫吧。给你的这面画个什么好？',
        'Let’s turn it over and fold it into a coaster. What should I draw on your side?', { answers: [
          { id: 'plum', reply: () => leaveSeat(first, second, 'plum') },
          { id: 'moon', reply: () => leaveSeat(first, second, 'moon') },
        ] }),
    ]
  }

  function leaveSeat(first: 'stay' | 'wisp', second: 'knock' | 'listen', mark: 'plum' | 'moon'): Cue[] {
    return [
      mark === 'plum'
        ? beat(3, 'write', 'peek', '一点、两点……第五瓣歪了。正好，像被风吹过似的。',
          'One, two… Oops, the fifth petal’s crooked. Just like the wind caught it!', { mark })
        : beat(3, 'write', 'table', '弯弯的一笔，再添颗小星星。茶水一晃，月亮也跟着晃。',
          'One curved stroke and a little star. Give the tea a swirl and the moon rocks too.', { mark }),
      first === 'stay'
        ? beat(3, sit, 'peek', '就搁我边上，和刚才一样。中间还得给那条尾巴留半寸。',
          'Right here beside me, just like before. Half an inch in between for that tail.', { mark })
        : beat(3, sip, 'table', '杯子给你摆好啦。头一缕茶香，照例分给咱们的小茶客。',
          'Your cup goes here. First sniff goes to our little tea guest, as agreed.', { mark }),
      second === 'knock'
        ? beat(3, 'reach', 'orbit', '笃、笃。好啦，这回是我敲的。下次，换你来敲。',
          'Tap, tap. That was me this time. Next time it’s your turn.', { mark })
        : beat(3, 'glance', 'follow', '嘘，呼噜声停了。咱们再坐一小会儿，装作没发现。',
          'Shh, the snoring’s stopped. Let’s sit a little longer and pretend we didn’t notice.', { mark }),
      mark === 'plum'
        ? beat(3, 'welcome', 'peek', '下回推门进来，认准那朵歪歪的梅花。那儿就是你的位置啦。',
          'Next time you come in, look for the crooked plum blossom. That’s your seat.', { mark, final: true })
        : beat(3, 'welcome', 'peek', '哪怕大白天来，也找得到这弯小月亮。月亮底下的位置，留给你啦。',
          'Even in broad daylight you’ll find this little moon. The seat beneath it is yours.', { mark, final: true }),
    ]
  }

  return [
    beat(1, 'reach', 'follow', '来得正好！我刚学会一招，倒茶能让两只杯子一样满。',
      'Perfect timing! I learnt a trick for pouring two cups exactly even.'),
    beat(1, 'glance', 'peek', '一杯给你，一杯给我……哎？怎么有三张嘴？',
      'One for you, one for me… Hang on. Why are there three mouths?'),
    beat(1, table ? 'sip' : 'glance', 'table', '瞧，{ghost}盯上你的茶了。你打算怎么办？',
      'Look, {ghost} has an eye on your tea. What’s your move?', { answers: [
        { id: 'stay', reply: () => pour('stay') },
        { id: 'wisp', reply: () => pour('wisp') },
      ] }),
  ]
}
