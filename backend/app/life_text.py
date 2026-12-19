"""Localized descriptions of facts, shared by the journal, room and local chat."""

from datetime import date, datetime, time
from random import choice

from sqlalchemy import select

from .catalog import OUTFITS
from .chapters import CHAPTERS
from .game_text import say
from .inventory import PRODUCTS
from .life_records import LifeMemory, LifeProfile, utc
from .models import Character
from .v2data import bundle
from .v2progress import ZONE, Progress

LETTER_TITLES = {
    "6a": ("石头的签名", "Signed in Stone"),
    "6b": ("猫差的工钱", "A Courier’s Fee"),
    "7a": ("歪星照路", "A Crooked Star"),
    "7b": ("袖珍的春天", "A Pocket of Spring"),
    "8a": ("一人半首", "Half a Poem Each"),
    "8b": ("逆流的小船", "A Boat Bound Home"),
    "6secret": ("两只石头猫", "Two Stone Cats"),
    "7secret": ("乾坤泰卦帽", "Harmony Hexagram Hat"),
    "8secret": ("渡过溪流的蝶", "Across the Water"),
    "9": ("第七十七封信", "The 77th Letter"),
}
STORY_TITLES = {
    "10a": ("顺着流光", "Following the Lights"),
    "10b": ("指向山下", "Pointing Downhill"),
    "11a": ("留一拍空白", "A Beat of Silence"),
    "11b": ("桥的回声", "Under the Arch"),
    "12a": ("折一只渡船", "A Folded Ferry"),
    "12b": ("一盏黑", "A Little Darkness"),
    "10secret": ("双面路牌", "The Two-Sided Sign"),
    "11secret": ("缺口铜铃", "The Chipped Bell"),
    "12secret": ("蓝布灯罩", "The Blue Lampshade"),
    "13": ("无妄坡的萤火", "Fireflies on Wuwang Hill"),
    "14a": ("留白的灯签", "A Blank Tag"),
    "14b": ("一百零一号", "Number 101"),
    "15a": ("满港齐鼓", "Drums on the Quay"),
    "15b": ("多出的一拍", "One Extra Beat"),
    "16a": ("水底的天", "A Sky in the Water"),
    "16b": ("桥头的星", "A Star on the Bridge"),
    "14secret": ("半枚潮汐印", "Half a Tide Seal"),
    "15secret": ("逆潮船桨", "The Countercurrent Oar"),
    "16secret": ("倒悬霄灯", "The Inverted Lantern"),
    "17": ("海灯节的约定", "A Lantern Rite Promise"),
}
MILESTONES = {
    "meet": ("初次相遇", "The day we met"),
    "bond50": ("亲密度初达 50", "Our first 50 bond"),
    "bond80": ("亲密度初达 80", "Our first 80 bond"),
}
PROMISES = {
    "cake": ("一人一半的梅花糕", "A plum cake shared in two"),
    "rain": ("并肩听雨", "Listening to the rain together"),
    "walk": ("在吃虎岩散步", "A stroll through Chihu Rock"),
    "poem": ("窗前对了一首诗", "Trading verses by the window"),
}


def label(kind, key, locale):
    pack = bundle(locale)
    if kind in ("outfit", "photo") and key in OUTFITS:
        return OUTFITS[key].name.in_locale(locale)
    if kind in ("food", "gift"):
        if kind == "gift" and key in ("red_snow", "red_ink", "snow_ink"):
            return pack["gardenUI"][key]
        if key == "basic":
            return say(locale, "普通点心", "Everyday snack")
        if key in PRODUCTS:
            return PRODUCTS[key].name.in_locale(locale)
    if kind == "cook":
        return pack["gardenUI"].get(key, key)
    if kind in ("outing", "encounter"):
        return pack["tripsUI"].get(key, key).split(" · ")[0]
    if kind == "letter" and key in LETTER_TITLES:
        return say(locale, *LETTER_TITLES[key])
    if kind == "story":
        if key in STORY_TITLES:
            return say(locale, *STORY_TITLES[key])
        if key in ("1", "2", "3"):
            return CHAPTERS[int(key)].title.in_locale(locale)
        if key in ("4a", "4b", "5a", "5b"):
            return pack["albumUI"]["names"][2 * (int(key[0]) - 4) + int(key[1] == "b")]
    if kind == "reply":
        return (
            say(locale, "今天有点忙", "A busy day")
            if key == "busy"
            else say(locale, "回来陪你啦", "Home to see you")
        )
    if kind == "milestone" and key in MILESTONES:
        return say(locale, *MILESTONES[key])
    if kind == "promise" and key in PROMISES:
        return say(locale, *PROMISES[key])
    return key


def memories_for(session, uid, locale):
    rows = session.scalars(select(LifeMemory).where(LifeMemory.user_id == uid))
    items = [
        {
            "kind": m.kind,
            "key": m.key,
            "label": label(m.kind, m.key, locale),
            "count": m.count,
            "first_at": utc(m.first_at),
            "last_at": utc(m.last_at),
        }
        for m in rows
    ]
    almanac = session.get(Progress, uid)
    if almanac:
        for key, value in almanac.milestones.items():
            if key in MILESTONES:
                at = utc(datetime.combine(date.fromisoformat(value), time.min, ZONE))
                items.append(
                    {
                        "kind": "milestone",
                        "key": key,
                        "label": label("milestone", key, locale),
                        "count": 1,
                        "first_at": at,
                        "last_at": at,
                    }
                )
    return sorted(
        items, key=lambda m: (m["last_at"], m["kind"], m["key"]), reverse=True
    )


