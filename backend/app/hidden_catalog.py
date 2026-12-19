"""Collectible seals. Hints stay separate from names, goals and earned titles."""

from typing import NamedTuple


class Seal(NamedTuple):
    reward: int
    name: tuple[str, str]
    goal: tuple[str, str]
    hint: tuple[str, str]
    title: tuple[str, str]


SEALS = {
    "lantern_chain": Seal(
        40,
        ("花雨无隙", "Unbroken Rain"),
        ("任一首节拍灯笼全连。", "Hit every note in a Lantern Rhythm round."),
        ("灯穗从头到尾没停过。", "Keep every tassel dancing."),
        ("檐下掌拍人", "Keeper of the Beat"),
    ),
    "wisp_stack": Seal(
        50,
        ("小鬼登云", "Cloud Hopper"),
        ("幽幽合合成结算时达到 512。", "Collect a Wisp Merge round with a tile of 512 or higher."),
        ("小鬼头顶还缺一顶冠。", "A little ghost could use a crown."),
        ("阿飘领航员", "Wisp Navigator"),
    ),
    "golden_wisp": Seal(
        88,
        ("一灯满庭", "A Golden Garden"),
        ("在幽幽合合成里点亮 2048 并结算。", "Light 2048 in Wisp Merge and collect the round."),
        ("两只戴星星的小鬼，能照亮多远？", "How far can two starry Wisps shine?"),
        ("金梅守灯人", "Golden Plum Keeper"),
    ),
    "six_games": Seal(
        36,
        ("游园六帖", "Six Tickets"),
        ("六款小游戏各结算至少一局。", "Collect at least one round in each of the six games."),
        ("游戏摊上还有一张没盖章的票。", "Every game stall has a different stamp."),
        ("六艺游园客", "Arcade Rambler"),
    ),
    "pair_sleuth": Seal(
        35,
        ("一眼成双", "A Keen Pair"),
        ("20 次翻牌内配齐 6 对并结算。", "Find all six pairs in 20 flips or fewer and collect the round."),
        ("翻完六对牌，再数数动了几次手指。", "Count your flips as you find the six pairs."),
        ("翻牌小神探", "Pair Detective"),
    ),
    "snow_ink_gift": Seal(
        45,
        ("雪落砚边", "Snow on Ink"),
        ("送出雪白梅与金边墨梅扎成的花束。", "Give a bouquet of snow and gilt ink blossoms."),
        ("试试把雪色和墨色系在一起。", "Tie snow and ink with one ribbon."),
        ("雪墨花匠", "Snow and Ink Florist"),
    ),
    "three_bouquets": Seal(
        60,
        ("三色花信", "Three Ribbons"),
        ("送过全部三种双色梅花束。", "Give each of the three two-color bouquets."),
        ("花盒里有三种颜色，两两作伴。", "Pair the three colors in every way."),
        ("梅枝结缘人", "Ribbon Binder"),
    ),
    "three_books": Seal(
        80,
        ("三卷归来", "Three Last Pages"),
        ("读完三部外传的终幕。", "Finish the final act of all three side stories."),
        ("信笺、萤火、霄灯，都等你读到最后。", "Read the letter, fireflies and lanterns to the end."),
        ("三卷说书人", "Keeper of Three Tales"),
    ),
    "nine_secrets": Seal(
        66,
        ("画里九星", "Nine Hidden Stars"),
        ("找到三部外传中的全部九处画中彩蛋。", "Find all nine hidden details in the three side stories."),
        ("每卷前三幅画里都有悄悄话。", "Look closely at the first three paintings of each book."),
        ("画中寻星客", "Stargazer in Ink"),
    ),
    "study_trio": Seal(
        30,
        ("三盏茶凉", "Three Cups of Tea"),
        ("同一个游戏日完成三次 25 分钟自习。", "Finish three 25-minute study sessions in one game day."),
        ("今天，书桌上的茶已经换了几次？", "How often did you refill the teacup today?"),
        ("同桌小先生", "Desk Companion"),
    ),
    "three_portraits": Seal(
        30,
        ("一人三面", "A Change of Dress"),
        ("相册同时保留三种不同服饰的照片。", "Keep photos of three different outfits in the album at once."),
        ("给同一个人拍三张不一样的肖像。", "Three portraits, one sitter. Try the wardrobe."),
        ("小屋摄影师", "Cottage Portraitist"),
    ),
    "four_roads": Seal(
        40,
        ("四方邮戳", "Four Postmarks"),
        ("外出到过任意四个不同地点。", "Visit four different outing destinations."),
        ("明信片的四个角还可以盖邮戳。", "There’s room for a postmark in each corner."),
        ("四方带路人", "Postcard Guide"),
    ),
}


def number(code: str) -> str:
    return f"{tuple(SEALS).index(code) + 1:02d}"
