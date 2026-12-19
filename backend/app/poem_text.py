"""Parallel readings and two clues per page of the pocket poetry book."""

from dataclasses import dataclass


def pair(zh: str, en: str) -> dict[str, str]:
    return {"zh": zh, "en": en}


@dataclass(frozen=True)
class Question:
    prompt: dict
    answer: dict
    distractors: tuple[dict, dict]
    hint: dict


@dataclass(frozen=True)
class Page:
    id: str
    title: dict
    lines: tuple[dict, ...]
    questions: tuple[Question, Question]

    def poem(self):
        return {
            "id": self.id,
            "title": self.title,
            "lines": {lang: [line[lang] for line in self.lines] for lang in ("zh", "en")},
        }


def couplets(key, title, first, second):
    return Page(key, title, (first.prompt, first.answer, second.prompt, second.answer), (first, second))


VERSES = (
    couplets(
        "thirsty-moon", pair("谁偷喝了茶", "The Tea Thief"),
        Question(
            pair("茶香绕过小木桌，", "Tea curls above the table, white and thin."),
            pair("阿飘捧着空杯乐。", "Wisp holds an empty cup and hides a grin."),
            (pair("鱼在河中打个盹。", "A fish takes a nap in the stream."),
             pair("乌云卷走纸风筝。", "The clouds run off with a kite.")),
            pair("谁捧着杯子偷笑呢？", "Who is smiling behind a teacup?"),
        ),
        Question(
            pair("我问新茶谁喝了？", "“Who drank my tea? The pot was full at noon!”"),
            pair("它说月亮有点渴。", "“A thirsty traveler called the Moon.”"),
            (pair("隔壁小猫在磨爪。", "“The kitten next door is sharpening her claws.”"),
             pair("我把茶壶当枕头。", "“I use the teapot as a pillow.”")),
            pair("想想杯里倒映过谁。", "Who left a round reflection in the tea?"),
        ),
    ),
    couplets(
        "sky-puddle", pair("给谁撑伞", "Under the Umbrella"),
        Question(
            pair("屋檐挂满水晶帘，", "The eaves wear strings of crystal beads once more."),
            pair("阿飘撑伞立门前。", "Wisp holds a little parasol outside the door."),
            (pair("盛夏蝉鸣催午睡。", "Cicadas sing us off to sleep."),
             pair("糖霜沾满小围裙。", "Sugar dusts a tiny apron.")),
            pair("檐下落的是雨珠。", "Those beads are raindrops. What will keep them off?"),
        ),
        Question(
            pair("问它为何只遮脚，", "“Why shade the ground? Your head is getting wet!”"),
            pair("它怕踩湿一片天。", "“The sky fell in this puddle. I guard it from your step!”"),
            (pair("脚底长了两只手。", "“My feet have sprouted two new hands.”"),
             pair("我把梅花藏袖里。", "“I hid a blossom up my sleeve.”")),
            pair("低头看看，水里有云。", "Look down. There are clouds at your feet."),
        ),
    ),
    couplets(
        "cake-ledger", pair("糊涂账", "Crumb Accounting"),
        Question(
            pair("盘中梅糕有三块，", "Three little cakes sat in a row."),
            pair("端到桌前两块在。", "Two reached the table. Where did one go?"),
            (pair("一碗清汤五把勺。", "Five spoons and just one bowl of soup."),
             pair("满城灯火映长街。", "The city lights shine down the street.")),
            pair("从厨房到桌前，数目变了。", "Count them again when the plate arrives."),
        ),
        Question(
            pair("堂主拍胸说没吃，", "“I took no cake!” the Director said."),
            pair("嘴边糖粉先招来。", "A crumb confessed upon her lip instead."),
            (pair("山顶松风吹满楼。", "A pine wind fills the hall."),
             pair("不如猜拳决胜负。", "“Let’s settle this with rock, paper, scissors.”")),
            pair("证据还粘在嘴边呢。", "The evidence is still on her face."),
        ),
    ),
)

RIDDLES = (
    Page("boat-lamp", pair("水上客", "A Passenger of Light"), (
        pair("一张纸，折条船，", "Fold a sheet and make a boat."),
        pair("捎盏灯，过石滩。", "Let a little lantern float."),
        pair("阿飘追了三里路，", "Wisp gives chase around the bend,"),
        pair("只为送它一声安。", "Just to say, “Sleep well, my friend.”"),
    ), (
        Question(
            pair("没桨没帆，白纸做身。刚下水就怕下雨。", "No sails, no oars, just folds. I love the river but fear the rain."),
            pair("纸船", "Paper boat"), (pair("油纸伞", "Paper umbrella"), pair("荷叶", "Lotus leaf")),
            pair("先对折，再折两个尖角。", "Fold in half, then fold two corners."),
        ),
        Question(
            pair("红纸做衣，肚里藏火。风来点头，夜来开眼。", "A red paper coat and a fiery heart. I nod in the wind and open my eye at night."),
            pair("灯笼", "Lantern"), (pair("红豆糕", "Red bean cake"), pair("萤火虫", "Firefly")),
            pair("檐下挂着我，身下垂着穗。", "I hang under the eaves with a tassel below."),
        ),
    )),
    Page("book-bloom", pair("借春", "Borrowed Spring"), (
        pair("书签一睡整三冬，", "My bookmark slept three winters through,"),
        pair("醒来身边一点红。", "And woke beside a crimson hue."),
        pair("翻开旧书春先到，", "I turned a page and spring stepped out."),
        pair("梅花比我会偷工。", "That lazy plum took quite the shortcut!"),
    ), (
        Question(
            pair("我不识字，却记得你读到哪。合上书，我就睡。", "I cannot read but know where you stopped. Shut the book and I sleep."),
            pair("书签", "Bookmark"), (pair("笔尖", "Pen nib"), pair("茶匙", "Teaspoon")),
            pair("两页之间是我的床。", "Two pages make my bed."),
        ),
        Question(
            pair("五瓣迎寒，枝头点红。落在堂主帽上，年年不谢。", "Five petals defy the cold. On the Director’s hat I bloom all year."),
            pair("梅花", "Plum blossom"), (pair("银杏叶", "Ginkgo leaf"), pair("雪花", "Snowflake")),
            pair("也能做成小屋里的招牌糕点。", "Our little cakes are named after this flower."),
        ),
    )),
    Page("weather-band", pair("窗前小乐队", "The Window Band"), (
        pair("风铃唱高调，", "Wind chimes sing the treble line,"),
        pair("细雨敲小鼓。", "Raindrops drum in perfect time."),
        pair("阿飘抢着当指挥，", "Wisp conducts with both hands high,"),
        pair("一挥全都住。", "One wave, and even clouds go shy."),
    ), (
        Question(
            pair("挂在窗前没有嘴，风一推我唱得脆。", "I hang by the window without a mouth. A breeze makes me sing."),
            pair("风铃", "Wind chime"), (pair("竹帘", "Bamboo blind"), pair("夜莺", "Nightingale")),
            pair("金属小片碰在一起，叮！", "Tiny pieces of metal tap together. Ting!"),
        ),
        Question(
            pair("从云里来，落地开花。敲窗不进屋，碰伞滑回家。", "Born in a cloud, I bloom on the ground. I knock on glass and slide down umbrellas."),
            pair("雨滴", "Raindrop"), (pair("星光", "Starlight"), pair("花粉", "Pollen")),
            pair("我聚在一起就成了小水洼。", "Gather enough of us and you get a puddle."),
        ),
    )),
)
