import re

from .catalog import ACHIEVEMENTS, BACKGROUNDS, EVENTS, OUTFITS
from .chapters import CHAPTERS
from .i18n import Locale
from .inventory import PRODUCTS
from .v2data import render_note

DIARY_HEADER = re.compile(r"亲密度 ([0-9]+) · 等级 Lv\.([0-9]+)")
QUIET_DAY = "今天是安静的一天。"
DIARY_NOTES = {
    "玩了一局往生幽幽合合成": "Played a round of Wisp Merge",
    "奏完一曲檐下节拍灯笼": "Played Lanterns in Time under the eaves",
    "完成了一局梅花记忆翻翻乐": "Played Plum Blossom Pairs",
    "一起专注自习了二十五分钟": "Studied together for twenty-five minutes",
    "给小胡桃准备了点心": "Made a snack for Little Hu Tao",
    "摸了摸小胡桃的头": "Gave Little Hu Tao a head pat",
    "让小胡桃睡了个小觉": "Let Little Hu Tao take a nap",
    "和小胡桃聊了天": "Chatted with Little Hu Tao",
    "完成了一局抓小幽灵": "Finished a Ghost Catch round",
    "和小胡桃猜了一局拳": "Played a round of Rock Paper Scissors with Little Hu Tao",
    "完成了一局梅花收集": "Finished a Plum Blossom Pick round",
    **{
        option.result.zh.rstrip("。"): option.result.en.rstrip(".")
        for event in EVENTS.values()
        for option in event.choices.values()
    },
}
OUTFIT_NAMES = {
    "睡衣": "Pajamas",
    "哥特洛丽塔裙": "Gothic Lolita Dress",
    "机能风夹克": "Techwear Jacket",
    **{outfit.name.zh: outfit.name.en for outfit in OUTFITS.values()},
}
DIARY_TITLES = {
    "获得成就": (
        "Earned the “{name}” achievement",
        {spec.name.zh: spec.name.en for spec in ACHIEVEMENTS.values()},
    ),
    "解锁了": ("Unlocked {name}", OUTFIT_NAMES),
    "给小胡桃换上了": ("Dressed Little Hu Tao in {name}", OUTFIT_NAMES),
    "和小胡桃去了": (
        "Visited {name} with Little Hu Tao",
        {name.zh: name.en for name, _ in BACKGROUNDS.values()},
    ),
    "遇到了": (
        "Found a little surprise: {name}",
        {spec.title.zh: spec.title.en for spec in EVENTS.values()},
    ),
}


def say(locale: Locale, zh: str, en: str) -> str:
    return zh if locale == "zh" else en


def english_diary_note(note: str) -> str:
    note = note.rstrip("。")
    if note in DIARY_NOTES:
        return DIARY_NOTES[note]
    if match := re.fullmatch(r"签到拿到了 ([0-9]+) 枚金币", note):
        return f"Checked in and earned {int(match[1]):,} coins"
    if match := re.fullmatch(r"领了 ([0-9]+) 枚每日任务金币", note):
        return f"Claimed {int(match[1]):,} coins from a daily quest"
    if match := re.fullmatch(
        r"和小胡桃玩耍，获得 ([0-9]+) 枚金币(?:，升到了 Lv\.([0-9]+))?", note
    ):
        played = f"Played with Little Hu Tao, earned {int(match[1]):,} coins"
        return f"{played} and reached level {int(match[2]):,}" if match[2] else played
    if match := re.fullmatch(r"([^「]+)「(.+)」", note):
        prefix, name = match.groups()
        template = DIARY_TITLES.get(prefix)
        if template:
            sentence, names = template
            return sentence.format(name=names.get(name, name))
        if prefix == "读完了剧情":
            title = next(
                (
                    chapter.title.en
                    for chapter in CHAPTERS.values()
                    if chapter.title.zh == name
                ),
                name,
            )
            return f"Finished the chapter “{title}”"
        if prefix in {"给小胡桃喂了", "送给小胡桃"}:
            item = next(
                (
                    product.name.en
                    for product in PRODUCTS.values()
                    if product.name.zh == name
                ),
                name,
            )
            verb = "Fed" if prefix == "给小胡桃喂了" else "Gave"
            return f"{verb} Little Hu Tao {item}"
    return note


def localized_diary(content: str, notes: list[str], locale: Locale) -> str:
    if locale == "zh":
        if any(note.startswith("@v2/") for note in notes):
            parts = [
                render_note(note, locale) if note.startswith("@v2/") else note
                for note in notes
            ]
            return content.partition("\n")[0] + "\n" + "；".join(parts)
        return content
    header, _, body = content.partition("\n")
    match = DIARY_HEADER.fullmatch(header)
    if not match:
        return content
    translated_header = f"Bond {int(match[1]):,} · Level {int(match[2]):,}"
    if not notes and body and body != QUIET_DAY:
        notes = body.rstrip("。").split("；")
    activities = [
        render_note(note, locale)
        if note.startswith("@v2/")
        else english_diary_note(note)
        for note in notes
    ]
    text = " ".join(
        activity
        if activity.endswith((".", "!", "?", "。", "！", "？"))
        else f"{activity}."
        for activity in activities
    )
    return f"{translated_header}\n{text or 'It was a quiet day.'}"
