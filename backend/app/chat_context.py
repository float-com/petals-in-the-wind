"""Local conversation grounded in the current save. No chat text becomes a fact."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from .catalog import OUTFITS
from .game_text import say
from .i18n import Locale
from .inventory import PRODUCTS
from .life_records import LifeMemory, LifeProfile
from .life_text import label
from .models import Character
from .v2progress import calendar_day


WEATHER_LINES = {
    "sun": (
        ("今天是晴天。我把最暖的那块地板留给你了。", "It’s sunny today. I saved you the warmest patch of floor."),
        ("瞧，阳光把窗格印到我袖子上了！", "Look, the sunshine printed the window lattice on my sleeve!"),
    ),
    "cloud": (
        ("今天多云。刚才那朵像茶壶，壶嘴让风吹跑啦。", "Cloudy today. That one was a teapot until the wind stole its spout."),
        ("云把太阳藏起来了。要不要赌一颗梅子，看它从哪边探头？", "The sun’s hiding behind a cloud. Bet a plum on which side it’ll peek out?"),
    ),
    "rain": (
        ("外面下着雨呢。你听，屋檐上一滴，窗台上两滴。", "It’s raining. Listen, one drop on the eaves, two on the sill."),
        ("雨还在敲窗。我敲回去，你猜它听懂了吗？", "Rain’s tapping on the window. I tapped back. Think it understood?"),
    ),
    "snow": (
        ("下雪啦！快来看，第一串脚印会是谁的？", "It’s snowing! Come see who leaves the first footprints."),
        ("雪把屋顶盖成了白糖糕。可惜我的勺子够不着。", "Snow turned the roof into a sugar cake. My spoon won’t reach it!"),
    ),
    "petals": (
        ("窗外飘着花瓣。接到一片，就许一个小愿望。", "Petals are drifting past the window. Catch one and make a little wish."),
        ("花瓣落在窗台上，正好替我的诗点个句号。", "A petal landed on the sill. Just the full stop my poem needed."),
    ),
}

# Keep the milestone names in step with the scrapbook.
BONDS = (
    (("初次相遇", "Our First Hello"), ("第一片花瓣，我替咱们夹好了。", "I tucked our first petal between the pages.")),
    (("渐渐熟悉", "Familiar Footsteps"), ("这脚步声，隔着门我都认得。", "I know your steps through a closed door.")),
    (("老朋友", "Old Friends"), ("老位置留给你，茶也刚好。", "Your usual seat is free. The tea’s just right.")),
    (("心有灵犀", "In Tune"), ("我敲一下窗，你就知道该回几下啦。", "One tap on the window and you know the reply.")),
    (("灯火相伴", "A Light Left On"), ("灯下那封信，还想再读一遍吗？", "Shall we read that letter by lamplight again?")),
    (("梅下之约", "Under the Plum Tree"), ("下回带两张小凳，咱们去梅树下坐。", "Next time, let’s take two stools out under the plum tree.")),
    (("岁岁相逢", "Year After Year"), ("袖口藏不下的故事，就讲给你听。", "When a story won’t fit up my sleeve, I tell it to you.")),
    (("风中落梅", "Petals in the Wind"), ("终章写完了，明天咱们再添一页。", "The epilogue’s done. Let’s add another page tomorrow.")),
)


def recent_snack(session: Session, uid: int, locale: Locale) -> str | None:
    # A purchase or a finished recipe is not evidence of a feeding.
    key = session.scalar(
        select(LifeMemory.key)
        .where(LifeMemory.user_id == uid, LifeMemory.kind == "food")
        .order_by(LifeMemory.last_at.desc(), LifeMemory.key)
        .limit(1)
    )
    if key == "basic" or (key in PRODUCTS and PRODUCTS[key].item_type == "food"):
        return label("food", key, locale)
    return None


def scene_replies(session: Session, c: Character, topic: str, locale: Locale) -> list[str]:
    """Return alternatives for a direct question, or small talk on an open turn."""
    open_turn = topic in {"fallback", "greeting", "status"}
    replies = []
    if open_turn or topic in {"weather", "outfit"}:
        sky = WEATHER_LINES[calendar_day(session, c).weather]
        outfit = OUTFITS[c.outfit].name.in_locale(locale)
        if topic != "outfit":
            replies.extend(say(locale, *line) for line in sky)
        if topic != "weather":
            replies.append(say(
                locale,
                f"我穿的是「{outfit}」。猜猜看，哪边袖子里藏着花瓣？",
                f"I’m wearing {outfit}. Guess which sleeve has a petal tucked inside?",
            ))
        replies.append(say(
            locale,
            f"{sky[0][0]}今天这身「{outfit}」，在窗边拍一张怎么样？",
            f"{sky[0][1]} How about a window portrait in my {outfit}?",
        ))
    if open_turn or topic in {"last_snack", "hungry"}:
        snack = recent_snack(session, c.user_id, locale)
        if snack:
            replies.extend((
                say(locale, f"上次你喂我的「{snack}」，我还记得那一口呢。", f"I still remember the last treat you gave me, {snack}."),
                say(locale, f"「{snack}」！上回你喂我尝过了，这回换你先尝？", f"{snack}! You fed me some last time. Your turn to taste it first?"),
            ))
    if open_turn or topic == "bond":
        profile = session.get(LifeProfile, c.user_id)
        name, line = BONDS[profile.stage - 1]
        replies.extend((
            say(locale, f"咱们已经翻到「{name[0]}」啦。{line[0]}", f"We’ve reached “{name[1]}.” {line[1]}"),
            say(locale, f"「{name[0]}」，这是回忆册里咱们一起点亮的第 {profile.stage} 朵花。", f"“{name[1]}” is blossom number {profile.stage} in our scrapbook."),
        ))
    return replies
