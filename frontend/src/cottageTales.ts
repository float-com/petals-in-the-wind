import type { Cue, RoomContext } from './lifeScene'
import type { FurnitureCode } from './expansion'
import { approach } from './roomGeometry.ts'

type Pair = [string, string]
type Beat = [Pair, Cue['action'], FurnitureCode?, Cue['wisp']?]
type Tale = {
  id: string
  title: Pair
  needs?: FurnitureCode[]
  when?: (room: RoomContext, away: number) => boolean
  beats: Beat[]
}

// These are domestic vignettes, so none may award a chapter, a gift or a meal.
export const tales: Tale[] = [
  { id: 'echo', title: ['隔竹和诗', 'The bamboo reply'], when: r => r.scene === 'bamboo', beats: [
    [['竹林那头有人在和诗。', 'Someone beyond the bamboo is answering my verse.'], 'window', undefined, 'follow'],
    [['我说「山有月」，它说「沙沙沙」。', 'I say “Moon over the hill.” It says “Shh, shh, shh.”'], 'glance', undefined, 'peek'],
    [['换你来，念一句短的。', 'Your turn. A short line, please.'], 'reach', undefined, 'orbit'],
    [['听！这回有两片叶子在鼓掌。', 'Hear that? Two leaves are clapping for you.'], 'welcome', undefined, 'follow'],
  ] },
  { id: 'cloud_sea', title: ['云上的渡口', 'A ferry in the clouds'], when: r => r.scene === 'bamboo', beats: [
    [['云海涨潮啦，赶紧把鞋脱了。', 'The cloud tide’s coming in. Shoes off!'], 'tiptoe', undefined, 'follow'],
    [['拿一片落叶做船。', 'This leaf can be our ferry.'], 'reach', undefined, 'peek'],
    [['{ghost}，你来掌舵。', 'Take the helm, {ghost}.'], 'glance', undefined, 'orbit'],
    [['靠岸喽。终点是你的肩膀。', 'All ashore! Our last stop is your shoulder.'], 'welcome', undefined, 'follow'],
  ] },
  { id: 'homeward', title: ['最后一盏灯', 'One light left'], when: r => r.scene === 'harbor', beats: [
    [['我给每条回港的船都点了灯。', 'I lit a lantern for every boat coming home.'], 'window', undefined, 'follow'],
    [['怎么还剩一盏？', 'Why is there one left?'], 'glance', undefined, 'peek'],
    [['噢，原来是给你的。', 'Oh! This one’s yours.'], 'reach', undefined, 'orbit'],
    [['把它挂高些，你就能看见家。', 'I’ll hang it high so you can find your way home.'], 'tiptoe', undefined, 'follow'],
  ] },
  { id: 'waves', title: ['碎金一袋', 'A pocket of gold'], when: r => r.scene === 'harbor', beats: [
    [['水面碎金这么多，捞一袋好不好？', 'What if we scooped up some of that gold on the water?'], 'glance', undefined, 'follow'],
    [['借我一只小碗。', 'Lend me a little bowl.'], 'reach', undefined, 'peek'],
    [['咦，只剩半碗星星。', 'Hmm. Half a bowl of stars.'], 'window', undefined, 'orbit'],
    [['那就分你一半，放进梦里。', 'Half for you. Save them for your dreams.'], 'welcome', undefined, 'follow'],
  ] },
  { id: 'snowman', title: ['雪人的围巾', 'A scarf for the snowman'], when: r => r.scene === 'snow_lodge', beats: [
    [['窗外那棵松树，像不像个雪人？', 'Doesn’t that pine outside look like a snowman?'], 'window', undefined, 'follow'],
    [['要不要借它一条围巾？', 'Should we lend it a scarf?'], 'glance', undefined, 'peek'],
    [['一阵风就把围巾系好了。', 'One gust tied the knot for us.'], 'tiptoe', undefined, 'orbit'],
    [['红彤彤的，原来是两只小鸟。', 'It’s bright red. Oh, it’s a pair of birds!'], 'welcome', undefined, 'follow'],
  ] },
  { id: 'crackle', title: ['炉火传话', 'A word from the fire'], when: r => r.scene === 'snow_lodge', beats: [
    [['炉火噼啪响，像在叫谁。', 'The fire’s crackling. Is it calling someone?'], 'glance', undefined, 'follow'],
    [['等我把茶杯挪近点。', 'Let me move my cup a little closer.'], 'reach', undefined, 'peek'],
    [['一声是「冷」，两声是「快喝」。', 'One pop means “cold.” Two mean “drink up.”'], 'sip', undefined, 'orbit'],
    [['第三声我听懂啦，「再坐一会」。', 'I know the third one. “Stay a little longer.”'], 'sit', undefined, 'follow'],
  ] },
  { id: 'bookmark', title: ['阿飘书签', 'A Very Floaty Bookmark'], needs: ['bookshelf', 'chair'], beats: [
    [['这本怪谈可吓人了。', 'This ghost story is terrifying.'], 'window', 'bookshelf', 'hide'],
    [['咦，怎么有一页自己飘起来了？', 'Wait. Why is this page floating?'], 'read', 'chair', 'follow'],
    [['{ghost}，再挡着，我就拿你当书签啦！', 'One more peek and you’re my bookmark, {ghost}!'], 'read', 'chair', 'peek'],
    [['哎，这一页还会脸红呢。', 'Oh! This page can blush.'], 'sit', 'chair', 'orbit'],
  ] },
  { id: 'cake', title: ['少了一口的梅花糕', 'The Missing Bite'], needs: ['wooden_table'],
    when: room => room.status.memories.some(m => ['food', 'cook'].includes(m.kind) && m.key.endsWith('plum_cake')), beats: [
      [['数一数，梅花糕有五个瓣。', 'Five petals on a plum cake. Count with me!'], 'window', 'wooden_table', 'table'],
      [['一、二、三、四……', 'One, two, three, four…'], 'sit', 'wooden_table', 'hide'],
      [['第五瓣，怎么在你脸上？', 'Why is the fifth one on your cheek?'], 'welcome', undefined, 'peek'],
      [['好啦，咱俩一人一半，口供也要一样。', 'We’ll split it. Let’s get our story straight.'], 'sip', 'wooden_table', 'table'],
    ] },
  { id: 'grow', title: ['今天也要长高', 'A Little Taller'], needs: ['plum_bonsai'], beats: [
    [['昨天你才到这儿。', 'Yesterday you were only this tall.'], 'window', 'plum_bonsai'],
    [['偷偷告诉你，我给水里加了句好话。', 'I whispered a compliment into your water.'], 'water', 'plum_bonsai', 'follow'],
    [['欸？长高了半片叶子！', 'Look! Half a leaf taller!'], 'tiptoe', 'plum_bonsai'],
    [['也夸夸我嘛，我试试。', 'Now say something nice to me. For science.'], 'welcome'],
  ] },
  { id: 'quilt', title: ['不许抢被子', 'My Half of the Quilt'], needs: ['bed'],
    when: r => r.atmosphere.period === 'late', beats: [
      [['说好了一人一半。', 'We agreed. Half each.'], 'sit', 'bed', 'follow'],
      [['你怎么连我的一半也卷走了？', 'How did you end up with my half too?'], 'wake', 'bed', 'peek'],
      [['算啦，你往里挪一点。', 'Fine. Scoot over a little.'], 'lie', 'bed', 'table'],
      [['明早记得……叫我……', 'In the morning… wake me…'], 'lie', 'bed', 'follow'],
    ] },
  { id: 'drops', title: ['雨声有几种', 'Counting Raindrops'], when: r => r.atmosphere.weather === 'rain', beats: [
    [['嘘，听。檐上是咚咚。', 'Shh. A little drum on the roof.'], 'window'],
    [['落到手心里，是嗒。', 'A tiny tap in my palm.'], 'tiptoe'],
    [['还有咕噜噜……', 'And a long, low rumble…'], 'glance', undefined, 'peek'],
    [['啊，那是我的肚子。', 'Oh. That one was my tummy.'], 'wake'],
  ] },
  { id: 'light', title: ['灯笼里的小秘密', 'A Secret in the Lantern'], needs: ['red_lantern'],
    when: r => r.atmosphere.period === 'evening', beats: [
      [['这盏灯里藏着一个字。', 'There’s a word hidden in this lantern.'], 'tiptoe', 'red_lantern'],
      [['猜猜看？跟你有点关系。', 'Guess! It has something to do with you.'], 'glance', 'red_lantern', 'orbit'],
      [['是个「归」字。', 'It says “home”.'], 'window', 'red_lantern'],
      [['这样，走多远都认得回来的路。', 'However far you wander, you’ll see the way back.'], 'welcome'],
    ] },
  { id: 'lunch', title: ['堂主的午休', 'The Director’s Lunch Break'], needs: ['rug'],
    when: r => r.atmosphere.period === 'afternoon', beats: [
      [['本堂主宣布，开个短会。', 'I hereby call a very short meeting.'], 'welcome', 'rug', 'follow'],
      [['议题是，地毯够不够软？', 'On the agenda… is this rug soft enough?'], 'sit', 'rug', 'peek'],
      [['要认真考察……', 'Requires careful… research…'], 'doze', 'rug'],
      [['呼……全票通过。', 'Zzz… unanimous.'], 'doze', 'rug'],
    ] },
  { id: 'cup', title: ['一杯奇怪的茶', 'A Curious Cup'], needs: ['tea_table'], beats: [
    [['今天泡的是云雾茶。', 'I’ve brewed us a cup of cloud tea.'], 'window', 'tea_table', 'table'],
    [['好香！等一下……', 'Smells lovely! Wait a moment…'], 'sip', 'tea_table', 'table'],
    [['{ghost}，别装茶雾了，我看见你笑啦。', 'Nice try, {ghost}. Steam doesn’t giggle.'], 'glance', 'tea_table', 'peek'],
    [['来，给你也倒一杯。', 'Here. A little cup for you too.'], 'sip', 'tea_table', 'orbit'],
  ] },
  { id: 'unsent', title: ['没有寄出的信', 'The Unsent Letter'], needs: ['wooden_table'],
    when: r => (r.stats.intimacy ?? 0) >= 70, beats: [
      [['「见字如面」……', '“Until we meet again…”'], 'write', 'wooden_table'],
      [['收信人的名字，写了整整一行。', 'I used a whole line just for your name.'], 'write', 'wooden_table', 'table'],
      [['可我刚一抬头，你就在这儿了。', 'Then I looked up, and there you were.'], 'glance', 'wooden_table'],
      [['那就亲口说吧。今天很想你。', 'I’ll say it myself. I missed you today.'], 'welcome'],
    ] },
  { id: 'petal', title: ['抓住那片花瓣', 'Catch That Petal'], when: r => r.scene === 'greenhouse', beats: [
    [['快看，那片花瓣在倒着飞！', 'That petal is flying backwards!'], 'window'],
    [['左边！不对，右边！', 'Left! No, right!'], 'glance', undefined, 'orbit'],
    [['嘿，抓到你啦！', 'Ha! Got you!'], 'tiptoe', undefined, 'peek'],
    [['送你，夹进今天的日记里吧。', 'For you. Press it in today’s diary.'], 'welcome'],
  ] },
  { id: 'stars', title: ['城市里的星星', 'Stars in the City'], when: r => r.scene === 'cyber', beats: [
    [['这座城把星星挂在了楼上。', 'This city hangs its stars on buildings.'], 'window'],
    [['那盏蓝的一闪一闪，像在眨眼。', 'The blue one keeps winking at me.'], 'tiptoe'],
    [['我也眨一下。', 'I’ll wink back.'], 'glance', undefined, 'peek'],
    [['呀，整条街都亮啦！', 'Oh! Now the whole street is awake!'], 'welcome'],
  ] },
  { id: 'rest-eyes', title: ['下课铃', 'The Quiet Bell'], when: r => !!r.justStudied, beats: [
    [['刚才那一页，{ghost}看了二十五分钟。', '{ghost} spent twenty-five minutes on that page.'], 'read', undefined, 'peek'],
    [['它说，最后一行有个错字。', 'It says the last line has a typo.'], 'glance'],
    [['我凑近一瞧……是一粒芝麻。', 'On closer inspection… a sesame seed.'], 'tiptoe'],
    [['好了，错字吃掉啦。抬头看看远处吧。', 'Typo eaten! Let’s look out into the distance.'], 'window', undefined, 'follow'],
  ] },
  { id: 'frame', title: ['照片外面', 'Outside the Frame'], when: r => !!r.framed, beats: [
    [['照片里少了一个人。', 'Someone is missing from that photo.'], 'glance'],
    [['在镜头后头，笑得眼睛都眯起来那个。', 'The one grinning behind the camera.'], 'tiptoe'],
    [['{ghost}，下次请你按快门。', 'Next time, {ghost}, you press the shutter.'], 'reach', undefined, 'peek'],
    [['只许拍一张。上回你把整面墙都拍满了！', 'Just one! Last time you filled the wall!'], 'welcome', undefined, 'orbit'],
  ] },
  { id: 'two-colors', title: ['一枝借一枝', 'A Borrowed Petal'], when: r => !!r.flowerTable, beats: [
    [['咦，两种颜色的花挤在一块儿。', 'Two colors snuggled up together.'], 'glance'],
    [['一朵掉了花瓣，另一朵正好接住。', 'One drops a petal. The other catches it.'], 'reach'],
    [['我来给它们换一点水。', 'A little fresh water for you both.'], 'water', undefined, 'table'],
    [['今天谁也不用一个人开花啦。', 'Nobody has to bloom alone today.'], 'rise'],
  ] },
  { id: 'fifth-light', title: ['第五颗星', 'The Fifth Star'], when: r => r.ghostLevel === 5, beats: [
    [['从前{ghost}只能飘到这么高。', '{ghost} could only float this high once.'], 'glance', undefined, 'hide'],
    [['现在呢？给我看看你的绝招。', 'And now? Show us your best trick.'], 'welcome', undefined, 'orbit'],
    [['呀，头顶上多了一片星空。', 'Oh! A whole sky full of stars.'], 'tiptoe', undefined, 'peek'],
    [['第五颗最亮，就留给你当夜灯。', 'Keep the brightest one as a night-light.'], 'window', undefined, 'follow'],
  ] },
  { id: 'parasol', title: ['晴天小雨', 'A Very Local Shower'], when: r => r.outfit === 'jade', beats: [
    [['这把伞专门用来挡晴天里的雨。', 'This parasol is for rain on sunny days.'], 'parasol'],
    [['不信？{ghost}，预备。', 'Don’t believe me? Ready, {ghost}?'], 'fan', undefined, 'peek'],
    [['三、二、一……花瓣雨！', 'Three, two, one… a shower of petals!'], 'dance', undefined, 'orbit'],
    [['喏，落在伞上的送你。', 'The ones that landed here are yours.'], 'lotus'],
  ] },
  { id: 'clue', title: ['失物招领', 'Lost and Found'], when: r => r.outfit === 'detective', beats: [
    [['门锁没坏，窗也关着。', 'Lock intact. Windows shut.'], 'inspect'],
    [['偏偏有一把多出来的钥匙。', 'Yet here we have an extra key.'], 'clue'],
    [['原来是我昨天给明天的自己留的。', 'Ah! I left it for my future self.'], 'notes'],
    [['结案。明天的我可真聪明！', 'Case closed. Tomorrow me is brilliant!'], 'case'],
  ] },
  { id: 'bottle', title: ['瓶装海风', 'Bottled Breeze'], when: r => r.outfit === 'sailor', beats: [
    [['报告船长，远处有一朵白云。', 'Captain! One white cloud ahead.'], 'salute'],
    [['白云正在逆风飞行。', 'It’s flying against the wind.'], 'scope', undefined, 'orbit'],
    [['白云还会打喷嚏。', 'Our cloud just sneezed.'], 'shell', undefined, 'peek'],
    [['{ghost}，下次躲好尾巴呀。', 'Hide your tail next time, {ghost}.'], 'boat'],
  ] },
  { id: 'icing', title: ['奶油山峰', 'Cream Peaks'], when: r => r.outfit === 'patisserie', beats: [
    [['奶油打到什么程度才算好？', 'How long should we whip the cream?'], 'whisk'],
    [['提起来，尖尖的，像座小山。', 'Lift it. A tiny mountain peak!'], 'pipe'],
    [['山上长了一颗草莓。', 'A berry grows on the summit.'], 'berry'],
    [['啊呜。现在该给这座山下雪啦。', 'Chomp! Time for a dusting of snow.'], 'taste'],
  ] },
  { id: 'potion', title: ['变猫药水', 'The Cat Potion'], when: r => r.outfit === 'witch', beats: [
    [['先放三滴月光。', 'Three drops of moonlight.'], 'potion'],
    [['再念一句咒语……喵？', 'And the magic word… meow?'], 'spell'],
    [['成功啦！等等，猫本来就在这儿。', 'Success! Wait, the cat was here already.'], 'cat'],
    [['那刚才是谁喵了一声？', 'Then who just meowed?'], 'crystal', undefined, 'hide'],
  ] },
  { id: 'arcade', title: ['多一条命', 'One More Life'], when: r => r.outfit === 'neon', beats: [
    [['最后一关，让我来。', 'Last stage. Let me try.'], 'playpad'],
    [['左、右、跳！', 'Left, right, jump!'], 'beat'],
    [['哎呀，掉下去了。', 'Whoops. Down I go.'], 'paw', undefined, 'peek'],
    [['你给我续了一条命？那就双人玩！', 'You gave me a life? Let’s play co-op!'], 'peace'],
  ] },
  { id: 'chimes', title: ['摇一签好运', 'A Little Luck'], when: r => r.outfit === 'pajamas', beats: [
    [['手心里藏一个愿望。', 'Hide a wish in your palm.'], 'pray'],
    [['铃响之前不能偷看。', 'No peeking till the bell rings.'], 'bell'],
    [['抽到一张空白的签。', 'We drew a blank slip.'], 'fortune'],
    [['太好啦！今天的好运，自己写。', 'Perfect! Write your own good luck today.'], 'bow'],
  ] },
  { id: 'moon', title: ['月亮的口袋', 'A Pocket for the Moon'], when: r => r.outfit === 'gothic', beats: [
    [['今晚的月亮有点沉。', 'The moon feels heavy tonight.'], 'moon'],
    [['抖一抖裙摆，看看掉出什么。', 'Let’s give this skirt a shake.'], 'twirl'],
    [['一颗、两颗……原来装满了星星！', 'One, two… it was full of stars!'], 'star'],
    [['给你一颗，赶路时用。', 'Take one for the road.'], 'wink'],
  ] },
  { id: 'return', title: ['你终于回来啦', 'There You Are'], when: (_, away) => away >= 180, beats: [
    [['我跟{ghost}打了个赌。', 'I made a bet with {ghost}.'], 'glance', undefined, 'hide'],
    [['谁先听到你的脚步，谁就赢。', 'First to hear your footsteps wins.'], 'tiptoe', undefined, 'follow'],
    [['我输了。它一直贴在门上呢。', 'I lost. Somebody was glued to the door.'], 'wake', undefined, 'peek'],
    [['不过最先说想你的，肯定是我。', 'But I get to say I missed you first.'], 'welcome'],
  ] },
]

export function eligibleTales(ctx: RoomContext, away: number, seen: string[]) {
  return tales.filter(t => !seen.includes(t.id) && (!t.when || t.when(ctx, away)) &&
    (!t.needs || t.needs.every(code => ctx.furniture.some(f => f.code === code))))
}

export function scriptFor(tale: Tale, ctx: RoomContext): Cue[] {
  return tale.beats.map(([line, action, furniture, wisp], i) => {
    const station = tale.id === 'two-colors' ? ctx.flowerTable : furniture
    const item = ctx.furniture.find(f => f.code === station)
    const point = item ? approach(item) : i === 0 ? { x: 50, y: 66 } : undefined
    return { line, action, furniture: station, point, wisp, title: tale.title, savedCake: tale.id === 'cake',
      carry: tale.id === 'bookmark' && i === 1, ms: 4300 }
  })
}