# Respond to explicit questions using known facts only. No free text from a
# conversation is ever interpreted as a player's identity or saved preference.
TOPICS = {
    "gift": (
        "礼物",
        "送你的",
        "送过你",
        "送给你",
        "my gift",
        "first gift",
        "last gift",
        "gift i gave",
        "my present",
    ),
    "outfit": (
        "常穿",
        "换过的衣服",
        "哪套衣服",
        "favorite outfit",
        "favourite outfit",
        "worn most",
    ),
    "food": (
        "喂过",
        "喂你的",
        "常吃",
        "i fed you",
        "i feed you",
        "favorite snack",
        "favourite snack",
    ),
    "cook": ("做过什么", "做过的点心", "我做的", "i cooked", "i baked", "i made you"),
    "outing": (
        "一起去过",
        "一起散步",
        "上次散步",
        "上次去了",
        "our last walk",
        "our last outing",
        "we visited",
    ),
    "letter": ("第七十七封信", "第77封信", "回信里", "77th letter", "our letter"),
    "story": ("我们的故事", "我们读过", "our story", "story we read"),
    "photo": ("上次拍照", "上次拍的", "our photo", "last picture"),
    "meet": (
        "哪天认识",
        "哪天遇见",
        "认识多久",
        "哪天见面",
        "when did we meet",
        "first met",
    ),
}
MEMORY_LINES = {
    "gift": [
        (
            "你送我的「{x}」，我可记得清清楚楚。那天连阿飘都凑过来看了两眼！",
            "You gave me {x}. Even our little ghost had to come over for a peek!",
        ),
        (
            "「{x}」呀！再考我一次，我也能答出来。",
            "{x}! Quiz me again tomorrow and I’ll still know.",
        ),
    ],
    "outfit": [
        (
            "你给我换过「{x}」。要不要穿上它再拍张照？",
            "You picked {x} for me. Shall we wear it for a photo?",
        ),
        (
            "我记得「{x}」！给它配个什么动作好呢？",
            "I remember {x}! Which pose would look best with it?",
        ),
    ],
    "food": [
        (
            "你喂过我「{x}」。下一口让我猜猜？",
            "You fed me {x}. Can I guess what the next bite will be?",
        ),
        ("「{x}」！这个问题把我问馋了。", "{x}! Now your question’s made me hungry."),
    ],
    "cook": [
        (
            "你做过「{x}」呀，下次我帮你看火！",
            "You made {x}. I’ll watch the stove next time!",
        ),
        (
            "我还记得「{x}」的香味。阿飘可没少往厨房探头。",
            "I remember the smell of {x}. Our ghost kept peeking into the kitchen.",
        ),
    ],
    "outing": [
        (
            "我还记得咱们去过的地方，{x}。下回我带路！",
            "We went to {x}. Let me lead the way next time!",
        ),
        ("{x}！下回再去，我们带点什么好？", "{x}! What shall we take when we go back?"),
    ],
    "story": [
        (
            "「{x}」那一页，我替你折了个小角。",
            "I folded down a tiny corner of the page for “{x}.”",
        ),
        (
            "还想听「{x}」吗？我去搬两把椅子！",
            "Want to hear “{x}” again? I’ll get two chairs!",
        ),
    ],
    "letter": [
        (
            "「{x}」还在我们的信里。你要再读一遍吗？",
            "“{x}” is in our letter. Want to read it again?",
        ),
        ("提起那封信，我就想起「{x}」。", "That letter always brings back “{x}.”"),
    ],
    "photo": [
        (
            "拍照那回，我穿的是「{x}」，答对了吗？",
            "It was {x} in that photo. Did I get it right?",
        ),
        (
            "「{x}」！再来拍一张？这次我保证不眨眼。",
            "{x}! Another photo? This time I promise not to blink.",
        ),
    ],
}


def memory_reply(session, c: Character, message, locale, recent):
    value = message.casefold()
    profile = session.get(LifeProfile, c.user_id)
    if any(
        s in value
        for s in ("我叫什么", "我的名字", "我的昵称", "my name", "my nickname")
    ):
        if profile.nickname:
            return say(
                locale,
                f"我记着呢，{profile.nickname}！",
                f"Of course I remember, {profile.nickname}!",
            )
        return say(
            locale,
            "想让我怎么叫你？去回忆里写个称呼吧。",
            "What should I call you? Leave me a nickname in Memories.",
        )
    topic = next(
        (kind for kind, terms in TOPICS.items() if any(s in value for s in terms)), None
    )
    if topic is None:
        return None
    if topic == "meet":
        met = (
            c.created_at.astimezone(ZONE)
            if c.created_at.tzinfo
            else utc(c.created_at).astimezone(ZONE)
        )
        return say(
            locale,
            f"我记着呢，{met.year} 年 {met.month} 月 {met.day} 日！",
            f"I remember! We met on {met:%B} {met.day}, {met.year}.",
        )
    first = any(s in value for s in ("第一", "最早", "第一次", "first"))
    latest = any(s in value for s in ("上次", "最近", "最后", "last", "latest"))
    order = [LifeMemory.first_at] if first else [LifeMemory.last_at.desc()]
    if topic in ("food", "outfit", "cook") and not first and not latest:
        order.insert(0, LifeMemory.count.desc())
    query = select(LifeMemory).where(
        LifeMemory.user_id == c.user_id, LifeMemory.kind == topic
    )
    row = session.scalar(query.order_by(*order).limit(1))
    if not row:
        return say(
            locale,
            "我翻了翻回忆册，这一页还是空的。以后一起填上吧！",
            "That page in our scrapbook is still blank. Let’s fill it together someday!",
        )
    name = label(row.kind, row.key, locale)
    options = [say(locale, *pair).format(x=name) for pair in MEMORY_LINES[topic]]
    return choice([text for text in options if text not in recent] or options)
