import type { Language } from './copy'
import { script, type SideBook, type Trail } from './sideBooks.ts'

export function lanterns(language: Language, { latest, ready }: Trail): SideBook {
  const { t, h, y, n } = script(language)
  return {
    title: t('海灯节的约定', 'A Lantern Rite Promise'),
    teaser: t('一百盏灯，一百个名字。等最后一班船靠岸，谁来陪点灯的人过节？', 'A hundred lanterns and a hundred names. When the last ferry docks, who will keep the lamplighters company?'),
    start: t('去渡口赴约', 'Meet at the quay'),
    clue: t('灯签留一格，鼓歇后听一桨，把灯放低给水里的星星看。', 'Leave a name blank, listen for an oar after the drums, then lower the light to the water.'),
    episodes: {
      14: {
        title: t('空着的那一格', 'The Empty Square'), place: t('璃月港 · 糊灯铺', 'The lantern stall'),
        intro: [
          n('今年的第一张海灯节请帖是从门缝底下挤进来的。随信附赠一截红绳，和门外一声没忍住的笑。', 'This year’s first Lantern Rite invitation slides under your door. A red cord follows it, then a badly stifled laugh.'),
          y('“头一盏灯升起前，来老渡口。把你的名字借我一晚。”落款呢？', '“Meet me at the old quay before the first light rises. Lend me your name for one night.” No signature?'),
          h('还用落款？全璃月有几个人能把请帖折成一条活蹦乱跳的鱼？', 'Who else in Liyue could fold an invitation into a live, wriggling fish?'),
          n('纸鱼又蹦了一下。阿飘从鱼尾巴里钻出来，顶着一帽子碎金箔。', 'The paper fish gives another leap. Wisp pops out of its tail wearing a cap of gold leaf.'),
          n('渡口支起一百盏霄灯。每盏底下垂着一枚木签，方格里写着一个名字。', 'A hundred Xiao Lanterns line the quay. A wooden tag hangs beneath each one, a name penned inside a square.'),
          h('写上名字，就有人来替你守一刻钟的摊。卖汤圆的能去看戏，唱戏的能下来吃碗汤圆。', 'Put down your name and someone covers your post for a quarter of an hour. The cook gets to see the opera. The singer gets a bowl of dumplings.'),
          y('这么说，今晚你也能歇一会儿了？', 'So you get a little time off tonight too?'),
          n('胡桃翻了一遍又一遍。名单里没有她。桌角却多出一块木签，沾着半枚没盖全的红印。', 'Hu Tao checks the list twice. Her name is missing. At the corner of the table lies a spare tag with half a red seal.'),
          h('我负责替大家找人顶班。照规矩，得有人接我的班，我才能跟你去看灯。', 'My post is finding substitutes. By the rules, someone needs to take my place before I can go see the lanterns with you.'),
          y('难怪你要借我的名字。咱们就用这块签？', 'So that’s why you wanted my name. Shall we use this tag?'),
        ],
        note: {
          x: 69, y: 66, name: t('半枚潮汐印', 'Half a Tide Seal'), keyword: t('半枚潮汐印', 'Half a Tide Seal'),
          lore: t('红印背后，摸得到半朵凸起的梅花。边上刻着小字。“此格留白，待换班人亲笔。”', 'Half a plum flower stands in relief behind the red seal. The edge reads, “Leave this square blank for the relief worker to sign.”'),
        },
        paths: {
          a: {
            label: t('先把方格留给来接班的人', 'Leave the square for the relief worker'), ending: t('留白的灯签', 'A Blank Tag'),
            lines: [
              y('我一签字，今晚就得替你满街跑。到头来，咱们还是没法一起看灯。', 'If I sign, I’ll have to run all over town in your place. We still won’t see the lanterns together.'),
              h('哎呀，差一点儿把我的客人写成伙计了。', 'Oh dear. I nearly turned my guest into an employee.'),
              n('她把笔尖那一滴墨点在自己手背上，画成一只抱着肚子笑的小鱼。', 'She dabs the ink on the back of her hand and draws a fish holding its sides with laughter.'),
              h('空着也好。多出来的这一格，说不定是给我们俩留的。', 'Blank it is. Perhaps that extra space was left for both of us.'),
              n('红绳穿过木签，绳尾刚好够你们一人牵住一头。', 'She threads the tag on the cord. There’s just enough left for each of you to hold an end.'),
            ],
          },
          b: {
            label: t('把新摊位编成一百零一号', 'Give the new post number 101'), ending: t('一百零一号', 'Number 101'),
            lines: [
              y('再添一个摊。专卖一刻钟的空闲，收一声谢谢就成。', 'Let’s open a stall selling fifteen minutes of leisure. A simple thank-you will do for payment.'),
              h('那咱们可得先做一块大招牌。第一笔生意我自己来！', 'Then we’ll need a magnificent sign. I’ll be our first customer!'),
              n('她端端正正写下一百零一，回头就被三个等着换班的人围住。', 'She writes 101 in her neatest hand. Three people waiting for relief immediately form a queue.'),
              h('小店刚开张，伙计还在路上。各位稍等，先一人分颗糖。', 'Grand opening! Our staff are on their way. Have a sweet while you wait.'),
              n('她把剩下的最后一颗塞进你手心。糖纸上也有半枚红印。', 'She slips the last sweet into your palm. There’s half a red seal on its wrapper too.'),
            ],
          },
        },
      },
      15: {
        title: t('末班船的反拍', 'The Last Ferry’s Offbeat'), place: t('浮桥 · 候船处', 'The floating pier'),
        intro: [
          n('夜色从海上涌来，浮桥跟着呼吸。岸边的鼓手们在试最后一遍迎灯鼓。', 'Night rolls in off the sea. The floating pier breathes with it. On shore, the drummers rehearse their welcome one last time.'),
          h('少了一块印，就得找掌印的人。老渡口用这种浪花印的，只有末班船。', 'A broken seal calls for its keeper. Only the last ferry uses that little wave here.'),
          y('渡船也参加换班吗？', 'Do the ferry crews join the rota?'),
          h('当然。船工，鼓手，守桥的，连收灯架的叔叔都在名单上。', 'Of course. Boatmen, drummers, bridge keepers, even the man who packs up the frames.'),
          n('鼓点一起，第一排霄灯摇摇晃晃地升空。胡桃的手停在了半空。', 'At the first roll of the drums, a row of lanterns wobbles into the sky. Hu Tao’s hand stops halfway up.'),
          y('请帖上说，要赶在第一盏灯之前。', 'The invitation said before the first light.'),
          h('嗯。去年也是差这么一点。你还记得吗？你在桥上等我，等到卖糖人的收了摊。', 'Mm. We missed it by a whisker last year too. Remember? You waited on the bridge until the sugar sculptor packed up.'),
          y('我记得他临走送了我两只糖蝴蝶。咱俩一人一只。', 'I remember the two sugar butterflies he gave me on his way home. One for each of us.'),
          n('她想说什么，鼓声又响起来。浮桥底下，一柄缠着白布的船桨轻轻碰了碰你们的鞋尖。', 'She opens her mouth. The drums roll again. An oar wrapped in white cloth taps your shoes through a gap in the pier.'),
        ],
        note: {
          x: 33, y: 66, name: t('逆潮船桨', 'The Countercurrent Oar'), keyword: t('逆潮船桨', 'The Countercurrent Oar'),
          lore: t('白布下的绳结，两短一长。最后一结离得特别远。老船工的记号是鼓歇后单独响起的一桨。', 'Beneath the cloth, two short knots and a long one. Then a gap. The old boatman’s signal is a single stroke after the drums fall silent.'),
        },
        paths: {
          a: {
            label: t('跟着迎灯鼓打拍子', 'Join in with the welcome drums'), ending: t('满港齐鼓', 'Drums on the Quay'),
            lines: [
              n('你们拿鞋跟敲木板。隔着水，另外一条船也敲起了拍子。', 'Your heels drum on the boards. Across the water a second boat joins in.'),
              h('哎，这位船家抢拍了！等等，抢拍的是我？', 'That boat is rushing the beat! Hold on. Am I the one rushing?'),
              y('管它呢，大家都跟你走了。', 'Too late. They’re all following you now.'),
              n('满港的木板响成一片。一张纸条乘着水花飞上来，画着一道圆拱。', 'The whole wharf rattles. A note rides up on the spray, bearing a drawing of an arch.'),
              h('这场演出的报酬，看来要去桥上领。', 'Looks like we collect our performance fee at the bridge.'),
            ],
          },
          b: {
            label: t('等鼓声歇下，回一记桨声', 'Answer the oar when the drums stop'), ending: t('多出的一拍', 'One Extra Beat'),
            lines: [
              n('鼓声一收，海面上传来一声清脆的嗒。你用木签在桥板上轻轻回了一声。', 'The drums stop. A single sharp tap skips across the water. You answer it with the wooden tag.'),
              n('船篷里伸出一只晒得黝黑的手。掌心躺着另一半潮汐印。', 'A sun-browned hand reaches out from the cabin, the other half of the tide seal in its palm.'),
              h('老师傅，您也来换班？', 'Here for your break too, skipper?'),
              n('老人笑着摇摇头，朝石桥下面努了努嘴。船篷底下，十几只碗套在一起，轻轻碰响。', 'The old man grins, shakes his head and nods towards the arch. A dozen bowls clink softly under the canopy.'),
              y('这么多碗。今晚还有一桌客人？', 'All those bowls. Are we expecting more guests?'),
            ],
          },
        },
      },
      16: {
        title: t('桥下的星座', 'Stars Under the Bridge'), place: t('老石桥 · 灯影里', 'The old stone arch'),
        intro: [
          n('桥上挤满了仰头看灯的人。桥下倒很宽敞，一整片水面，藏着另一座璃月港。', 'Up on the bridge, everyone cranes their neck to see the lanterns. Below, a whole second harbor fits comfortably into a sheet of water.'),
          y('水里那盏灯，怎么一动不动？', 'Why is that one light in the water standing still?'),
          h('往上看。有人把一盏霄灯倒着挂在桥洞里了。', 'Look up. Someone hung a Xiao Lantern upside down inside the arch.'),
          n('桥脚下有张空长凳，摆着两副碗筷。红绳从凳脚绕上去，系在灯底的竹篾上。', 'Two bowls and two pairs of chopsticks wait on an empty bench. A red cord runs from its leg to a rib of the lantern.'),
          h('去年咱们吃糖蝴蝶的时候，就坐在这儿。', 'We sat right here to eat our sugar butterflies last year.'),
          y('你一边吃，一边瞧着天。等我抬头，最后一盏灯已经小得看不清了。', 'You kept looking up while you ate. By the time I looked, the last light was too small to see.'),
          h('我在想，下回一定让你赶上。结果今年又把你拉来陪我跑腿。', 'I was thinking I’d get you here on time next year. And here I’ve dragged you along on my rounds again.'),
          y('可请帖是你写的。我要赴的约，明明已经赴上了。', 'You wrote the invitation. The person I came to see is right here.'),
          n('她把红绳绕在指尖，低头打了个小小的活结。绳子松了半尺，灯也跟着晃了一晃。', 'She winds the red cord round her finger and ties a tiny slipknot. A little slack appears. The light sways.'),
        ],
        note: {
          x: 72, y: 55, name: t('倒悬霄灯', 'The Inverted Lantern'), keyword: t('倒悬霄灯', 'The Inverted Lantern'),
          lore: t('竹篾上刻了个反字。只有把灯放低，让水面照见它的底，倒影里才读得出一个“歇”字。', 'A word is carved backwards on the bamboo. Lower the lantern until the water can see its base and the reflection reads “Rest.”'),
        },
        paths: {
          a: {
            label: t('把灯放低，让水面照见灯底', 'Lower the lantern close to the water'), ending: t('水底的天', 'A Sky in the Water'),
            lines: [
              n('你们一寸一寸地松开红绳。灯影渐渐铺平，接住一船碎金。', 'Inch by inch you let the cord out. The reflection opens wide enough to catch a boatload of gold.'),
              h('快看，水底下有人给星星排了队。', 'Look! Someone’s lined up the stars underwater.'),
              n('沿着石阶，一排浅浅的白瓷碟浮出暗处。每只碟底都映着一盏灯。', 'A row of shallow white saucers emerges from the dark along the steps, a lantern mirrored in each one.'),
              y('一，二，三……这里还有一只，连号码都没写。', 'One, two, three… Here’s one without a number.'),
              h('藏得好深。你说，谁知道咱们会来这里？', 'Well hidden. Who knew we’d come down here?'),
            ],
          },
          b: {
            label: t('把灯高高举到桥头', 'Hoist the light above the bridge'), ending: t('桥头的星', 'A Star on the Bridge'),
            lines: [
              n('一颗橙红的星星跳上栏杆。几个小孩踮起脚，争着往灯纸上印指头。', 'An orange star bobs over the railing. Children rise on tiptoe, eager to leave a fingerprint on its paper.'),
              y('他们印了一圈小花瓣。', 'They’ve made a ring of little petals.'),
              h('还缺个花心。劳驾，借你的拇指一用。', 'Still needs a centre. Lend me your thumb?'),
              n('你按下最后一个圆点。人群里传来清亮的一声口哨，卖糖人的老人推着车从桥边经过。', 'You press the last dot into place. A clear whistle rises from the crowd. The sugar sculptor is wheeling his cart past the bridge.'),
              h('嘿，老朋友。今天咱们赶上收摊前的最后一单啦！', 'An old friend! Just in time for his last order of the night!'),
            ],
          },
        },
      },
    },
    finale: {
      title: ready ? t('第零盏灯', 'Lantern Zero') : t('两只糖蝴蝶', 'Two Sugar Butterflies'),
      place: t('老渡口 · 夜阑', 'The quay after hours'),
      intro: [
        n('最后一班船把缆绳抛上岸。桥上的人渐渐散去，胡桃把木签轻轻搁在长凳中间。', 'A rope sails ashore from the last ferry. The bridge empties. Hu Tao sets the wooden tag in the middle of the bench.'),
        latest[14] === 'a'
          ? h('这格还是空的。还好，没急着填上你的名字。', 'Still a blank square. I’m glad we didn’t put your name in it.')
          : h('一百零一号摊位，今晚头一回迎来两位不着急的客人。', 'Stall 101 has its first two customers who are in no hurry tonight.'),
        latest[15] === 'b'
          ? n('船上的碗一只只传上来。每一只都带着一圈滚烫的白雾。', 'The bowls come ashore one by one, each wreathed in steam.')
          : n('鼓手们走过来，手里拿着鼓槌，脚步还踏着胡桃刚才抢的那一拍。', 'The drummers wander over, sticks in hand, their feet still keeping Hu Tao’s hasty beat.'),
        latest[16] === 'a'
          ? y('最靠近水面的那颗星，落到咱们脚边了。', 'The star nearest the water has landed at our feet.')
          : y('灯纸上那朵小花，跟你帽子上的一模一样。', 'That little flower on the lantern looks just like the one on your hat.'),
        ...(ready ? [
          n('半枚红印贴上另一半。木签背后，一朵完整的梅花正好嵌进那只没有号码的瓷碟。', 'The two halves of the red seal meet. A whole plum flower fits snugly into the unnumbered saucer.'),
          n('老师傅放下笔。卖汤圆的、唱戏的、守桥的，每人捏着一张细窄的纸条。', 'The boatman sets down a brush. The cook, the singer, the bridge keeper, each has a narrow slip of paper.'),
          y('“替胡堂主看一眼名单。” “替胡堂主收两根绳。” “替胡堂主跑一小段路。”', '“Check the director’s list.” “Coil two ropes for the director.” “Run a short errand for the director.”'),
          h('原来接我班的人有这么多。可这格子哪儿写得下啊？', 'All these people are covering for me? How will their names fit in that little square?'),
          n('老人把笔交给她。在众人的催促声里，她终于在空格中写下自己的名字。', 'The boatman hands her the brush. With a little coaxing from the crowd, she finally writes her own name in the square.'),
          y('你的班，大家分着接。你的这一刻钟，终于轮到你自己过了。', 'They’ve shared out your work. These fifteen minutes are yours.'),
          n('倒悬的霄灯翻过身来。灯底画着一个极圆的零。', 'The inverted lantern turns upright. On its base is a perfectly round zero.'),
          h('第零盏……原来咱们说好的第一盏，还没升起来呀。', 'Number zero… So the first light we promised to see together is still here.'),
          n('没有鼓声。大家往长凳上挤了挤，给跑完最后一趟的船工腾出地方。', 'No drum sounds. Everyone shuffles along the bench to make room for the last boatman.'),
          y('明年换我写请帖。你想写几点？', 'I’ll write the invitation next year. What time shall I put?'),
          h('就写，等你忙完。还有，别忘了给写请帖的人也留个位子。', 'Write “When you’re done.” And remember to save a seat for the one writing the invitation.'),
          n('胡桃把一碗小圆子塞进你手里，提起红绳。第一盏灯，从所有人坐着的地方慢慢升起。', 'She presses a bowl of rice dumplings into your hands and raises the cord. From the middle of the crowded bench the first lantern lifts, very slowly.'),
        ] : [
          n('卖糖人的老人走来，照例递给你们两只糖蝴蝶。这回蝴蝶翅膀上，各压了一小片金箔。', 'As always, the sugar sculptor brings two butterflies. This time a flake of gold rests on each wing.'),
          y('今年有进步。去年的糖都化在纸里了。', 'We’re doing better this year. Last time the sugar melted into the paper.'),
          h('嗯。这回我还赶得及，给你的蝴蝶添两根触须。', 'Mm. This time I can still give yours a pair of feelers.'),
          n('她把糖丝拉成两条细线。两只蝴蝶的影子在长凳上碰了一下。', 'She draws the sugar out in two fine threads. The shadows of the butterflies touch on the bench.'),
          h('明年，我想把约定改一改。你忙完就来，我忙完就来。先到的人替另一个留一只蝴蝶。', 'Let’s change our promise next year. We each come when we’re done. Whoever gets here first saves a butterfly for the other.'),
          y('那就一言为定。', 'It’s a promise.'),
          n('长凳底下，红绳还在轻轻晃。纸鱼吐出三个小小的图案，半枚印、一柄桨、一盏倒着的灯。', 'Under the bench the cord still swings. The paper fish spits out three pictures. Half a seal. An oar. A lantern upside down.'),
          h('这条鱼好像知道，怎样让今晚再长一刻钟。', 'I think this fish knows how to give us another quarter of an hour.'),
        ]),
      ],
    },
  }
}
