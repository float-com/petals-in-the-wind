"""Stamps are earned from collection dates. Only the optional coin gift needs a receipt."""

from dataclasses import dataclass
from datetime import datetime

from .catalog import LocalizedText as Text
from .game_clock import as_local
from .i18n import Locale


@dataclass(frozen=True)
class Stamp:
    target: int
    name: Text
    line: Text


GIFTS = (10, 20, 40)
STAMPS = {
    "outfit": (
        Stamp(3, Text("红绳结", "Red Bow"), Text(
            "三套衣裳，三种好心情！来，我给你系个如意结。",
            "Three outfits for three good moods! Let me tie you a lucky bow.",
        )),
        Stamp(6, Text("流云袖", "Cloud Cuffs"), Text(
            "六套啦！我一甩袖子，连天上的云都跟着换了身衣裳。",
            "Six already! I flicked my sleeve and even the clouds changed outfits.",
        )),
        Stamp(12, Text("满庭锦", "Plum Brocade"), Text(
            "十二套都齐了！今后每月拍一张合照，刚好凑成一本年历。",
            "All twelve! A photo together in each outfit would make a whole calendar.",
        )),
    ),
    "food": (
        Stamp(2, Text("双甜", "Sweet Pair"), Text(
            "两样甜的都找到了！一人一半，咱俩就能吃到双份好滋味。",
            "Two treats! Split both down the middle and we each get a taste of everything.",
        )),
        Stamp(4, Text("茶时", "Tea Break"), Text(
            "第四味到啦！我泡了壶茶，快把你的杯子递过来。",
            "Four flavors found! I’ve brewed the tea. Pass me your cup.",
        )),
        Stamp(7, Text("七味宴", "Lucky Feast"), Text(
            "七味齐全，开席！阿飘负责报菜名，哎，它怎么先吃上了？",
            "All seven! Wisp gets to announce each course. Hey, who took the first bite?",
        )),
    ),
    "ghost": (
        Stamp(2, Text("小尾巴", "Little Tail"), Text(
            "瞧，阿飘长大啦！它绕着你转了两圈，说这叫谢谢。",
            "Wisp has grown! Two loops around you mean “thank you” in ghost talk.",
        )),
        Stamp(3, Text("追月", "Moon Chase"), Text(
            "阿飘会追月亮啦！这回它记得牵着咱们的影子一起跑。",
            "Wisp can chase the moon now! This time it took our shadows along.",
        )),
        Stamp(5, Text("衔梅", "Plum Courier"), Text(
            "五种模样都记下啦！它衔来的第一瓣梅花，悄悄夹在这一页。",
            "All five forms! I pressed the first petal Wisp brought us right here.",
        )),
    ),
    "encounter": (
        Stamp(2, Text("风车", "Pinwheel"), Text(
            "两段奇遇啦！风车转呀转，下一趟让它替咱们挑条路。",
            "Two encounters! Next time, let’s follow the breeze that spins this pinwheel.",
        )),
        Stamp(4, Text("远信", "Postcard"), Text(
            "四段故事刚好填满一张明信片，收件人就写明年的咱们吧！",
            "Four stories fill a postcard. Let’s mail it to ourselves a year from now!",
        )),
        Stamp(8, Text("四季图", "Four Seasons"), Text(
            "八段奇遇铺成了一幅四季图！你看，画里每条路都有两行脚印。",
            "Eight encounters make a map of all four seasons! Every path has two sets of footprints.",
        )),
    ),
}


def receipt(group: str, target: int) -> str:
    return f"collection.{group}.{target}"


def stamp_views(group: str, dates: list[datetime], receipts: dict, locale: Locale) -> list[dict]:
    # Historical dates make the same stamps available to returning players.
    ordered = sorted(as_local(value) for value in dates)
    return [
        {
            "name": stamp.name.in_locale(locale),
            "target": stamp.target,
            "coins": coins,
            "earned_at": ordered[stamp.target - 1] if len(ordered) >= stamp.target else None,
            "line": stamp.line.in_locale(locale) if len(ordered) >= stamp.target else None,
            "claimed_on": receipts.get(receipt(group, stamp.target)),
        }
        for stamp, coins in zip(STAMPS[group], GIFTS, strict=True)
    ]
