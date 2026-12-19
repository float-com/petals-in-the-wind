import type { Atmosphere } from './api'
import type { FurnitureCode } from './expansion'

type Pair = [string, string]
type Moments = [Pair, Pair, Pair]

// Each time of day has a quiet, an ordinary and a cheerful response.
const lines: Record<FurnitureCode, Record<Atmosphere['period'], Moments>> = {
  plum_screen: {
    morning: [
      ['隔着一枝梅，今早先不见客。', 'One plum branch between us and morning callers.'],
      ['朝阳把梅影印到屏风背面了。', 'The sun printed plum shadows on the back.'],
      ['开门迎春！先把这折山水展开！', 'Open the hills wide and let spring in!'],
    ],
    afternoon: [
      ['屏风借我半面阴凉吧。', 'May I borrow a little shade?'],
      ['绢上的鸟是不是悄悄挪了窝？', 'Has that painted bird moved its nest?'],
      ['阿飘露馅啦，影子从绢上跑过去了！', 'Caught you, Wisp! Your shadow ran across the silk!'],
    ],
    evening: [
      ['山头最后一点红，别褪得太快。', 'Stay a little longer, red on the ridge.'],
      ['屏中远山也该点灯了。', 'Time to light the lamps in those painted hills.'],
      ['看，晚霞给梅花描了道金边！', 'The sunset put gold rims on our blossoms!'],
    ],
    late: [
      ['合一扇，今晚睡得安静些。', 'One fold in, a little quieter tonight.'],
      ['月亮正好藏在两枝梅中间。', 'The moon is tucked between two plum branches.'],
      ['猜猜我躲在哪幅山水里？', 'Guess which painted hill I’m behind!'],
    ],
  },
  goldfish_bowl: {
    morning: [
      ['金鱼起得早，陪我醒醒神吧。', 'Morning, fish. Help me wake up?'],
      ['水面上浮着一枚小太阳。', 'A tiny sun floats on the water.'],
      ['早呀小红尾！谁先游完一圈？', 'Morning, Redtail! Race you around the bowl!'],
    ],
    afternoon: [
      ['我数泡泡，你数尾巴，好吗？', 'I’ll count bubbles. Will you count tails?'],
      ['阿飘，倒影可不是第三条鱼。', 'Wisp, your reflection isn’t a third fish.'],
      ['它用尾巴写了个大大的八！', 'A giant eight drawn with just a tail!'],
    ],
    evening: [
      ['一圈一圈，心也慢下来了。', 'Round and round. I’m slowing down too.'],
      ['晚饭前，小鱼也来巡一遍缸沿。', 'The fish patrol the rim before supper.'],
      ['晚霞掉水里啦，快接住！', 'Catch the sunset! It fell in the water!'],
    ],
    late: [
      ['别敲缸，它们也要歇啦。', 'No tapping. They need their rest too.'],
      ['水底还有个月亮，圆得很。', 'There’s a lovely round moon below.'],
      ['阿飘和小鱼互道晚安，都是吐泡泡！', 'Wisp and the fish both say goodnight in bubbles!'],
    ],
  },
  music_box: {
    morning: [
      ['今天先听轻一点的曲子。', 'Something soft to start the day.'],
      ['唱针落下，第一声比鸟儿还早。', 'The needle beats the birds to the first note.'],
      ['第一支晨曲，送给刚睁眼的你！', 'A dawn tune for your sleepy eyes!'],
    ],
    afternoon: [
      ['慢半拍也没关系。', 'It’s fine to be half a beat behind.'],
      ['午后适合让唱盘转两圈。', 'Two turns of the record for the afternoon.'],
      ['来，跟我一起给这段打拍子！', 'Clap along with me on this bit!'],
    ],
    evening: [
      ['听到尾音，肩膀就松下来啦。', 'My shoulders relax on that last note.'],
      ['这个调子，正好配窗外归鸟。', 'A tune for the birds coming home.'],
      ['把夕阳唱成一朵金喇叭花！', 'Let’s sing the sunset into a golden bloom!'],
    ],
    late: [
      ['给我留一段安静的间奏吧。', 'Leave a quiet space between the notes.'],
      ['把唱针抬起来，晚安留给明天听。', 'Lift the needle. Save the lullaby for tomorrow.'],
      ['轻轻哼，别惊动隔壁的梦。', 'Hum softly. The dreams next door are asleep.'],
    ],
  },
  incense_burner: {
    morning: [
      ['香烟绕了个小弯，我也缓一缓。', 'The smoke takes a detour. I’ll slow down too.'],
      ['开窗，把清晨的风借来一缕。', 'A breath of morning through the window.'],
      ['今天这缕香，打了个漂亮的结！', 'Look at that perfect knot in the smoke!'],
    ],
    afternoon: [
      ['午后的烦恼，就跟着烟散吧。', 'Afternoon worries, drift away.'],
      ['炉盖上有一颗小小的露珠。', 'A tiny bead of dew on the lid.'],
      ['阿飘，别和青烟比谁飘得高！', 'Wisp, don’t race the incense to the ceiling!'],
    ],
    evening: [
      ['我看着余烟，你陪我坐会儿。', 'Sit with me while the smoke fades.'],
      ['铜盖暖了，屋里也静了。', 'Warm bronze, quiet room.'],
      ['烟绕着灯走，像条小金龙！', 'Smoke winding by the lamp. A tiny gold dragon!'],
    ],
    late: [
      ['睡前把这炉香收好。', 'Let’s put the burner away before sleep.'],
      ['炉里只剩一点梅香了。', 'Just a trace of plum left in the bowl.'],
      ['快看，最后一缕烟画了个月牙！', 'The last wisp drew a crescent moon!'],
    ],
  },
  plum_cushion: {
    morning: [
      ['先坐一会儿，再迎接今天。', 'A moment on the cushion before the day begins.'],
      ['太阳晒过的锦缎，暖到脚尖。', 'Sun-warmed brocade right down to my toes.'],
      ['早起占到了最软的位子！', 'The early riser gets the softest seat!'],
    ],
    afternoon: [
      ['今天可以什么都不想吗？', 'Can I sit here and think of nothing?'],
      ['挪一挪，给你留半朵梅花。', 'Move over. Half a blossom for you.'],
      ['这朵梅花能托住两个人的午觉！', 'A blossom just big enough for two naps!'],
    ],
    evening: [
      ['坐下来，听雨落在檐上吧。', 'Sit and listen to the rain on the eaves.'],
      ['金线缝住了最后一点夕阳。', 'Gold thread caught the last light.'],
      ['阿飘，来当我的小靠枕！', 'Wisp, come be my little pillow!'],
    ],
    late: [
      ['软软的，心事也放下啦。', 'A soft place to lay my worries down.'],
      ['窗边有响声，是夜风在翻书。', 'That sound? The night breeze turning pages.'],
      ['蒲团是船，划到梦里去喽！', 'This cushion is a boat. Off to dreamland!'],
    ],
  },
  ink_stand: {
    morning: [
      ['今天只写一个安字。', 'Just one word this morning. Peace.'],
      ['先润一润笔，再写早安。', 'Wet the brush, then write good morning.'],
      ['开笔大吉！第一横又长又直！', 'Lucky first stroke! Straight as an arrow!'],
    ],
    afternoon: [
      ['砚台借我磨掉一点烦心事。', 'Let me grind my worries into ink.'],
      ['纸上留一行空白，等你来对。', 'One blank line waiting for your verse.'],
      ['墨点变成小蝌蚪，游到纸边啦！', 'An ink tadpole swam to the edge!'],
    ],
    evening: [
      ['有些话，写在背面就好。', 'Some words are best kept on the back.'],
      ['落日斜，笔锋也跟着斜。', 'The sun slants and my brush follows.'],
      ['红印一盖，今天的诗就成啦！', 'A red seal to finish today’s poem!'],
    ],
    late: [
      ['夜已深，收笔吧。', 'It’s late. Time to put the brush away.'],
      ['让月光替这张纸压压角。', 'Moonlight can hold this corner down.'],
      ['趁墨还湿，添两撇小胡子！', 'Quick, two whiskers before the ink dries!'],
    ],
  },
  wind_chime: {
    morning: [
      ['风铃轻一点，我还没睡醒。', 'Gently, bell. I’m still half asleep.'],
      ['晨风替我敲了一声门。', 'The dawn breeze knocked for me.'],
      ['叮！今天的好消息到啦！', 'Ding! Good news just arrived!'],
    ],
    afternoon: [
      ['听完这一声，再慢慢出门。', 'One last note before we head out.'],
      ['午风不急，铃声也慢悠悠。', 'A lazy afternoon breeze and a lazy chime.'],
      ['让风铃给我伴奏，三二一！', 'A duet with the breeze. Three, two, one!'],
    ],
    evening: [
      ['铃声把长长的影子送回家。', 'The chime sends long shadows home.'],
      ['檐下有风，门口就有人等。', 'A breeze at the eaves, someone waiting below.'],
      ['归鸟答了风铃一句，听见没？', 'Hear the bird answer the bell?'],
    ],
    late: [
      ['晚风，轻一些好吗？', 'A little softer, night breeze?'],
      ['铜铃把月光摇碎了。', 'Bronze scatters moonlight into little notes.'],
      ['这声晚安，屋檐下全听到了！', 'Even the rafters heard that goodnight!'],
    ],
  },
  snack_cabinet: {
    morning: [
      ['早餐给我留一角梅花糕吧。', 'Save me a corner of plum cake.'],
      ['第一格放甜的，第二格也放甜的。', 'Sweets in the first drawer. And the second.'],
      ['早起的堂主有糖吃！', 'The early director gets the candy!'],
    ],
    afternoon: [
      ['隔着柜门闻一闻，也挺好。', 'The scent through the doors is enough.'],
      ['糖葫芦亮得能照见我的鼻尖。', 'I can see my nose in that sugar glaze.'],
      ['别数啦，我只是来看看，真的！', 'No need to count. I’m just looking, honest!'],
    ],
    evening: [
      ['今天想吃一点点甜的。', 'A little sweetness would be nice.'],
      ['两块梅花糕，一块给你。', 'Two plum cakes. One for you.'],
      ['阿飘说它替我看着糖葫芦，哼哼。', 'Wisp offered to guard the candy. Suspicious!'],
    ],
    late: [
      ['柜门关好，明早再来。', 'Doors shut. Back tomorrow.'],
      ['肚子小声叫了一下，你没听见吧？', 'That tiny rumble? You didn’t hear it, did you?'],
      ['我跟点心约好，明早不见不散！', 'A breakfast date with the cakes. I’ll be there!'],
    ],
  },
  wooden_table: {
    morning: [
      ['先把纸铺平。别的事，慢慢来。', 'First, smooth out the paper. The rest can wait.'],
      ['第一笔落在晨光里，墨干得真快。', 'The first stroke dries so fast in morning light.'],
      ['今天的头一张拜帖，写给同桌的你！', 'My first invitation today is for my desk mate!'],
    ],
    afternoon: [
      ['胳膊借桌子歇会儿，账本别催呀。', 'Let my elbows rest a bit, dear ledger.'],
      ['茶杯印圆圆的，正好拿来画月亮。', 'This tea ring will make a lovely moon.'],
      ['看，我拿两支笔给筷子放了个假！', 'Two brushes for chopsticks! Mine get the day off.'],
    ],
    evening: [
      ['今天没写完的，明早再接着写吧。', 'The unfinished page can wait for morning.'],
      ['灯影斜过桌角，该换一张纸了。', 'Lamplight across the corner. Time for a fresh page.'],
      ['阿飘替我磨墨，磨出了一桌星星！', 'Wisp ground the ink and splashed stars everywhere!'],
    ],
    late: [
      ['留一角空白，今晚不用想答案。', 'Leave one corner blank. No answers needed tonight.'],
      ['夜里落笔轻些，别吵醒木头。', 'Soft strokes at night. Let the wood sleep.'],
      ['写完这句就收笔。押韵的那句也算！', 'One last line! And its rhyme, of course.'],
    ],
  },
  red_lantern: {
    morning: [
      ['先不收灯，屋里再暖一会儿。', 'Leave the lantern up. A little warmth will help.'],
      ['灯穗晒一晒，昨晚的露水就干了。', 'Sunlight will dry the dew on the tassel.'],
      ['太阳来接班啦，给它让个好位置！', 'The sun is on duty. Give it the best spot!'],
    ],
    afternoon: [
      ['灯下这片阴凉，正好容下两个人。', 'The shade below fits the two of us.'],
      ['白天隔着灯纸看，云都是桃红色。', 'Through lantern paper, even clouds turn pink.'],
      ['风一来，红穗子就给咱们跳舞！', 'Here comes the breeze. Watch the tassel dance!'],
    ],
    evening: [
      ['灯慢慢亮，人也可以慢慢好起来。', 'Light grows slowly. We can take our time too.'],
      ['挑亮些，路过的人看得见门槛。', 'A brighter wick helps visitors see the step.'],
      ['猜猜哪盏先亮，我的灯还是第一颗星？', 'Which lit up first, my lantern or the first star?'],
    ],
    late: [
      ['别怕黑，我留一小豆光。', 'I’ll leave a little bead of light for you.'],
      ['灯芯短了，明晚记得换一根。', 'The wick is short. A new one tomorrow.'],
      ['月亮来借火，我给它添了个红脸蛋。', 'The moon asked for a light. I gave it a blush.'],
    ],
  },
  plum_bonsai: {
    morning: [
      ['花苞还没睡醒，咱们也不用着急。', 'The buds are still asleep. No need to hurry.'],
      ['等露珠滑下来再浇水，刚刚好。', 'I’ll water it when the dew slides off.'],
      ['这朵冲我点头了！快说早安。', 'That bloom just nodded! Say good morning.'],
    ],
    afternoon: [
      ['往阴处挪半寸，花瓣也怕晒。', 'A little more shade. Even petals get hot.'],
      ['小枝歪向窗外，看来它想去散步。', 'A branch leans out. It must want a walk.'],
      ['数到第七朵，多出一只花蝴蝶！', 'Seven flowers and one surprise butterfly!'],
    ],
    evening: [
      ['落下一片没关系，明天还有新芽。', 'One petal fell. A new bud waits for tomorrow.'],
      ['晚风一过，屋里就有了梅香。', 'Evening air carries plum scent indoors.'],
      ['把花影印在墙上，一盆就变两盆！', 'One shadow on the wall makes two plum trees!'],
    ],
    late: [
      ['这一枝还醒着，陪我坐一小会儿。', 'This branch is awake. Sit with me a little.'],
      ['月光一照，粉梅看起来像雪。', 'The pink blooms look like snow in moonlight.'],
      ['嘘，我听见花苞打了个小哈欠。', 'Shh, I heard a tiny yawn inside that bud.'],
    ],
  },
  bookshelf: {
    morning: [
      ['今天挑本薄的，读两行也算。', 'A thin book today. Two lines count too.'],
      ['晨读从折角那一页开始。', 'I’ll start at the folded corner this morning.'],
      ['第一行就有个谜语，谁先猜出来？', 'A riddle on line one! Who can solve it first?'],
    ],
    afternoon: [
      ['这页风景好安静，让我多看一会儿。', 'Such a quiet landscape. I’ll stay on this page.'],
      ['书页暖暖的，有晒过太阳的味道。', 'Warm pages smell like sunshine.'],
      ['书里有人偷吃点心，跟我可没关系！', 'A snack thief in this book! No relation to me!'],
    ],
    evening: [
      ['找一句轻轻的话，夹进今夜。', 'A gentle line to tuck into the evening.'],
      ['天色暗下来，正好翻到点灯那页。', 'Dusk, just as the story lights its lanterns.'],
      ['念到侠客出场，就由你来配剑声！', 'When the hero arrives, you do the sword sounds!'],
    ],
    late: [
      ['看到这儿就好，书签替我们守夜。', 'Enough for tonight. Our bookmark can keep watch.'],
      ['翻慢一点，纸响得比虫鸣还清楚。', 'Slow turns. Paper is louder than the crickets.'],
      ['故事里的鬼睡着了，轮到我吓它！', 'The ghost in the story fell asleep. My turn to haunt it!'],
    ],
  },
  rug: {
    morning: [
      ['脚底先暖起来，今天就算开了个头。', 'Warm toes are a good start to the day.'],
      ['毛毯上这串脚印，是谁比我早起？', 'Footprints on the rug. Who got up before me?'],
      ['早操第一式，踩着花纹跳格子！', 'Morning exercise! Hopscotch on the rug!'],
    ],
    afternoon: [
      ['把肩膀放下来，听听地板的声音。', 'Relax your shoulders and listen to the floorboards.'],
      ['午后的光挪到毯子正中央了。', 'The afternoon sun reached the middle of the rug.'],
      ['这一块归我，那条阳光分给你！', 'This square is mine. You get the stripe of sun!'],
    ],
    evening: [
      ['鞋子放边上，把路上的累也留下吧。', 'Leave your shoes and the long walk at the edge.'],
      ['晚饭前，把毯子的穗儿理整齐。', 'Straighten the fringe before supper.'],
      ['地上多了条金边，是夕阳绣的！', 'A golden border! The sunset embroidered it.'],
    ],
    late: [
      ['踩着软软的毯子，心也软下来。', 'A soft rug makes the night feel gentler.'],
      ['星光照到哪儿，今晚就睡到哪儿。', 'Tonight I’ll sleep wherever the starlight falls.'],
      ['悄悄走到毯子头，谁也没听见！', 'All the way across without a sound!'],
    ],
  },
  bed: {
    morning: [
      ['再缓一会儿，好梦还没走远。', 'Give me a moment. That dream is still close.'],
      ['趁着晨风，把被子翻个面。', 'Let the other side of the quilt catch the breeze.'],
      ['叠好被子，藏在里面的阿飘滚出来啦！', 'I folded the quilt and Wisp rolled out!'],
    ],
    afternoon: [
      ['午睡不用做梦，歇一歇就好。', 'No dreams needed. A short rest is enough.'],
      ['眯一刻钟，记得叫醒我。', 'A quarter-hour nap. Remember to wake me.'],
      ['枕头两面都凉快，今天运气真好！', 'Both sides of the pillow are cool. Lucky me!'],
    ],
    evening: [
      ['先躺下吧，今天已经做得很好了。', 'Rest now. You’ve done plenty today.'],
      ['被角留一条缝，好让晚风进来。', 'A gap in the quilt lets the evening breeze in.'],
      ['床头摆一颗糖，明早醒来就有惊喜。', 'A sweet by the bed for a morning surprise!'],
    ],
    late: [
      ['睡不着也没事，闭上眼睛听我数。', 'Still awake? Close your eyes and listen to me count.'],
      ['把今天翻过去，明早再掀被子。', 'Turn the page on today. Quilt off at sunrise.'],
      ['梦里约好了，今晚去月亮上吃夜宵！', 'Tonight’s dream is booked. Midnight snacks on the moon!'],
    ],
  },
  chair: {
    morning: [
      ['坐稳了再出发，迟一点也行。', 'Sit a moment first. We can leave a little later.'],
      ['椅背晒暖了，坐着刚舒服。', 'The morning sun has warmed the chair back.'],
      ['两只脚荡起来，比钟摆还准！', 'Swinging both feet. Better than a clock!'],
    ],
    afternoon: [
      ['这把椅子托着我，我就歇一歇。', 'This chair can hold me up for a while.'],
      ['挪到窗边，刚好能看见街口。', 'From the window I can see the street corner.'],
      ['坐得高一点，连屋檐上的猫都看见了。', 'Up here I can even see the cat on the roof.'],
    ],
    evening: [
      ['今天不想说话？坐一会儿就好。', 'A quiet evening? We can just sit.'],
      ['我坐这边，给你腾个靠灯的位置。', 'I’ll sit here. You take the spot by the light.'],
      ['晚风吹过来，这椅子也会哼小调！', 'Even this chair hums when the evening breeze comes in!'],
    ],
    late: [
      ['靠稳些，累了就不用再撑着了。', 'Lean back. You can let go of the day now.'],
      ['夜里轻轻起身，别让椅脚吱呀响。', 'Up slowly. No squeaky legs at this hour.'],
      ['椅背挂件披风，明天我就是大侠！', 'A cape on the chair. Tomorrow I’m a hero!'],
    ],
  },
  tea_table: {
    morning: [
      ['早上先喝温水，茶叶晚些再放。', 'Warm water first. Tea leaves can wait.'],
      ['第一杯醒醒神，第二杯慢慢喝。', 'One cup to wake up, another to sip slowly.'],
      ['早茶配新诗，第一句就夸你！', 'Morning tea and a poem. Line one is all about you!'],
    ],
    afternoon: [
      ['先捧着杯子暖手，不急着喝。', 'Warm your hands on the cup. No rush to drink.'],
      ['这壶茶到第二泡才回甘。', 'The second steep has the sweetest finish.'],
      ['茶梗站起来了，今天有好事！', 'A tea stem stood upright. Good luck today!'],
    ],
    evening: [
      ['茶凉了添点热水，别的明天再想。', 'A little hot water. The rest can wait till morning.'],
      ['夕阳落进杯里，茶色深了一点。', 'Sunset deepens the color of the tea.'],
      ['来，碰个杯！今天又见面啦。', 'A toast! We got to see each other again today.'],
    ],
    late: [
      ['今夜不泡浓茶，只陪你坐坐。', 'No strong tea tonight. Just some company.'],
      ['杯底这轮月亮，喝完就去睡。', 'One moon left in my cup, then bed.'],
      ['猜猜壶里是什么？温牛奶，骗过你啦！', 'Guess what’s in the teapot. Warm milk! Fooled you!'],
    ],
  },
}

export function furnitureLine(code: FurnitureCode, period: Atmosphere['period'], mood: number) {
  return lines[code][period][mood < 35 ? 0 : mood > 80 ? 2 : 1]
}
