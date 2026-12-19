import type { Language } from './copy'
import { script, type SideBook, type Trail } from './sideBooks.ts'

export function fireflies(language: Language, { latest, ready }: Trail): SideBook {
  const { t, h, y, n } = script(language)
  const title = t('无妄坡的萤火', 'Fireflies on Wuwang Hill')
  return {
    title,
    teaser: t('有人在山脚挂了一块路牌，箭头却指着来路。今夜，请借给一群萤火虫一点黑。', 'A sign at the foot of the hill points back the way you came. Tonight, a hundred fireflies need to borrow a little darkness.'),
    start: t('循光上山', 'Follow the glow'),
    clue: t('把路指向山下，给第三声留个空当，再借给萤火一盏黑。', 'Point downhill, leave room for the third knock, then lend the fireflies some darkness.'),
    episodes: {
      10: {
        title: t('倒着走的路牌', 'The Sign Facing Home'), place: t('无妄坡 · 松径', 'Pine path'),
        intro: [
          n('黄昏最后一抹红沾在松针上。无妄坡山脚，胡桃正跟一块木牌大眼瞪小眼。', 'The last red of dusk catches on the pine needles. Hu Tao is having a staring contest with a wooden sign.'),
          h('我数了三遍。十七步，上坡。十八步，回到这里。', 'I counted three times. Seventeen steps uphill. Eighteen, and here I am again.'),
          y('你第十八步走了多远？', 'How long was that eighteenth step?'),
          h('嘿，被你发现啦。我是特意回来看它的。你瞧，箭头又转过来了。', 'Caught me! I came back to check on it. Look, the arrow has turned again.'),
          n('牌子用一截旧鞋带拴着，一面刻着桥，一面刻着两只大小不同的碗。', 'An old bootlace holds it up. A bridge is carved on one side, two bowls of different sizes on the other.'),
          h('山下卖米糕的岑婆婆托我找个东西。她说，她把回家的路落在山上了。', 'Granny Cen from the rice cake stall asked me to find something. She says she left her way home up here.'),
          y('她明明每天都能走回家。', 'But she walks home every day.'),
          h('所以我问她，路有多重，拿什么装。她给了我这个。', 'So I asked how heavy a way home was, and what to carry it in. She gave me this.'),
          n('她摊开手。空空的掌心里，落下一颗会呼吸的绿星星。草丛里，更多星星朝桥边挪去。', 'Her palm is empty. A breathing green star lands there. Dozens more drift through the grass toward the bridge.'),
        ],
        note: {
          x: 72, y: 58, name: t('双面路牌', 'The Two-Sided Sign'), keyword: t('双面路牌', 'The Two-Sided Sign'),
          lore: t('两只碗底下有一行被雨泡软的小字。“晚归的人看不见桥，给他指山下的炊烟。”', 'A rain-softened line below the bowls reads, “A late traveler cannot see the bridge. Point to the cooking fires downhill.”'),
        },
        paths: {
          a: {
            label: t('跟上萤火，先去看看桥', 'Follow the fireflies to the bridge'), ending: t('顺着流光', 'Following the Lights'),
            lines: [
              n('一群小灯把你们引过半人高的蕨草，在一块青石前散开。', 'The little lights lead you through waist-high ferns, then scatter above a flat stone.'),
              y('石头上有个圆印，像是常年搁着一只碗。', 'There’s a ring on the stone. Someone used to leave a bowl here.'),
              h('米糕一块，热汤半碗。给收摊晚的人留的吧？', 'One rice cake, half a bowl of hot soup. For someone who worked late?'),
              n('胡桃用手指蘸了点露水，在旁边画了第二个小圈。', 'Hu Tao dips her finger in dew and draws a smaller ring beside it.'),
              h('好啦，等人吃饭，也得给自己盛一碗。', 'There. Even if you’re waiting for someone, you ought to eat too.'),
            ],
          },
          b: {
            label: t('把刻着碗的箭头转向山下', 'Turn the bowls to point downhill'), ending: t('指向山下', 'Pointing Downhill'),
            lines: [
              n('木牌转过半圈，绳结恰好落进一处旧凹痕。', 'The sign swings half a turn. Its knot settles neatly into a worn notch.'),
              h('这边才是它原来的位置。看，连绳子都记得。', 'This is where it belonged. Even the string remembers.'),
              y('有人每晚从桥那边走下来，抬头就能看见它。', 'Someone crossing from the other bank each night could look up and see it.'),
              n('从山下望去，牌子背面只写了个“等”字。', 'From below, all you can see on the back is a single word. Wait.'),
              h('一面给回来的人，一面给出来迎的人。怪不得要刻两只碗。', 'One side for whoever came home, one for whoever came to meet them. No wonder there are two bowls.'),
            ],
          },
        },
      },
      11: {
        title: t('桥洞里的第三声', 'A Third Knock'), place: t('旧石桥 · 听水处', 'The listening arch'),
        intro: [
          n('石桥断了半边。溪水从桥洞里一股一股地涌出来，像有人在水底翻书。', 'Half the stone bridge is gone. Water rustles under the arch like pages turning underwater.'),
          h('嘘。有人敲门。', 'Shh. Someone’s at the door.'),
          y('在这儿？', 'Out here?'),
          n('笃、笃。桥栏下挂着一枚没有舌头的铜铃。', 'Knock, knock. A bell with no clapper hangs from the rail.'),
          h('小时候我在这儿躲过雨。岑婆婆撑着一把破伞，光顾着听水，伞都拿反了。', 'I once sheltered here in a storm. Granny Cen was listening so hard she held her broken umbrella upside down.'),
          n('胡桃用指节敲了两下石栏。对岸草丛里的萤火忽地一暗。', 'Hu Tao raps twice on the rail. The lights in the grass across the stream go dark.'),
          h('她还说，要是哪天桥修好了，就没人记得敲门的规矩了。', 'She said that once the bridge was mended, everyone would forget how to knock.'),
          y('两声过后呢？', 'What comes after two knocks?'),
        ],
        note: {
          x: 62, y: 51, name: t('缺口铜铃', 'The Chipped Bell'), keyword: t('缺口铜铃', 'The Chipped Bell'),
          lore: t('铜铃边沿有两个紧挨的指痕。离得很远的地方，才是第三个。“喊过两回，得留工夫给对岸穿鞋。”', 'Two fingerprints sit together on the rim. A third is far away. “After two calls, let the other bank get its shoes on.”'),
        },
        paths: {
          a: {
            label: t('留出空白，等对岸回答', 'Leave a beat for the other bank'), ending: t('留一拍空白', 'A Beat of Silence'),
            lines: [
              n('你们安静下来。一滴水沿着苔藓爬到桥缝，落进溪里。', 'You both go still. A drop creeps along the moss to a crack and falls into the stream.'),
              n('笃。对岸的竹筒盛满了水，轻轻磕在石头上。', 'Knock. A bamboo tube across the water fills, tips, and taps the rock.'),
              y('水多的时候回得快，水少就慢一点。', 'A quick reply in the rainy season, a slower one in the dry.'),
              h('嗯。答得慢，可不等于没人答。', 'Mm. A slow answer is still an answer.'),
              n('她把敲栏杆的手放到膝上，等竹筒又响了一回。', 'She folds her hands in her lap and waits for the bamboo to knock once more.'),
            ],
          },
          b: {
            label: t('替对岸敲出第三声', 'Knock a third time for them'), ending: t('桥的回声', 'Under the Arch'),
            lines: [
              n('第三下落在铃沿。清脆的回声沿桥洞滚了好远，惊起两只白鹭。', 'Your knuckle rings on the rim. A clear echo rolls down the arch, startling two egrets into flight.'),
              h('两位慢走！要是碰见卖米糕的婆婆，帮我捎个口信！', 'Safe travels, you two! Give the rice cake lady a message for me!'),
              y('说什么？', 'What message?'),
              h('说今晚桥上有人。她可以放心早点收摊。', 'Tell her we’ve got the bridge tonight. She can close up early.'),
              n('回声把最后一个字轻轻送了回来。', 'The arch returns the last syllable, very softly.'),
            ],
          },
        },
      },
      12: {
        title: t('借走一盏黑', 'Borrowing the Dark'), place: t('芦苇渡口', 'The reed landing'),
        intro: [
          n('桥那头的渡口早没了船。青石墩上只留下一盏罩着蓝布的油灯。', 'No boats have called at the landing in years. A lamp under a blue cloth stands on the mooring stone.'),
          h('灯底下压着一张旧账单。米糕两块，灯油半壶，修鞋带一根……', 'There’s an old bill under it. Two rice cakes, half a flask of lamp oil, one bootlace mended…'),
          y('最末这一笔怎么没有价钱？', 'Why is there no price on the last line?'),
          n('借黑一盏。借者，岑小满。归期，等爹爹过桥。', 'Borrowed, one lampful of darkness. Signed, Little Cen. Due back when Father crosses the bridge.'),
          h('小满是岑婆婆的小名。她爹以前就是这里的摆渡人。', 'That was Granny Cen’s name when she was little. Her father ran this ferry.'),
          y('灯够亮了。可那些萤火虫都躲到哪儿去了？', 'The lamp is bright enough. Where did all the fireflies go?'),
          n('灯芯噼啪一响。胡桃把账单翻过来，背后是一整条用针尖扎出来的小路。', 'The wick spits. On the back of the bill a path has been pricked out with a needle.'),
          h('这下麻烦了。她要找的路，怕是得天黑了才看得见。', 'There’s the rub. I think we can only see the way she lost after dark.'),
        ],
        note: {
          x: 30, y: 61, name: t('蓝布灯罩', 'The Blue Lampshade'), keyword: t('蓝布灯罩', 'The Blue Lampshade'),
          lore: t('灯罩内侧缝着一排小孔。罩下灯光，孔里漏出的细光刚好照亮脚下一级石阶。再远的路，交给萤火。', 'A row of pinholes along the hem lets just enough light through to show one step. Lower the shade and leave the rest to the fireflies.'),
        },
        paths: {
          a: {
            label: t('折张纸船，沿水路试试', 'Try the waterway with a paper boat'), ending: t('折一只渡船', 'A Folded Ferry'),
            lines: [
              y('借你的包糕纸一用。', 'May I borrow your cake wrapper?'),
              h('等等，还有一粒芝麻。好，船长上船！', 'Wait, there’s a sesame seed left. All right, Captain, aboard you go!'),
              n('纸船在芦苇间打了个转，船头朝着山下的第一户人家。', 'The boat turns once in the reeds, pointing toward the first house below.'),
              h('以前这里的船，最后一趟总留给摆渡人自己。', 'The ferryman always kept the last crossing for himself.'),
              n('她伸手捞回纸船，仔细抹平折痕，装进口袋。', 'She fishes the boat out, smooths the folds and slips it into her pocket.'),
            ],
          },
          b: {
            label: t('放下蓝布罩，把黑借给萤火', 'Lower the shade and lend them the dark'), ending: t('一盏黑', 'A Little Darkness'),
            lines: [
              n('灯光缩成一排小点。你的眼睛慢慢认出草叶、露珠，还有两双沾了泥的鞋。', 'The glare shrinks to a row of dots. Your eyes make out blades of grass, beads of dew and two pairs of muddy shoes.'),
              h('你看。', 'Look.'),
              n('一只萤火虫落在账单的针孔上。接着是第二只，第三只。', 'A firefly alights on a pinhole in the bill. A second follows. Then a third.'),
              y('小满扎的那些洞，和它们亮起来的地方一样。', 'Little Cen put each hole exactly where the lights come on.'),
              h('她给爹爹画过一张夜里才能读的地图。', 'She drew her father a map he could only read at night.'),
            ],
          },
        },
      },
    },
    finale: {
      title: ready ? t('一条路，两头家', 'Home at Both Ends') : t('把路带回去', 'Carrying the Path Home'),
      place: t('山腰 · 归途', 'The homeward slope'),
      intro: [
        n('夜深了。山下最后一扇亮着的窗里，有人抬起笼屉，白汽涌了出来。', 'It is late. In the last lit window below, someone lifts a steamer lid and a white cloud billows out.'),
        latest[10] === 'b'
          ? y('路牌上两只碗，正朝着那扇窗。', 'The two bowls on the sign point straight at that window.')
          : y('石头上的两个圈，被露水填满了。', 'The two rings on the stone have filled with dew.'),
        latest[11] === 'a'
          ? n('桥上传来迟了一拍的回答。', 'The bridge sends back its answer, one beat late.')
          : n('白鹭歇在桥头，脑袋藏进翅膀。', 'The egrets settle by the bridge with their heads tucked under their wings.'),
        latest[12] === 'b'
          ? h('小满借的这盏黑，我总算知道该怎么还啦。', 'I think I know how to pay back that lampful of darkness.')
          : h('芝麻船长，劳驾记好今晚的航线。', 'Captain Sesame, be sure to mark tonight’s course.'),
        ...(ready ? [
          n('山下笃、笃两声，隔了一会儿，山上笃地一声。路牌轻轻一转，松林间亮起两行萤火。', 'Two knocks below. A pause, then one above. The sign pivots. Two lines of fireflies kindle between the pines.'),
          y('一行上山，一行下山。', 'One going up, one coming down.'),
          h('小时候我问过摆渡人，每天最后一趟船，谁来接你呀？', 'When I was small I asked the ferryman who met him after his last crossing.'),
          n('胡桃学着老人家的口气，慢吞吞地说。', 'Hu Tao borrows an old man’s unhurried voice.'),
          h('“我家小满送我到桥头。我怕她一个人下去黑，就再送她一段。”', '“My little girl walks me to the bridge. Then I see her partway back. It’s dark down there.”'),
          y('难怪回家的路走了这么久。', 'So that’s why it took all night.'),
          n('两行萤火在桥头碰了碰，又一同往下飞。你们在账单背面添了最后一笔。', 'The two lines meet at the bridge and drift downhill together. You add one last entry to the bill.'),
          y('已还。收讫人，两头等着彼此的人。', 'Paid in full. Received by the people waiting at both ends.'),
          n('山下，岑婆婆看了很久。她取出两只碗，给你们一人舀了一勺滚烫的甜汤。', 'Granny Cen looks at the bill for a long time. Then she sets out two bowls and ladles hot sweet soup into each.'),
          h('这回换我们送你回家吧。就一段。', 'Our turn to walk you home. Just partway.'),
          n('三个人在巷子口站了半天，谁也没肯先走。', 'The three of you stand at the end of the lane for ages. Nobody quite wants to go first.'),
        ] : [
          n('胡桃把账单举到窗前。针孔透出一星一点的光。', 'Hu Tao holds the bill up to the window. Points of light prick through.'),
          h('借条还在，路也在。咱们先把这张地图带回去。', 'We have the receipt and the path. Let’s take the map back to her.'),
          n('岑婆婆用指尖从坡顶慢慢描到山脚，又从山脚描回去。', 'Granny Cen traces the path from the hilltop to the foot, then back up again.'),
          y('还有一条回去的路？', 'Is there another way back?'),
          h('她笑了。瞧，给我们留了半道谜。', 'She’s smiling. Look, she’s left us half a riddle.'),
          n('她往你们手里各塞了一块热米糕。糕纸上画着路牌、铜铃和一盏罩着布的灯。', 'She presses a hot rice cake into each of your hands. The wrappers show a sign, a bell and a shaded lamp.'),
          h('明晚还来吗？这回，我想听完桥的那句话。', 'Same time tomorrow? I’d like to hear the end of what the bridge was saying.'),
        ]),
      ],
    },
  }
}
