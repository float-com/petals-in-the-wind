import type { Language } from './copy'

export type Choice = 'a' | 'b'
export interface LetterState {
  unlocked: number[]
  choices: Record<number, Choice[]>
  latest: Partial<Record<number, Choice>>
  secrets: number[]
  finished: boolean
}
export interface Line { speaker: 'hutao' | 'you' | 'scene'; text: string }
export interface Path { label: string; lines: Line[]; ending?: string }
export interface Note { x: number; y: number; name: string; lore: string; keyword: string }
export type Paths = Record<Choice, Path>
interface Episode { title: string; intro: Line[]; paths: Paths; note: Note }

export const roomLetter = {
  zh: { line: '嘘，大咪替我收了封信……', link: '去总务司取信' },
  en: { line: 'Psst! Whiskers has a letter for me…', link: 'Go pick up her letter' },
}

export function letterBook(language: Language, latest: LetterState['latest'], allNotes: boolean) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const h = (zh: string, en: string): Line => ({ speaker: 'hutao', text: t(zh, en) })
  const y = (zh: string, en: string): Line => ({ speaker: 'you', text: t(zh, en) })
  const n = (zh: string, en: string): Line => ({ speaker: 'scene', text: t(zh, en) })
  const title = t('第七十七封信', 'The 77th Letter')
  const episodes: Record<number, Episode> = {
    6: {
      title: t('不肯眨眼的猫', 'The Cats Who Never Blink'),
      intro: [
        n('总务司门前。银杏叶落了一地，有人正拿着鸡毛掸子，认真地给石狮子挠痒。', 'Ginkgo leaves carpet the steps of the Ministry of Civil Affairs. Someone is tickling a stone lion with a feather duster.'),
        h('大咪，左耳！唉，几年不见，怎么还是这边最痒？', 'Left ear, Whiskers! All these years and that’s still your ticklish spot?'),
        y('它刚才是不是动了一下？', 'Did it just move?'),
        h('嘘，二咪在跟它比谁先眨眼。我押了两块梅花糕，已经等了七年。', 'Shh! It’s a staring contest with Mittens. I’ve had two plum cakes riding on it for seven years.'),
        n('石爪底下露出一角信封。一只三花猫也看见了，爪子悄悄伸得比你还快。', 'An envelope peeks out from under a stone paw. A calico reaches for it a whisker before you do.'),
        h('「往生堂第七十七代堂主亲启」……哎哟，谁知道我小时候的藏信洞？', '“For the eyes of Wangsheng’s 77th Director.” Hang on. Who else knows my old hiding place?'),
        y('收件人到了。哪位肯签个字，证明信交到了她手上？', 'The director’s here. Who’s signing for the delivery?'),
      ],
      paths: {
        a: {
          label: t('请大咪盖个爪印', 'Take a print of the stone paw'),
          ending: t('石头的签名', 'Signed in Stone'),
          lines: [
            n('你把薄纸铺在石爪上。胡桃用半截炭笔轻轻扫过，一枚圆乎乎的爪印浮了出来。', 'You lay thin paper over the stone. Hu Tao brushes it with the side of a charcoal stub. A round paw print emerges.'),
            h('这位客官，你怎么把我的手指头也拓进去了？', 'Dear customer, how did my little finger get in there too?'),
            y('一位见证人，一位收信人。正好。', 'One witness, one recipient. Just right.'),
            h('那你也按一个。以后谁想赖掉今天这趟差事，证据可就在我手上啦！', 'Your thumb goes here, then. Now I’ve got proof you came along, in case you ever try to deny it!'),
            h('咦，封口还有一行小字。「戴好帽子再拆。」走，回堂里取针线去。', 'Oh, tiny writing across the seal. “Put your hat on properly before opening.” Come on, we’ll need my sewing kit.'),
          ],
        },
        b: {
          label: t('请三花当送信使', 'Hire the calico as courier'),
          ending: t('猫差的工钱', 'A Courier’s Fee'),
          lines: [
            n('三花把信推下台阶，踩着你的鞋，端端正正地坐好。', 'The calico nudges the letter down a step and sits very neatly on your shoe.'),
            h('只送了一尺远也要收跑腿费？你这小家伙，往生堂缺个管账的，来不来？', 'A delivery fee for six inches? You clever thing. We could use a bookkeeper at the parlor.'),
            y('它已经领走你半条鱼干了。', 'It’s already taken half your dried fish.'),
            n('猫跳下去时，信封的火漆上粘了一根弯弯的白毛。胡桃小心地把它夹进信里。', 'A single white hair curls on the wax seal. Hu Tao carefully tucks it into the envelope.'),
            h('瞧，猫差还捎了口信。「戴好帽子再拆。」唔，那得先回去缝一针。', 'A message from our courier! “Put your hat on properly before opening.” Hm. That’ll take a stitch or two back home.'),
          ],
        },
      },
      note: {
        x: 24, y: 76, name: t('两只石头猫', 'Two Stone Cats'), keyword: t('大咪二咪', 'Whiskers and Mittens'),
        lore: t('胡桃把总务司门口的一对石狮子起名叫「大咪」和「二咪」。小时候她常来摸它们、给它们洗澡。后来忙起来，路过时也会打声招呼。',
          'Hu Tao named the two stone lions at the Ministry of Civil Affairs Whiskers and Mittens. As a child she petted and washed them. Even when work got busy, she still said hello on her way past.'),
      },
    },
    7: {
      title: t('帽檐里的一针', 'A Stitch in the Brim'),
      intro: [
        latest[6] === 'a'
          ? n('灯下，三枚印子挤成一团。胡桃把拓纸压在针线盒底下，露出你那枚歪歪的指印。', 'Three prints jostle for space in the lamplight. Hu Tao slips the rubbing under her sewing box, leaving your crooked thumbprint in view.')
          : n('胡桃冲着那根猫毛吹了口气。它兜了个圈，稳稳落在她鼻尖上。', 'Hu Tao blows on the cat hair. It loops gracefully through the air and lands on the tip of her nose.'),
        h('帽檐又松了一点。以前这顶帽子往我脑袋上一扣，整个璃月港就天黑啦。', 'The brim’s loose again. When I first tried this hat on, all of Liyue Harbor went dark.'),
        y('大得能遮住天？', 'Big enough to blot out the sky?'),
        h('嗯。爷爷戴得正好。轮到我，拆了缝，缝了拆，倒把针脚练得挺漂亮。', 'Mm-hm. It fit Grandpa perfectly. I unpicked it and stitched it so many times I got rather good at sewing.'),
        n('最后一针收紧。她端端正正戴上帽子，拆开了信。信纸上有一朵画成六瓣的梅花。', 'She pulls the last stitch tight, sets the hat straight and breaks the seal. A child has drawn a plum blossom with six petals.'),
        h('原来是我寄的。认得这朵花。小时候总觉得五瓣不够，再添一瓣，才有地方写名字。', 'Oh. I sent it. I know that flower. Five petals never seemed enough. I needed one more to write my name on.'),
        h('「等我当了很厉害的堂主，送走那么多人……回来的路上，还有人跟我说话吗？」', '“When I’m a great director and I’ve seen so many people off… will there be anyone to talk to on the walk home?”'),
        n('她低下头去，捻着一小截金线。你把帽子接了过来。', 'She looks down, turning a length of gold thread between her fingers. You take the hat.'),
      ],
      paths: {
        a: {
          label: t('在帽檐里缝一颗星', 'Sew a star inside the brim'),
          ending: t('歪星照路', 'A Crooked Star'),
          lines: [
            y('万一下次回来得晚，就让这颗星替我照一会儿路。', 'If you’re late coming back, this star can light the road till I get there.'),
            h('一、二、三……你这颗星怎么也有六个角？', 'One, two, three… How come your star has six points too?'),
            y('多出来的地方，留给你签名。', 'I left room for your name.'),
            n('她没签名，却在那道歪针脚旁边，仔仔细细地缝上了你的姓。', 'She doesn’t sign it. Beside the crooked stitch, very carefully, she embroiders your last name.'),
            h('陪我去趟无妄坡吧。那孩子问的是回来的路，咱们得走一趟才好答。', 'Walk up Wuwang Hill with me? The little girl asked about the way home. We ought to try it before we answer.'),
          ],
        },
        b: {
          label: t('把一朵干梅花藏进帽里', 'Tuck a pressed blossom inside'),
          ending: t('袖珍的春天', 'A Pocket of Spring'),
          lines: [
            y('花朝里放。这样只有你低下头的时候，才看得见。', 'Petals facing in. That way you’ll only see it when you lower your head.'),
            h('那我以后每鞠一次躬，就有一朵梅花向我回礼。', 'Then every time I bow to someone, a little plum blossom will bow back.'),
            n('她试着鞠了一躬。停了一会儿，又鞠了一躬。', 'She tries a bow. A moment later, she bows again.'),
            h('第二次是替小时候的我谢你。', 'The second one was a thank-you from little me.'),
            h('走吧，去无妄坡。她想知道回家的路上会怎样，咱们边走边写。', 'Come on, up to Wuwang Hill. She wants to know what happens on the way home. We can write as we walk.'),
          ],
        },
      },
      note: {
        x: 40, y: 74, name: t('乾坤泰卦帽', 'Harmony Hexagram Hat'), keyword: t('爷爷的帽子', 'Harmony Hexagram Hat'),
        lore: t('这顶帽子曾属于胡桃的爷爷，往生堂第七十五代堂主。为了戴得合适，胡桃亲手改过它。帽边的梅花也有来处，是她从自己种的梅树上摘下、晾干的。',
          'Hu Tao inherited her hat from her grandfather, Wangsheng’s 75th director, and altered it to fit. She picked the blossoms on its brim from her own plum tree and dried them herself.'),
      },
    },
    8: {
      title: t('无妄坡的回信', 'A Reply from Wuwang Hill'),
      intro: [
        latest[7] === 'a'
          ? n('风把帽檐掀起一角。那颗歪星星在灯下亮了一下，像朝你眨了眨眼。', 'The breeze lifts the brim. In the lantern light, the crooked star winks at you.')
          : n('过石桥时，胡桃忽然朝溪水鞠了一躬。只有你知道，帽子里也有一朵花在回礼。', 'On the bridge Hu Tao bows to the stream. Only you know that a tiny flower beneath her hat is bowing back.'),
        h('以前我来这里，背了一大包干粮。想着，只要我等得够久，总能见爷爷一面。', 'I brought a whole pack of food here once. I thought if I waited long enough, I’d see Grandpa again.'),
        y('你等了很久吗？', 'Did you wait long?'),
        h('久到连最后一粒饼渣都找不着了。后来才明白，他走得安心，早就过去啦。', 'Long enough to eat the very last crumb. Then I understood. He’d left with his heart at ease. He was already far beyond.'),
        n('一只金色的蝴蝶落在对岸。胡桃提灯照着你脚下湿滑的石头。', 'A golden butterfly alights on the far bank. Hu Tao holds the lantern low, lighting the wet stones at your feet.'),
        h('后来陪老孟他们送别一位老朋友，才发现，一件小东西，能让好多人想起同一个下午。', 'Later, when we helped Meng and his friends say goodbye, I learned that one little keepsake can bring back the same afternoon for a whole group of people.'),
        y('给小时候的你也留点东西吧。等她想起来，就知道今晚有两个人。', 'Let’s leave your younger self something too. Something that tells her there were two of us tonight.'),
      ],
      paths: {
        a: {
          label: t('和她一人写半首打油诗', 'Finish a silly poem together'),
          ending: t('一人半首', 'Half a Poem Each'),
          lines: [
            h('听好啦。山上月亮圆又圆，堂主下山不带钱——', 'Here goes. “The moon is round, the hour is late. Our director’s purse has lost its weight…”'),
            y('身旁恰有同行客，也说忘带一文钱。', '“Her friend beside her checks a sleeve. Not one lone coin, would you believe?”'),
            n('胡桃笑得差点踩进水里。你扶稳了灯，她在纸上认认真真写下最后一个「钱」字。', 'She laughs so hard she nearly steps into the stream. You steady the lantern while she carefully dots the last i.'),
            h('好诗！读到这里，她就知道了。往后总有人肯接她的下半句。', 'Excellent! Now she’ll know. There’ll always be someone willing to finish her rhyme.'),
          ],
        },
        b: {
          label: t('把回信折成一只纸船', 'Fold the reply into a boat'),
          ending: t('逆流的小船', 'A Boat Bound Home'),
          lines: [
            n('纸船刚碰到水，就在石头边打了个转。胡桃伸出手指，把它勾了回来。', 'The paper boat touches the water and turns in a little circle against a rock. Hu Tao hooks it back with one finger.'),
            h('差点寄错方向！收信的那位小姑娘，她家在璃月港呀。', 'Almost sent it the wrong way! The little girl we’re writing to lives in Liyue Harbor.'),
            y('那就搭一程顺风船吧。我的口袋还空着。', 'I know a shortcut. I’ve got an empty pocket.'),
            h('这位船家，去往生堂，捎两个人和一轮月亮。船钱先欠着，回家请你喝茶。', 'To Wangsheng, please, captain! Two passengers and one moon. I’ll pay the fare in tea when we get home.'),
          ],
        },
      },
      note: {
        x: 22, y: 60, name: t('渡过溪流的蝶', 'Across the Water'), keyword: t('老孟和狼哥', 'Meng and Big G'),
        lore: t('胡桃曾在无妄坡的边界等候爷爷，后来知道他没有遗憾，早已离开。传说任务「引蝶之章」里，她也陪老孟和伙伴们，用旧日信物好好送别了狼哥。',
          'Hu Tao once waited at the border on Wuwang Hill for her grandfather. He had already passed on without regrets. In the Papilio Charontis story quest she helps Meng and his friends say goodbye to Big G with keepsakes from their childhood.'),
      },
    },
  }

  const finale: Line[] = [
    n('天光刚好落在桌沿上。两盏茶，三把椅子。小幽灵果然又抢了一把。', 'Daylight reaches the edge of the table. Two cups, three chairs. The little ghost has claimed one again.'),
    latest[6] === 'a'
      ? h('大咪的签名放第一页。你看，咱们俩的手印加起来，刚好够它一只爪子。', 'Whiskers gets the first page. Look, our prints together are just the size of one stone paw.')
      : h('那位猫差一路跟到家，现在睡着啦。它的白胡子……哦，白毛，够当一根小书签。', 'Our courier followed us home. Fast asleep now. That white whisker… well, hair, makes a fine little bookmark.'),
    latest[7] === 'a'
      ? n('她摘下帽子，让那颗六角星挨着信上六瓣的梅花。两处多余的地方，恰好拼在了一起。', 'She holds the six-pointed star against the six-petaled flower. The two extra points fit neatly together.')
      : n('胡桃向信纸郑重地鞠了一躬。干梅花滑下来，给纸上那朵六瓣花添了个伴。', 'Hu Tao bows solemnly to the letter. The pressed blossom slips free and settles beside its six-petaled friend.'),
    latest[8] === 'a'
      ? h('钱的事，诗里写过就算啦。最后这句，你说我该怎么落笔？', 'That rhyme settles our accounts. Now, what shall I write on the last line?')
      : h('船家，茶钱付清。船帆上还空着一小块，你说，写什么好？', 'Tea served, captain. Paid in full. What shall we write in that little space on the sail?'),
    y('就写你回来的路上，一直嫌我走得太快。', 'Tell her you spent the whole walk home complaining I was too fast.'),
    h('才没有。是你每走两步，就停下来等我。', 'I did no such thing. Every two steps you stopped and waited for me.'),
    n('她蘸了蘸墨。笔尖这回没有停。', 'She dips her brush. This time the ink flows without a pause.'),
    h('「有呀。我们拌了一路的嘴。现在我搬来第三把椅子，就坐在那个人旁边。」', '“Yes. We bickered the whole way home. I’ve pulled up a third chair, and now I’m sitting right beside them.”'),
    ...(allNotes ? [
      n('信纸透过晨光，夹层里还藏着一行小字。', 'Morning light shines through the folded paper. A postscript shows between the layers.'),
      h('「要是已经有了，就别光顾着写回信。茶要凉啦！」', '“If you’ve got someone, put the brush down already. Your tea’s getting cold!”'),
      n('你在桌上轻轻敲了一下。她没抬头，笑着敲了两下。', 'You tap the table once. Without looking up, she smiles and taps twice.'),
    ] : []),
  ]
  return { title, episodes, finale }
}
