from dataclasses import dataclass

from .hidden_catalog import SEALS
from .i18n import Locale
from .v2data import lookup


@dataclass(frozen=True)
class LocalizedText:
    zh: str
    en: str

    def in_locale(self, locale: Locale) -> str:
        return self.zh if locale == "zh" else self.en


@dataclass(frozen=True)
class OutfitSpec:
    name: LocalizedText
    description: LocalizedText
    price: int
    level: int


OUTFITS = {
    "default": OutfitSpec(
        LocalizedText("往生堂风", "Wangsheng Attire"),
        LocalizedText(
            "梅枝帽饰、金色盘扣，还有一只跟在身边的小幽灵。",
            "Plum blossoms, golden fasteners, and a little ghost in tow.",
        ),
        0,
        1,
    ),
    "pajamas": OutfitSpec(
        LocalizedText("巫女服", "Shrine Maiden"),
        LocalizedText(
            "白衣红袴配流苏发带，手里还握着小御币。",
            "White robes, a red hakama, and a little paper wand.",
        ),
        100,
        1,
    ),
    "gothic": OutfitSpec(
        LocalizedText("魔法少女", "Magical Girl"),
        LocalizedText(
            "粉色星月裙和魔法杖，连裙边也会闪闪发光。",
            "A pink star-and-moon dress with a wand and a sparkling hem.",
        ),
        180,
        2,
    ),
    "techwear": OutfitSpec(
        LocalizedText("圣诞装", "Christmas Outfit"),
        LocalizedText(
            "毛边披肩和礼物盒，小幽灵也戴上了节日帽。",
            "A fluffy cape and a gift box. Even the ghost gets a festive hat!",
        ),
        260,
        3,
    ),
    "reindeer": OutfitSpec(
        LocalizedText("圣诞小鹿", "Christmas Reindeer"),
        LocalizedText(
            "松绿斗篷裹着红围巾，鹿角上的铃铛先一步报了到。",
            "A pine-green cape, a red scarf and antlers that jingle with every step.",
        ),
        100,
        1,
    ),
    "jade": OutfitSpec(
        LocalizedText("碧荷听雨", "Lotus in the Rain"),
        LocalizedText(
            "青碧衣袖拂过荷塘，油纸伞上响起了小雨点。",
            "Jade hanfu sleeves brush the lotus pond. Rain taps on her paper parasol.",
        ),
        160,
        2,
    ),
    "detective": OutfitSpec(
        LocalizedText("雾都侦探", "Fogtown Detective"),
        LocalizedText(
            "压低格纹侦探帽，举起放大镜。谁偷吃了梅花糕？",
            "Plaid cap down, magnifying glass up. Who ate the last plum cake?",
        ),
        180,
        2,
    ),
    "sailor": OutfitSpec(
        LocalizedText("海风来信", "Seaside Sailor"),
        LocalizedText(
            "穿上蓝白水手服，压好小帽子，纸船就要出航啦！",
            "Blue and white sailor suit, cap on tight. Paper boat ready to sail!",
        ),
        120,
        1,
    ),
    "patisserie": OutfitSpec(
        LocalizedText("草莓甜点师", "Strawberry Baker"),
        LocalizedText(
            "粉白围裙沾了点奶油，厨师帽比草莓蛋糕还蓬松。",
            "A dab of cream on her pink apron, a hat fluffier than strawberry cake.",
        ),
        120,
        1,
    ),
    "witch": OutfitSpec(
        LocalizedText("星夜小魔女", "Midnight Witch"),
        LocalizedText(
            "紫尖帽、星星斗篷，还有一把不肯扫地的扫帚。",
            "A violet hat, a starry cloak and a broom that refuses to sweep.",
        ),
        240,
        3,
    ),
    "neon": OutfitSpec(
        LocalizedText("霓虹猫耳", "Neon Cat"),
        LocalizedText(
            "青蓝夹克配猫耳耳机，口袋里还藏了台掌机。",
            "Cat-ear headphones and a handheld console tucked in a teal jacket.",
        ),
        260,
        3,
    ),
    "bunny": OutfitSpec(
        LocalizedText("月兔晚安", "Sleepy Bunny"),
        LocalizedText(
            "淡紫睡衣垂着两只兔耳朵，今晚抱着月亮入睡。",
            "Floppy ears on a lilac hood and a crescent pillow for sweet dreams.",
        ),
        100,
        1,
    ),
}

