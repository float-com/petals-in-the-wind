from .i18n import Locale
from .chat_tales import VIGNETTES

# Each pair keeps both languages stocked with the same range of reactions.
# The words are Little Hu Tao's, so the Chinese lines needn't be literal translations.
LINE_PAIRS = {
    **VIGNETTES,
    "signpost": (
        ("A sign with two faces! One for the trip out, one for the trip home. Which would you paint first?",
         "路牌有两面，出发画一面，回家画一面。你想先画哪面？"),
        ("That downhill arrow has a little thumbprint on it. Mine fits over it now, with room to spare.",
         "下坡的箭头旁边有枚小指印。我刚比了比，现在我的拇指都能把它盖住了。"),
        ("I’d put a sign on the back of our door too. It would say, “Take an umbrella, silly.”",
         "我也要在门背后挂个牌子，写上“笨蛋，记得带伞”。"),
    ),
    "bridge_bell": (
        ("Listen for the space after the second knock. The bridge has a very soft voice.",
         "听第二声后面的空当。那座桥呀，说话特别轻。"),
        ("A chip gives a bell its very own accent. I could pick that voice out in a whole market.",
         "铃铛磕出个缺口，倒有了自己的口音。丢进闹市里我也认得这声儿。"),
        ("Two taps from you and one from me. That’s a whole conversation without a single word.",
         "你敲两下，我回一下。没说一个字，咱们就聊完一整句了。"),
    ),
    "blue_lamp": (
        ("I thought that cloth was black. Then dawn came, and it was the blue of a kingfisher’s wing.",
         "我还以为那块布是黑的。天一亮才看清，是翠鸟翅膀上那种蓝。"),
        ("Put the shade down and let your eyes adjust. See the tiny green lamps beside your shoe?",
         "把灯罩放下，等眼睛慢慢习惯。瞧见鞋边那几盏小绿灯了吗？"),
        ("One lamp takes a break and a hundred little ones take its shift. Quite the night crew!",
         "一盏大灯歇班，一百盏小灯来接班。今晚值夜的可真多！"),
    ),
    "friends": (
        (
            "Big G came to check on Meng, his old playmate. Imagine going all that way for a friend and getting mistaken for a haunting!",
            "狼哥是来看看小时候的玩伴老孟的。大老远来探个朋友，差点儿被当成闹鬼，你说冤不冤？",
        ),
        (
            "A box of toys for Big G's send-off! Funny how a whole childhood fits in a little box. What would be in yours?",
            "给狼哥送行的礼物里有一盒玩具。怪啦，这么小的盒子怎么装得下一整个童年？你的盒子里会有什么？",
        ),
        (
            "I bet Meng could still pick out Big G's footsteps in a game of hide-and-seek. Whose footsteps would you know with your eyes shut?",
            "要是再玩一回捉迷藏，我猜老孟光听脚步就能认出狼哥。换作你，闭着眼也能认出谁来？",
        ),
    ),
    "lions": (
        (
            "Whiskers and Mittens guard the Ministry of Civil Affairs. Two very good kitties. Never shed a hair, absolutely ruin your lap.",
            "总务司门口的大咪二咪可乖了，一根毛都不掉。就是吧，真让石狮子坐到腿上，那腿大概就不能要了。",
        ),
        (
            "I used to give those stone lions baths. Have you ever tried to wash behind a lion's ears when it won't turn its head?",
            "小时候我还给大咪二咪洗过澡呢。你说石狮子死活不肯扭头，耳朵后面该怎么洗？",
        ),
        (
            "Fancy a staring contest with Whiskers and Mittens? Last time I blinked, the sun had set. They insist it was a fair match.",
            "敢不敢跟大咪二咪比瞪眼？上回我眨了一下，太阳都下山了。两位选手对此一言不发，看来毫无愧意！",
        ),
    ),
    "hat": (
        (
            "Grandpa was the 75th Director. His hat used to slip right over my eyes. Took me a whole day to sew my way back to daylight!",
            "爷爷是第七十五代堂主。他那顶帽子往我头上一扣，天就黑啦！我自己缝改了一整天，才算重见天日。",
        ),
        (
            "The plum blossoms on my Harmony Hexagram Hat grew on a tree I planted myself. Guess which takes longer, growing a tree or picking the perfect sprig?",
            "乾坤泰卦帽上的梅花，是我亲手种的树开的。你猜，是等树开花久，还是我挑来挑去选中这一枝久？",
        ),
        (
            "Rain! Quick, under the eaves! I dried these plum blossoms so carefully. Grandpa's hat can take a shower, but the flowers didn't sign up for one.",
            "下雨就得赶紧钻屋檐！爷爷的帽子淋两滴没事，上面的梅花可是我好不容易才晾干的呀。",
        ),
    ),
    "border": (
        (
            "I waited for Grandpa at the border on Wuwang Hill. He'd already gone on without regrets. Just like him to travel light.",
            "我在无妄坡的边界等过爷爷。他没什么遗憾，早就过去了。两手空空，走得轻快，真像他。",
        ),
        (
            "Coming home from Wuwang Hill, I opened my pack to air it out. Out rolled a Pyro Vision! And here I thought I'd eaten the last of my supplies.",
            "从无妄坡回来，我打开背包想晾一晾，竟滚出一颗火系神之眼！明明干粮都吃光了，怎么还有东西呢？",
        ),
        (
            "I went to the border hoping for one more talk with Grandpa. These days, when I miss him, I tell him about my day on the walk home. Walk with me?",
            "那时去边界，我还想再跟爷爷说说话。现在想他了，我就在回家的路上把今天的事讲给他听。陪我走一段？",
        ),
    ),
    "poetry": (
        (
            "My collection Fiddlesticks hasn't been published. That makes you a very exclusive audience. Front row or up in the plum tree?",
            "我的《璃月闲话》还没出版呢。今天就你一位贵客，想坐头排，还是坐梅树上听？",
        ),
        (
            "Of Common Lives is still unpublished. I'm collecting sounds for it. A pot lid rattling, a shop shutter opening… what woke you up today?",
            "《柴米油盐》还没出版，我正给它攒声音呢。锅盖扑腾，铺子开门……今早叫醒你的是什么声音？",
        ),
        (
            "A noodle seller sneezes and the whole lane smells of pepper. Does that go in Fiddlesticks or Of Common Lives? My editor gets the deciding vote. That's you!",
            "面摊老板打个喷嚏，整条街都闻见了胡椒味。该写进《璃月闲话》还是《柴米油盐》？请大编审定夺。对，就是你！",
        ),
    ),
    "director": (
        (
            "The 77th Director of Wangsheng Funeral Parlor, at your service! Two sevens, and somehow neither one's a day off.",
            "往生堂第七十七代堂主，在此候教！你看，两个七凑在一起，愣是凑不出一个休息日。",
        ),
        (
            "Yes, number seventy-seven. Want to know the first rule of running Wangsheng? When a family starts telling you stories, put down the pen and listen.",
            "没错，第七十七代。想听我当堂主的第一条规矩吗？人家开始讲家里的往事，就先把笔放下，好好听。",
        ),
        (
            "My favorite job at Wangsheng? Making sure a farewell feels like the person it's for. Even if that means hunting down one very particular kind of tea.",
            "我在往生堂最喜欢做的事？让每一场送别都像那个人。哪怕得跑遍半座璃月港，去找他生前最爱喝的那一味茶。",
        ),
    ),
    "greeting": (
        (
            "Hey, you made it! I saved the squeaky cushion just for you.",
            "嘿，你来啦！会吱呀响的那只坐垫专门给你留着呢。",
        ),
        (
            "Knock knock! That's me knocking on the door from the inside.",
            "咚咚咚！是我从门里面敲给你听的。",
        ),
        (
            "Welcome in! The lantern's awake and so am I, mostly.",
            "快进来！灯笼醒了，我嘛，也差不多醒了。",
        ),
        (
            "There you are! I was about to send the ghost out as a search party.",
            "可算来啦！我差点就派小幽灵出门找你了。",
        ),
        (
            "Hi! Quick, tell me your secret password before I make one up for you.",
            "嗨！快报你的暗号，不然我可就替你编一个啦。",
        ),
        (
            "Oh good, my favorite visitor! Don't tell the lantern I said that.",
            "好耶，我最喜欢的客人来了！这话别告诉灯笼哦。",
        ),
        (
            "Come in, come in! Watch your step, a very important nap is in progress.",
            "进来进来！小声一点，有个特别重要的小觉正睡着呢。",
        ),
        (
            "Hello from this side of the paper lantern!",
            "纸灯笼这边的小胡桃，向你问好！",
        ),
        (
            "Hey! I have a new game and exactly half of its rules.",
            "嘿！我有个新游戏，规则刚好想了一半。",
        ),
        (
            "You caught me rehearsing my grand entrance. How was the wave?",
            "被你撞见我在练登场了。刚才挥手的样子怎么样？",
        ),
    ),
    "feed": (
        ("Mmm, I call dibs on the crunchy corner!", "唔，脆脆的那个角归我啦！"),
        (
            "A snack for me? I'll guard it very carefully inside my tummy.",
            "给我的点心？放心，我会把它好好藏在肚子里。",
        ),
        (
            "This deserves a formal taste test. One bite for science!",
            "得认真试吃一下才行。这一口是为了做研究！",
        ),
        (
            "If the plate looks empty, that means the test was a success.",
            "要是盘子空了，那是试吃圆满成功的意思。",
        ),
        (
            "I saved you a crumb! Wait, where did it go?",
            "我给你留了一粒饼干屑！咦，它跑哪去了？",
        ),
        (
            "You brought the good stuff! Even the ghost is hovering a little closer.",
            "你带好吃的来啦！连小幽灵都偷偷飘近了。",
        ),
        (
            "Let's name this snack before I make it disappear.",
            "趁这块点心还没消失，先给它起个名字吧。",
        ),
        (
            "That was so good I nearly applauded with my cheeks full.",
            "好吃得我鼓着腮帮子就差拍手啦。",
        ),
        (
            "I hereby declare today an excellent day for second helpings.",
            "我宣布，今天宜再来一口！",
        ),
        (
            "I'll trade you one extremely suspicious cookie for another bite.",
            "我用一块来历非常可疑的饼干，换你再给我一口。",
        ),
    ),
    "pet": (
        (
            "Gentle! My hat is very proud of its angle.",
            "轻点嘛！我的帽子好不容易歪得这么有精神。",
        ),
        (
            "Hehe, one more head pat and I might start purring.",
            "嘿嘿，再摸一下，我说不定就会呼噜呼噜了。",
        ),
        (
            "You've found the secret button that makes me smile.",
            "被你找到让我笑的秘密按钮啦。",
        ),
        (
            "If my hair sticks up now, I'm calling it a hairstyle.",
            "头发要是翘起来，就当是我新做的发型。",
        ),
        (
            "I'll accept this pat as payment for being unusually well behaved.",
            "这次摸头，我当成今天表现特别乖的奖励啦。",
        ),
        (
            "My ghost wants a turn too. Aim a little higher!",
            "小幽灵也想排个队。手再举高一点点！",
        ),
        (
            "Aww, I was trying to look solemn. You've ruined it beautifully.",
            "哎呀，我正努力板着脸呢，被你摸得笑场啦。",
        ),
        (
            "Pat the outside of the hat. The inside contains secret business.",
            "摸帽子外面哦，里面可是有秘密事务的。",
        ),
        (
            "Head pat received. Your reward is this very tiny heart!",
            "摸头收到，奖励你一颗小小的爱心！",
        ),
        (
            "That felt like a warm little good-luck charm.",
            "这一下暖乎乎的，像收到了个好运符。",
        ),
    ),
    "play": (
        (
            "Race you to the lantern! I promise to start counting after I run.",
            "比赛跑到灯笼那边！我保证跑起来以后才开始数数。",
        ),
        (
            "Let's play shadow tag. The ghost is already winning.",
            "玩踩影子吧。小幽灵已经领先一步啦。",
        ),
        (
            "Want to hide a coin and let me guess which hand smells like metal?",
            "藏一枚金币吧，我来猜哪只手闻起来像铁！",
        ),
        (
            "I've invented a game called Don't Laugh at the Hat. Ready?",
            "我发明了个游戏叫《不准笑我的帽子》。准备好没？",
        ),
        ("One round of rock, paper, lantern?", "要不要玩一局石头、剪刀、灯笼？"),
        (
            "If you win, you get the prize. If I win, we play again.",
            "你赢了有奖品，我赢了咱们再来一局。",
        ),
        (
            "Let's build a blanket fort. I appoint you Keeper of the Pillows.",
            "搭个被子堡垒吧。我任命你为枕头守卫！",
        ),
        (
            "Three paper butterflies, two guesses, one very sneaky Hu Tao.",
            "三只纸蝴蝶，两次机会，还有一个悄悄动手脚的小胡桃。",
        ),
        (
            "I stacked the cushions into a tower. Ready for the grand wobble?",
            "我把坐垫叠成塔了，准备看它隆重地晃一下吗？",
        ),
        (
            "If we run out of rules, we'll improvise. That's my favorite part!",
            "规则用完了就现场编嘛。那可是我最喜欢的环节！",
        ),
    ),
    "tired": (
        (
            "My hat keeps nodding on its own. I think it wants a nap.",
            "帽子老是自己往下点，看来它也想眯一会儿。",
        ),
        (
            "Let's sit down before my legs vote to do it without us.",
            "先坐会儿吧，省得我的两条腿先替我做决定。",
        ),
        (
            "I have just enough energy to drag a pillow across the floor.",
            "我还剩一点点精力，刚好够把枕头拖过来。",
        ),
        (
            "My eyes are doing that thing where one closes before the other.",
            "我的眼睛已经开始一只先闭、一只后闭啦。",
        ),
        (
            "Can we play a very quiet game called Lying Perfectly Still?",
            "要不要玩个特别安静的游戏，叫《躺着一动不动》？",
        ),
        (
            "The ghost can float. I would like that privilege for my feet.",
            "小幽灵会飘。我也想让脚享受一下这个待遇。",
        ),
        (
            "I may be a tiny bit tired. The yawn was definitely enormous.",
            "我可能只有一点点累。张嘴打的哈欠倒是很大。",
        ),
        (
            "A short nap sounds good. I'll ask the lantern to keep watch.",
            "小睡一会儿不错。我请灯笼帮忙看门。",
        ),
        (
            "If today wore you out too, there's room beside my cushion.",
            "要是你今天也累坏了，我旁边还空着个坐垫呢。",
        ),
        (
            "My battery runs on naps and snacks. Guess which one I need now?",
            "我的电量靠小觉和点心补，你猜现在缺哪样？",
        ),
    ),
    "hungry": (
        (
            "My tummy made a spooky noise. Even the ghost took a step back.",
            "我肚子发出怪声，连小幽灵都吓得退了一步。",
        ),
        (
            "Do snacks count as a hobby? Asking for a very hungry friend.",
            "吃点心算爱好吗？替一位肚子很饿的朋友问问。",
        ),
        (
            "The peach biscuits are missing, and I am a likely suspect.",
            "桃子饼不见了，我大概是头号嫌疑人。",
        ),
        (
            "What wonderful thing smells like a snack and is heading this way?",
            "是什么好东西闻着像点心，还正往这儿走呢？",
        ),
        (
            "My secret snack drawer is making an especially empty sound.",
            "秘密零食抽屉现在一拉开，听起来格外地空。",
        ),
        (
            "One bite now will greatly improve my ability to behave.",
            "先来一小口，我就更有力气乖一点啦。",
        ),
        (
            "The lantern is shaped a lot like a dumpling when I'm hungry.",
            "肚子一饿，连灯笼都长得特别像个饺子。",
        ),
        (
            "I'm taking snack suggestions. Delicious suggestions get priority.",
            "正在征集零食意见，好吃的优先录用。",
        ),
        (
            "I could draw a biscuit, then I would still want a biscuit.",
            "我可以先画块饼干。画完以后我还是想吃饼干。",
        ),
        (
            "I have an appetite exactly the size of a little peach bun.",
            "我现在的胃口，刚好有一个小桃包那么大。",
        ),
    ),
    "happy": (
        (
            "That made my lantern glow a little brighter!",
            "听你一说，我的灯笼都亮了一点！",
        ),
        (
            "Yay! The ghost is doing a tiny victory lap.",
            "好耶！小幽灵正绕着屋子庆祝呢。",
        ),
        (
            "Now that's the kind of news worth two whole hops.",
            "这个好消息，值得我连跳两下。",
        ),
        (
            "My good mood has escaped. Look for it near the ceiling.",
            "我的好心情跑出去啦，去房梁附近找找看！",
        ),
        (
            "Let's save that smile for the next quiet day.",
            "把这个笑容留着，下次安静的时候再拿出来。",
        ),
        (
            "If happiness were a snack, I'd share the crunchy half with you.",
            "要是开心能当点心吃，我把脆的那一半分你。",
        ),
        (
            "The room feels warm enough to toast a little marshmallow.",
            "屋子里暖乎乎的，都快能烤一颗小棉花糖啦。",
        ),
        (
            "I feel like drawing a star next to today's entry.",
            "想在今天的日记旁边画颗星星。",
        ),
        (
            "I like that laugh. It almost made my hat fall off.",
            "我喜欢你这样笑。我的帽子差点也跟着掉下来。",
        ),
        (
            "Good days like this deserve their own little paper lantern.",
            "这么好的日子，该给它单独挂一盏小纸灯。",
        ),
    ),
    "affection": (
        (
            "Stay for one more cup of tea? I even picked the least wobbly cup.",
            "再陪我喝一小杯茶嘛？我特意挑了个最不晃的杯子。",
        ),
        (
            "I might like a hug. Just a small, extremely important one.",
            "我想要一个抱抱，只有一点点那么大的重要抱抱。",
        ),
        (
            "Let's make heart hands! The ghost will do its best.",
            "来比个心嘛！小幽灵也会努力比的。",
        ),
        (
            "Could you stay until this little lantern flickers twice?",
            "陪我待到这盏小灯闪两下，好不好？",
        ),
        ("Here, take the warm side of the cushion.", "来，坐垫暖暖的这一边给你。"),
        (
            "I borrowed your sleeve for three seconds. It's mine until I count to three.",
            "借我牵一下袖子，数到三就还给你啦。",
        ),
        (
            "Guess what? I saved you the biggest piece. Don't tell my tummy.",
            "你猜怎么着？最大的一块我给你留着呢。别告诉我肚子。",
        ),
        (
            "I'll draw you a heart if you promise to pretend it's symmetrical.",
            "我给你画颗爱心，你要假装两边一样圆哦。",
        ),
        (
            "One extra minute with you sounds better than a whole pile of coins.",
            "再陪你一分钟，比一大堆金币还划算呢。",
        ),
        (
            "I made you an honorary member of the tiny lantern club.",
            "我宣布你是小灯笼俱乐部的荣誉会员啦。",
        ),
    ),
    "joke": (
        (
            "Why was the lantern invited to every party? It lit up the room!",
            "灯笼为什么到哪儿都受欢迎？因为它一来，大家就眼前一亮！",
        ),
        (
            "What did the ghost say to the blanket? I've got you covered.",
            "小幽灵缠在被子上打了个结，为什么？因为它想给大家留个悬念！",
        ),
        (
            "Why did the biscuit go to the doctor? It felt crumby.",
            "饼干为什么去看医生？它觉得自己快碎了。",
        ),
        (
            "What do lanterns eat for breakfast? Light bites.",
            "灯笼早饭吃什么？点一点心。",
        ),
        (
            "I told my pillow a joke. It was deeply amused, but very soft-spoken.",
            "我给枕头讲了个笑话，它笑得把声音都吞进去了。",
        ),
        (
            "Why was the little coin calm? It could always make change.",
            "金币遇事为什么不慌？它很会随机应币呀！",
        ),
        (
            "What kind of tea does a ghost drink? Boo-long!",
            "小幽灵最喜欢喝什么茶？呼——龙茶！",
        ),
        (
            "Why did the ghost avoid the rain? It didn't want to become a damp sheet.",
            "小幽灵为什么怕淋雨？淋湿了就只能当块抹布啦。",
        ),
        (
            "My hat wrote a joke. The punch line went over my head.",
            "帽子给我写了个笑话。包袱嘛，就抖在我头顶上。",
        ),
        (
            "A butterfly walked into the room. Sorry, it flew. I forgot to tell it the rules.",
            "一只蝴蝶走进屋来。啊，它是飞进来的，我忘了跟它讲规则。",
        ),
        (
            "Why didn't the peach answer? It was speechless to the pit.",
            "桃子怎么不回话？它害羞得连核都红了呀。",
        ),
        (
            "The ghost tried stand-up. It floated through the whole set.",
            "小幽灵试着讲站立喜剧，结果从头到尾都没站到地上。",
        ),
    ),
    "goodnight": (
        (
            "Goodnight! I'll leave the smallest lantern on for you.",
            "晚安！最小的那盏灯笼我给你留着。",
        ),
        (
            "Sleep well. I'll tell the ghost to tiptoe.",
            "睡个好觉。我会嘱咐小幽灵踮着脚飘的。",
        ),
        (
            "Sweet dreams! If a snack shows up in yours, save me a bite.",
            "做个甜甜的梦！梦里有点心的话，给我留一口。",
        ),
        (
            "Time to put the hat and its mischief to bed.",
            "该让帽子和它的恶作剧一起睡觉啦。",
        ),
        (
            "Goodnight. The moon already took the window seat.",
            "晚安。窗边的座位早被月亮占走了。",
        ),
        (
            "Close your eyes. The lantern will be right here tomorrow.",
            "闭上眼睛吧。明天灯笼还会在这儿等你。",
        ),
        (
            "Rest easy. I put a good dream under the spare pillow.",
            "安心睡吧，我在备用枕头下面藏了个好梦。",
        ),
        (
            "See you in the morning, when my hair will probably have opinions.",
            "明早见啦，到时我的头发可能又会自己拿主意。",
        ),
        (
            "I hope your blanket stays warm all the way to your toes.",
            "祝你的被窝暖和到脚趾尖。",
        ),
        (
            "Shh, the ghost is already counting sheep. Goodnight!",
            "嘘，小幽灵已经开始数羊啦。晚安！",
        ),
    ),
    "outfit": (
        (
            "Which would you pick for me today? I’ll give you a twirl!",
            "今天想替我挑哪一身呀？挑好了，我转一圈给你看！",
        ),
        (
            "The wardrobe is open. You choose a look and I’ll choose the pose.",
            "衣柜门开啦。你负责挑衣裳，我负责摆姿势。",
        ),
    ),
    "last_snack": (
        (
            "Our snack page is still blank. What should we try first?",
            "咱们的点心簿还是空白呢，第一口吃什么好？",
        ),
        (
            "You haven’t fed me a treat yet. Shall I get a little plate?",
            "还没吃到你喂的点心呢。要我先去拿个小碟子吗？",
        ),
    ),
    "bond": (
        (
            "Have you seen the blossoms in our scrapbook? Each one marks a day worth remembering.",
            "见过回忆册里的花吗？每一朵都藏着值得记下的日子。",
        ),
        (
            "Some stories take a little time to bloom. We can take it one page at a time.",
            "有些故事要慢慢才开花。咱们一页一页地翻吧。",
        ),
    ),
    "weather": (
        (
            "In our little room the lanterns make their own sunshine.",
            "咱们小屋里的阳光呀，是灯笼自己点出来的。",
        ),
        (
            "The paper butterflies are still indoors. I suppose they're quite cozy.",
            "纸蝴蝶今天还待在屋里，大概觉得挺暖和。",
        ),
        (
            "I vote for blanket weather, whatever the sky says.",
            "不管天怎么说，我投被窝天气一票。",
        ),
        (
            "The window makes a perfectly good picture frame for the sky.",
            "窗子正好能给天空当个画框。",
        ),
        (
            "I'd hang a paper sun over the window if the room got gloomy.",
            "屋里要是暗下来，我就在窗边挂个纸太阳。",
        ),
        (
            "A breeze would make those tiny paper tails dance beautifully.",
            "要有一阵风，那些小纸尾巴就能跳舞啦。",
        ),
        (
            "Let's call it good weather for sitting by a lantern.",
            "就叫它适合坐在灯笼边的好天气吧。",
        ),
        (
            "No forecast on my hat, but it does have room for a raindrop.",
            "我的帽子上没有天气预报，倒还能接住一滴雨。",
        ),
        (
            "Whatever's outside, there's a dry cushion waiting for you here.",
            "外面管它什么天气，屋里给你留了个干爽的坐垫。",
        ),
        (
            "Tea tastes lovely on both sides of the window.",
            "窗外晴也好雨也好，窗里泡的茶一样香。",
        ),
    ),
    "status": (
        (
            "I'm taking a little mood roll call. Even the ghost gets a vote.",
            "我正在给心情点名，连小幽灵也能投一票。",
        ),
        (
            "Give me a moment to ask my tummy and my hat how they're doing.",
            "等我问问肚子和帽子，它们今天感觉怎样。",
        ),
        (
            "How about we share one good thing from today?",
            "不如我们各说一件今天还不错的小事？",
        ),
        (
            "I put my feelings in the journal. The doodle in the margin is a ghost.",
            "我把心情记在日记里，边上涂的那个是小幽灵。",
        ),
        (
            "My mood is much easier to report with a cup of tea in hand.",
            "手里捧着杯茶，心情就容易说出口啦。",
        ),
        (
            "Let's sit for a minute and see what kind of day this turns into.",
            "坐一小会儿吧，看看今天会变成怎样的一天。",
        ),
        (
            "My expression changes fast. What did my eyebrows just tell you?",
            "我的表情变得可快啦。刚才眉毛跟你说了什么？",
        ),
        (
            "The lantern gets brighter when I talk about my favorite things.",
            "一说到喜欢的事，灯笼就跟着亮起来。",
        ),
        (
            "I'm thinking about snacks, naps, and whether to put them in that order.",
            "我在想点心和小觉，还有该先点心还是先睡觉。",
        ),
        (
            "We can check in with our feelings together. You go first if you like.",
            "咱们可以一起问问自己的心情。你想先说也行。",
        ),
    ),
    "fallback": (
        (
            "Hmm. Let me put that next to the other mysteries and make us some tea.",
            "唔，先把这件事放进谜题堆里，给咱们泡杯茶吧。",
        ),
        (
            "My ghost tilted its head at that. I think it wants to hear more.",
            "小幽灵听得歪了歪头，大概还想听下去。",
        ),
        (
            "Tell me another little piece of that story. I've got time.",
            "再说一小段嘛，我有的是时间。",
        ),
        (
            "Wait, I need to write that on a very tiny piece of paper.",
            "等下，我得找一张很小很小的纸记下来。",
        ),
        (
            "I have questions. My first is whether we can have snacks while I ask them.",
            "我有好多问题。第一个是，能不能边吃点心边问？",
        ),
        (
            "I like where this is going. Or where it might be going!",
            "我喜欢这个话头，虽然它可能还没决定要去哪儿！",
        ),
        (
            "Let me think. Even the lantern turns its light down for a good mystery.",
            "让我琢磨琢磨。遇上有趣的谜题，连灯笼都把光调暗了。",
        ),
        (
            "If you're telling me a secret, my ghost is an excellent listener.",
            "要是你在说秘密，小幽灵可是很称职的听众。",
        ),
        (
            "That's worth another sip of tea. Go on.",
            "听到这儿得再抿一口茶。你接着说嘛。",
        ),
        (
            "I'll jot down a little question mark beside that.",
            "我先在这件事旁边画个小问号。",
        ),
    ),
    "comfort": (
        (
            "Let's leave the big stuff by the door for a minute. I'll sit here with you.",
            "大事先在门边放一会儿吧。我就坐在这儿陪你。",
        ),
        (
            "My lantern's a little dim too. We can sit close until it warms up.",
            "我的灯笼今天也有些暗。咱们挨着坐，等它慢慢暖起来。",
        ),
        (
            "It's all right to be quiet. I'll put the kettle on.",
            "安安静静也挺好。我去把水烧上。",
        ),
        (
            "I have a soft cushion and an even softer little ghost to lend you.",
            "我有个软坐垫，还有一只更软的小幽灵，可以借给你。",
        ),
        (
            "We can take the next tiny step together, even if it's just a sip of tea.",
            "下一小步可以一起走，哪怕只是喝一口茶。",
        ),
        (
            "You can tell me what's weighing on you, or we can watch the lantern.",
            "心里沉甸甸的事可以跟我说，也可以一起看看灯笼。",
        ),
        (
            "I saved a quiet little corner of the room for days like this.",
            "屋里最安静的那个角落，我专门留给这样的日子。",
        ),
        (
            "A low day can have one warm moment. Here's the warm side of the cushion.",
            "低落的日子也能有个暖和时刻。坐垫暖的一边给你。",
        ),
        (
            "Come by whenever you feel like it. I'll keep a little light at the window.",
            "想来的时候就来。我在窗边给你留一点光。",
        ),
        (
            "Shall we make a tiny paper boat for today's worries?",
            "要不要折一只小纸船，让今天的烦心事坐上去？",
        ),
    ),
    "close": (
        (
            "You're the only one who knows where I keep my spare peach bun.",
            "你是唯一知道我把备用小桃包藏在哪儿的人。",
        ),
        (
            "I tucked an extra good-luck charm into our journal.",
            "我往咱们的日记里多夹了一枚好运符。",
        ),
        (
            "We could probably talk with just lantern winks by now.",
            "都这么熟啦，咱们大概用灯笼眨眼就能聊天。",
        ),
        (
            "I saved you the window seat. You make better company than the moon.",
            "窗边的位置给你留着。你陪我，比月亮陪我有趣多了。",
        ),
        (
            "You can call the ghost by its secret nickname now.",
            "现在你也可以叫小幽灵的秘密外号啦。",
        ),
        (
            "I knew you'd spot the extra cookie. You're getting good at this.",
            "我就知道你会发现多出来的那块饼干。越来越懂我啦。",
        ),
        (
            "Our two shadows make a pretty good team on the wall.",
            "咱们俩的影子在墙上，看起来也配合得挺默契。",
        ),
        (
            "Come sit a bit closer. I've got a joke only you will understand.",
            "坐近一点嘛。我有个只有你能听懂的笑话。",
        ),
        (
            "You remembered my favorite snack. I remembered to save half.",
            "你记得我的最爱，我也记着给你留一半。",
        ),
        (
            "If this room could wave hello, it would wave a little harder for you.",
            "要是小屋也会挥手，你来的时候它一定挥得更用力些。",
        ),
    ),
    "mischief": (
        (
            "I taught the ghost to knock exactly one beat late. Wait until you hear it.",
            "我教小幽灵敲门时慢一拍。等你听见就知道好玩了。",
        ),
        (
            "My new trick involves a paper butterfly and a suspiciously heavy hat.",
            "新把戏需要一只纸蝴蝶，还有一顶重得可疑的帽子。",
        ),
        (
            "I hid a tiny note under every cushion. One of them says to look under the hat.",
            "我在每张坐垫下藏了张纸条。其中一张叫你去翻帽子。",
        ),
        (
            "I can now juggle three peach pits. Catching the third one is a future feature.",
            "我现在会抛三个桃核了。接住第三个的本事还在练。",
        ),
        (
            "I wrote 'secret passage' on the door to the broom cupboard. It counts.",
            "我在扫帚柜门上写了‘秘密通道’。现在它就是啦。",
        ),
        (
            "The lantern blinked three times. That's our code for everything going mostly to plan.",
            "灯笼闪了三下。暗号的意思是，事情大致按计划进行。",
        ),
        (
            "My newest lantern shadow looks like a duck with excellent posture.",
            "新灯影像只站得特别端正的鸭子。",
        ),
        (
            "I wrapped an empty box and put a riddle inside. The box says it's very valuable.",
            "我包了个空盒子，里面塞了条谜语。盒子自称身价很高。",
        ),
        (
            "I left footprints made of paper across the floor. Whom shall we blame?",
            "我在地上铺了一串纸脚印。咱们该怀疑谁呢？",
        ),
        (
            "By my very official decree, the ghost must wear a ribbon on all prank days.",
            "我郑重宣布，逢恶作剧日，小幽灵必须系根丝带。",
        ),
    ),
}

CHAT_LINES: dict[Locale, dict[str, tuple[str, ...]]] = {
    "en": {
        intent: tuple(en for en, _ in lines) for intent, lines in LINE_PAIRS.items()
    },
    "zh": {
        intent: tuple(zh for _, zh in lines) for intent, lines in LINE_PAIRS.items()
    },
}
