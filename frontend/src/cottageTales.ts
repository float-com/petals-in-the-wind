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
    const item = ctx.furniture.find(f => f.code === furniture)
    const point = item ? approach(item) : i === 0 ? { x: 50, y: 66 } : undefined
    return { line, action, furniture, point, wisp, title: tale.title, savedCake: tale.id === 'cake',
      carry: tale.id === 'bookmark' && i === 1, ms: 4300 }
  })
}