BACKGROUNDS = {
    "hall": (
        LocalizedText("往生堂", "Wangsheng Hall"),
        LocalizedText(
            "灯笼亮起来啦，进来坐一会吧。",
            "The lanterns are lit. Come in and stay a while.",
        ),
    ),
    "cyber": (
        LocalizedText("赛博朋克城市夜景", "Cyberpunk Night"),
        LocalizedText(
            "把灯光穿在身上的夜晚。", "A nighttime skyline all dressed up in neon."
        ),
    ),
    "greenhouse": (
        LocalizedText("阳光温室", "Sunny Greenhouse"),
        LocalizedText(
            "晒太阳正好，叶子在风里打招呼。",
            "A perfect spot to soak up the sun while the leaves wave hello.",
        ),
    ),
    "bamboo": (
        LocalizedText("望舒竹月阁", "Moonlit Bamboo Pavilion"),
        LocalizedText("竹影掠过纸灯，远山浮在云海上。", "Bamboo brushes the paper lanterns above a sea of clouds."),
    ),
    "harbor": (
        LocalizedText("海灯港湾阁楼", "Lantern Harbor Loft"),
        LocalizedText("倚着朱栏，看灯船驶过粼粼金波。", "Watch the boats slip across ripples of gold."),
    ),
    "snow_lodge": (
        LocalizedText("雪夜暖阁茶寮", "Hearthside Tea Lodge"),
        LocalizedText("松林落雪，炉火烧得正暖。", "Snow on the pines, a fire and a pot of tea."),
    ),
}


@dataclass(frozen=True)
class AchievementSpec:
    name: LocalizedText
    description: LocalizedText
    reward: int


ACHIEVEMENTS = {
    "first_feed": AchievementSpec(
        LocalizedText("第一次投喂", "First Snack"),
        LocalizedText("给小胡桃投喂一次。", "Give Little Hu Tao her first snack."),
        20,
    ),
    "intimacy_50": AchievementSpec(
        LocalizedText("亲密度到 50", "Bond Reaches 50"),
        LocalizedText(
            "和小胡桃的亲密度达到 50。", "Reach a bond of 50 with Little Hu Tao."
        ),
        50,
    ),
    "streak_3": AchievementSpec(
        LocalizedText("连续签到 3 天", "Three-Day Streak"),
        LocalizedText("连续三天来找小胡桃。", "Check in three days in a row."),
        60,
    ),
}


@dataclass(frozen=True)
class EventOption:
    label: LocalizedText
    result: LocalizedText
    changes: dict[str, int]


@dataclass(frozen=True)
class EventSpec:
    title: LocalizedText
    description: LocalizedText
    choices: dict[str, EventOption]


EVENTS = {
    "snack": EventSpec(
        LocalizedText("消失的零食", "The Missing Snack"),
        LocalizedText(
            "小胡桃嘴角还沾着饼干屑，却指着窗外说是小鸟干的。",
            "Little Hu Tao points out the window and blames a bird. The cookie crumbs on her face suggest otherwise.",
        ),
        {
            "share": EventOption(
                LocalizedText("再分给她一块", "Share another cookie"),
                LocalizedText(
                    "小胡桃把最大的一块掰给了你。",
                    "Little Hu Tao broke off the biggest piece for you.",
                ),
                {"hunger": 10, "intimacy": 4},
            ),
            "tease": EventOption(
                LocalizedText("请大侦探来破案", "Call in a detective"),
                LocalizedText(
                    "小胡桃摸着不存在的胡子，笑得直不起腰。",
                    "Little Hu Tao stroked an imaginary mustache and doubled over laughing.",
                ),
                {"mood": 10},
            ),
        },
    ),
    "joke": EventSpec(
        LocalizedText("小胡桃的冷笑话", "Little Hu Tao's Terrible Joke"),
        LocalizedText(
            "小胡桃问你，木鱼敲了半天，怎么一滴水也没掉下来？",
            "Little Hu Tao asks, “Why did the lantern do so well in school? It was very bright!”",
        ),
        {
            "laugh": EventOption(
                LocalizedText("当场笑出声", "Laugh out loud"),
                LocalizedText(
                    "你俩笑得像两只叽叽喳喳的小雀。",
                    "You both laughed like a pair of chirping sparrows.",
                ),
                {"mood": 12, "intimacy": 2},
            ),
            "answer": EventOption(
                LocalizedText("也讲一个冷笑话", "Tell a terrible joke of your own"),
                LocalizedText(
                    "她认真记下了你的笑话，打算明天讲给花盆听。",
                    "She wrote down your joke so she could tell it to the flowerpot tomorrow.",
                ),
                {"intimacy": 7},
            ),
        },
    ),
    "lantern": EventSpec(
        LocalizedText("迷路的小灯笼", "The Lost Lantern"),
        LocalizedText(
            "一盏纸灯笼挂在窗边，尾巴上还系着一只小纸蝶。",
            "A paper lantern hangs by the window with a tiny paper butterfly tied to its tail.",
        ),
        {
            "hang": EventOption(
                LocalizedText("挂到房梁上", "Hang it from a beam"),
                LocalizedText(
                    "你们一起给灯笼找了个最亮的位置。",
                    "Together you found the brightest spot for the lantern.",
                ),
                {"mood": 8, "intimacy": 4},
            ),
            "wish": EventOption(
                LocalizedText("闭上眼许个愿", "Close your eyes and make a wish"),
                LocalizedText(
                    "许完愿后，小胡桃偷偷在你口袋里放了一枚金币。",
                    "After you made your wish, Little Hu Tao slipped a coin into your pocket.",
                ),
                {"energy": 10, "coins": 10},
            ),
        },
    ),
}


def paired(path, index):
    return LocalizedText(lookup("zh", path, index), lookup("en", path, index))


for index, (code, coins) in enumerate(
    (
        ("first_outing", 30),
        ("ghost3", 50),
        ("harvest10", 40),
        ("cook5", 50),
        ("work3", 80),
        ("photo10", 30),
        ("story5", 100),
        ("wardrobe4", 120),
        ("bond100", 150),
    )
):
    ACHIEVEMENTS[code] = AchievementSpec(
        paired("common2.awards", 2 * index),
        paired("common2.awards", 2 * index + 1),
        coins,
    )

ACHIEVEMENTS["harbor_lights"] = AchievementSpec(
    LocalizedText("第零盏灯", "Lantern Zero"),
    LocalizedText("读到《海灯节的约定》的真结局。", "Reach the true ending of A Lantern Rite Promise."),
    60,
)

ACHIEVEMENTS["seven_curios"] = AchievementSpec(
    LocalizedText("七宝盈架", "Seven Wonders"),
    LocalizedText("收藏任意七件奇物。", "Collect seven curios."),
    35,
)

ACHIEVEMENTS["fourteen_curios"] = AchievementSpec(
    LocalizedText("十四珍藏", "Fourteen Treasures"),
    LocalizedText("收藏全部十四件奇物。", "Collect all fourteen curios."), 50,
)
ACHIEVEMENTS["armory_master"] = AchievementSpec(
    LocalizedText("往生堂剑阁主", "Master of the Armory"),
    LocalizedText("集齐十四件奇物，累计养护七天。", "Collect all fourteen and polish on seven different days."), 45,
)

for code, seal in SEALS.items():
    ACHIEVEMENTS[code] = AchievementSpec(
        LocalizedText(*seal.name), LocalizedText(*seal.goal), seal.reward
    )

for index, season in enumerate(("spring", "summer", "autumn", "winter")):
    start = index * 6
    EVENTS["season_" + season] = EventSpec(
        paired("common2.seasonEvents", start),
        paired("common2.seasonEvents", start + 1),
        {
            "share": EventOption(
                paired("common2.seasonEvents", start + 2),
                paired("common2.seasonEvents", start + 4),
                {"intimacy": 3},
            ),
            "watch": EventOption(
                paired("common2.seasonEvents", start + 3),
                paired("common2.seasonEvents", start + 5),
                {"mood": 6},
            ),
        },
    )


COOLDOWNS = {"feed": 15, "pet": 10, "play": 20, "rest": 25, "chat": 3}

ACTION_LINES = {
    "feed": (
        LocalizedText(
            "啊呜！这一口给你留……嘿嘿，下次一定。",
            "Nom! I'll save you a bite… heehee, next time for sure.",
        ),
        LocalizedText(
            "这点心好吃得值得编进我的诗里！",
            "This snack is so good it deserves its own poem!",
        ),
        LocalizedText(
            "机密消息：袖子里的备用饼干快吃完啦。",
            "Top secret: my emergency sleeve cookies are nearly gone.",
        ),
    ),
    "pet": (
        LocalizedText(
            "轻一点嘛！头发乱了可要你帮忙梳。",
            "Gently! If you mess up my hair, you're helping me fix it.",
        ),
        LocalizedText(
            "你摸一下，我给你攒一个好梦。",
            "One head pat and I'll save a nice dream for you.",
        ),
        LocalizedText(
            "再摸一下就要收费咯！一颗糖就好。",
            "Next pat costs extra! One piece of candy will do.",
        ),
    ),
    "play": (
        LocalizedText(
            "再来一局，这次我绝对不偷偷换规则！",
            "One more round! I definitely won't change the rules this time.",
        ),
        LocalizedText(
            "哈哈，跟你玩最热闹啦！", "Ha! Games are liveliest when you're here."
        ),
        LocalizedText(
            "下次带上灯笼，影子也能参加比赛。",
            "Bring a lantern next time so our shadows can play too.",
        ),
    ),
    "rest": (
        LocalizedText(
            "嘘……等我和枕头悄悄说两句话。",
            "Shh… I have a little secret to tell my pillow.",
        ),
        LocalizedText(
            "休息完啦，连我的发梢都有精神！",
            "All rested! Even the tips of my hair feel awake.",
        ),
        LocalizedText(
            "梦见一千枚金币！可惜醒了只剩下一个枕头。",
            "I dreamed of a thousand coins! I woke up with one pillow.",
        ),
    ),
}
