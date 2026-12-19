import asyncio
import logging
import re
import unicodedata
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4
from random import choice, uniform
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, StrictBool, StringConstraints, computed_field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from . import chat_rag, deepseek
from .game_clock import local_date, utc
from .provider_http import Provider, sensitive
from .chat_context import scene_replies
from .chat_lines import CHAT_LINES
from .chat_tales import TOPICS
from .chat_threads import POSITIONS, Cue, cue_for, is_follow_up, passage
from .db import SessionLocal
from .game import begin_chat, finish_chat, load_game, lock_player
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_text import memory_reply
from .models import Character, Chat, ChatBudget
from .schemas import CharacterView

router = APIRouter(prefix="/api/chat", tags=["chat"])
logger = logging.getLogger(__name__)
RECENT_REPLY_LIMIT = 10

# Match named stories before places, then everyday intents. A question about
# Big G playing on Wuwang Hill is about the friends, not the hill or a game.
KEYWORDS = {
    "signpost": (
        ("two sided sign", "firefly sign", "fireflies on wuwang hill"),
        ("双面路牌", "萤火路牌", "无妄坡的萤火"),
    ),
    "bridge_bell": (("chipped bell", "third knock"), ("缺口铜铃", "桥洞里的第三声")),
    "blue_lamp": (("blue lampshade", "borrowing the dark"), ("蓝布灯罩", "借走一盏黑")),
    "friends": (
        ("big g", "meng", "perfect send off", "yet the butterfly flutters away"),
        ("狼哥", "老孟", "奈何蝶飞去", "引蝶之章"),
    ),
    "lions": (
        (
            "whiskers and mittens",
            "mittens and whiskers",
            "stone lions",
            "stone lion",
            "ministry of civil affairs",
        ),
        ("大咪", "二咪", "石狮子", "总务司门"),
    ),
    "hat": (
        (
            "harmony hexagram hat",
            "your hat",
            "hu tao s hat",
            "grandfather s hat",
            "grandpa s hat",
        ),
        ("乾坤泰卦帽", "你的帽子", "堂主的帽子", "爷爷的帽子", "帽檐"),
    ),
    "border": (
        (
            "wuwang hill",
            "at the border",
            "beyond the border",
            "cross the border",
            "your pyro vision",
            "get your vision",
        ),
        ("无妄坡", "在边界", "去边界", "越过边界", "你的神之眼", "得到神之眼"),
    ),
    "poetry": (
        ("fiddlesticks", "of common lives", "your poems", "your poetry"),
        ("璃月闲话", "柴米油盐", "你的诗", "你写的诗", "胡桃的诗"),
    ),
    "director": (
        ("77th director", "seventy seventh director", "wangsheng"),
        ("往生堂", "七十七代堂主", "77代堂主", "第几代堂主"),
    ),
    **TOPICS,
    "goodnight": (
        ("goodnight", "good night", "sweet dreams", "nighty night", "sleep well", "goodnite", "gn", "off to bed"),
        ("晚安", "睡个好觉", "做个好梦", "要睡啦", "先睡了", "睡觉去", "晚安安"),
    ),
    "joke": (
        ("joke", "jokes", "pun", "puns", "make me laugh", "something funny", "cheer me up"),
        ("笑话", "笑話", "讲个梗", "逗我笑", "讲个段子", "说个有趣", "逗逗我"),
    ),
    "outfit": (
        ("outfit", "wearing", "your clothes", "your dress", "dressed up", "wear today"),
        ("穿搭", "穿什么", "穿的什么", "穿哪", "穿了什么", "衣裳", "衣服", "今天这身", "打扮"),
    ),
    "bond": (
        ("our bond", "our friendship", "bond stage", "how close are we", "are we friends", "our milestone"),
        ("羁绊", "我们有多熟", "咱们有多熟", "咱们的关系", "我们的关系", "是朋友吗", "算朋友吗"),
    ),
    "last_snack": (
        ("last snack", "last treat", "last thing you ate", "eat last", "last ate", "just ate"),
        ("上次吃", "刚吃", "刚才吃", "最近吃", "今天吃什么", "上次的点心", "刚才的点心", "最近的点心"),
    ),
    "weather": (
        (
            "weather",
            "raining",
            "rainy",
            "sunny",
            "snowing",
            "snowy",
            "windy",
            "forecast",
            "rain",
            "snow",
            "thunder",
            "cloudy",
            "sunshine",
            "petals",
            "outside today",
        ),
        ("天气", "下雨", "下雪", "打雷", "晴天", "阴天", "刮风", "雨声", "飘雪", "多云", "窗外", "花瓣雨"),
    ),
    "comfort": (
        (
            "sad", "upset", "lonely", "having a bad day", "feel down", "feeling down",
            "crying", "heartbroken", "worried", "anxious", "overwhelmed", "stressed",
            "not happy", "not okay", "not ok", "rough day", "need a hug", "emo",
        ),
        (
            "难过", "不开心", "不高兴", "想哭", "伤心", "孤单", "担心", "焦虑", "心情不好",
            "心情差", "心情低落", "好烦", "压力大", "压力好大", "安慰", "孤独", "委屈", "好丧",
        ),
    ),
    "status": (
        (
            "how are you",
            "how are things",
            "how do you feel",
            "how are you feeling",
            "what s new",
            "status",
            "your mood",
            "how r u",
            "how are u",
            "how s it going",
            "what s up",
            "what are you doing",
            "whatcha doing",
        ),
        ("怎么样", "感觉如何", "状态", "心情", "还好吗", "今天过得", "你好吗", "在干嘛", "在忙啥", "在做什么", "近况"),
    ),
    "feed": (
        (
            "feed",
            "feeding",
            "have a cookie",
            "brought you",
            "treat for you",
            "here s a snack",
            "some food for you",
        ),
        ("投喂", "喂你", "给你吃", "给你带", "请你吃", "尝尝", "吃一口", "吃点吧"),
    ),
    "pet": (
        (
            "pet you",
            "head pat",
            "head pats",
            "headpat",
            "pat your head",
            "pat you",
            "pet",
            "pats",
            "pat pat",
            "headpats",
            "head rub",
            "rua",
        ),
        ("摸头", "摸摸", "揉揉头", "摸你的头", "摸一下头", "揉揉脑袋", "摸个头", "摸一摸"),
    ),
    "hungry": (
        ("hungry", "starving", "snack", "snacks", "hunger", "peckish", "something to eat", "grab a bite"),
        ("饿", "肚子叫", "零食", "想吃", "嘴馋", "点心", "肚子咕咕"),
    ),
    "tired": (
        ("tired", "exhausted", "sleepy", "nap", "need rest", "take a break", "worn out", "no energy", "burnt out"),
        ("累", "困", "疲惫", "想睡", "休息", "没精神", "没力气", "打盹", "歇一歇"),
    ),
    "affection": (
        (
            "love you",
            "like you",
            "miss you",
            "hug",
            "hugs",
            "you re cute",
            "you are cute",
            "you look cute",
            "you re adorable",
            "i adore you",
            "miss u",
            "love u",
            "cuddle",
        ),
        ("喜欢你", "爱你", "想你", "抱抱", "你好可爱", "贴贴", "抱一下", "想抱", "好想见你"),
    ),
    "happy": (
        ("happy", "excited", "great news", "good news", "celebrate", "i m glad", "yay"),
        ("开心", "高兴", "快乐", "好消息", "太棒", "好耶"),
    ),
    "play": (
        ("play", "playing", "game", "games", "hide and seek", "let s play", "hang out", "bored", "something fun"),
        ("玩耍", "玩游戏", "一起玩", "来玩", "捉迷藏", "玩", "无聊", "来一局", "猜拳", "翻翻乐"),
    ),
    "greeting": (
        (
            "hello",
            "hi",
            "hey",
            "good morning",
            "good afternoon",
            "good evening",
            "greetings",
            "hiya",
            "howdy",
            "gm",
            "i m back",
            "anyone there",
        ),
        ("你好", "哈喽", "嗨", "早上好", "下午好", "晚上好", "早安", "在吗", "在嘛", "早呀", "我回来啦", "我来了"),
    ),
}
HAN = re.compile(r"[㐀-䶿一-鿿\U00020000-\U000323AF]")
ENGLISH_WORD = re.compile(r"[0-9]*[a-z]+")
HAN_GAP = re.compile(r"(?<=[一-鿿])[\s·…~,.!?。、]+(?=[一-鿿])")


def _common_spellings() -> dict[str, str]:
    # Limit typo tolerance to specific whole words. General edit distance would
    # misread ordinary words such as “tried” (tired) and “train” (rain).
    variants = {"joek": "joke", "wheather": "weather", "headpatt": "headpat"}
    for word in ("hello", "goodnight", "hungry", "sleepy", "weather", "headpat",
                 "outfit", "friendship", "lonely", "anxious", "worried"):
        for i in range(1, len(word) - 1):
            variants[word[:i] + word[i + 1:]] = word
            variants[word[:i] + word[i + 1] + word[i] + word[i + 2:]] = word
    return variants


SPELLINGS = _common_spellings()


def _normalized(value: str) -> str:
    return HAN_GAP.sub("", unicodedata.normalize("NFKC", value).casefold())

# These names also occur in ordinary conversation. Accept them on their own,
# without treating every mention of a hat or a kitten's whiskers as a clue.
STANDALONE_CLUES = {
    "whiskers": "lions",
    "mittens": "lions",
    "总务司": "lions",
    "神之眼": "border",
    "pyro vision": "border",
    "the border": "border",
    "border": "border",
    "边界": "border",
    "帽子": "hat",
    "诗集": "poetry",
}


class ChatInput(BaseModel, extra="forbid"):
    prefer_ai: StrictBool = False
    request_id: UUID | None = None
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
    ]

    @field_validator("message")
    @classmethod
    def valid_text(cls, value: str) -> str:
        if "\0" in value or sensitive(value):
            raise ValueError("Invalid text")
        value.encode("utf-8")
        return value


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    engine: str | None = None
    emotion: deepseek.Emotion | None = None
    content: str
    created_at: datetime

    @computed_field
    @property
    def cue(self) -> Cue | None:
        return cue_for(self.content) if self.role == "assistant" else None


class ChatReply(BaseModel):
    engine: Literal["local", "deepseek"] = "local"
    emotion: deepseek.Emotion = "calm"
    text: str
    id: int
    sent_id: int
    cue: Cue
    created_at: datetime
    character: CharacterView


def reply_locale(message: str, fallback: Locale) -> Locale:
    message = _normalized(message)
    english_words = [
        word
        for word in ENGLISH_WORD.findall(message)
        if word not in {"hu", "tao", "hutao"}
    ]
    chinese_count = len(HAN.findall(message))
    if chinese_count and not english_words:
        return (
            "zh"
            if chinese_count > 1 or categorize_message(message) != "fallback"
            else fallback
        )
    if english_words and not chinese_count:
        return (
            "en"
            if (
                len(english_words) > 1
                or len(english_words[0]) > 2
                or categorize_message(message) != "fallback"
            )
            else fallback
        )
    if chinese_count > len(english_words) * 2:
        return "zh"
    if len(english_words) > chinese_count:
        return "en"
    return fallback


def categorize_message(message: str) -> str:
    message = _normalized(message)
    clue = message.strip(" \t\r\n.!?…。，！？‘’“”「」《》")
    if clue in STANDALONE_CLUES:
        return STANDALONE_CLUES[clue]
    words = [re.sub(r"([a-z])\1{2,}", r"\1", token) for token in ENGLISH_WORD.findall(message)]
    english_words = " " + " ".join(SPELLINGS.get(word, word) for word in words) + " "
    if re.search(r"(?:心情|好|有点|很|太)\s*down(?![a-z])", message):
        english_words += "feel down "
    for category, (english, chinese) in KEYWORDS.items():
        if any(f" {term} " in english_words for term in english) or any(
            term in message for term in chinese
        ):
            return category
    for category, marks in (("weather", "🌧❄☔☀"), ("tired", "😴💤"), ("comfort", "😢😭"),
                            ("affection", "🥰🤗❤"), ("hungry", "🍡🧁🥮")):
        if any(mark in message for mark in marks):
            return category
    return "fallback"


def eligible_categories(intent: str, character: Character) -> list[str]:
    if intent not in {"fallback", "greeting", "status"}:
        return [intent]
    if character.mood < 35:
        return ["comfort"]
    if character.hunger < 35:
        return ["hungry"]
    if character.energy < 30:
        return ["tired"]
    if intent == "status":
        return ["status"]
    categories = []
    if character.intimacy >= 70:
        categories.append("close")
    if character.level >= 4:
        categories.append("mischief")
    return categories or [intent]


def choose_reply(
    message: str, character: Character, recent_replies: list[str], locale: Locale,
    *, session: Session | None = None, last_topic: str | None = None,
) -> str:
    language = reply_locale(message, locale)
    lines = CHAT_LINES[language]
    continuing = is_follow_up(_normalized(message))
    if continuing:
        previous = recent_replies[0] if recent_replies else ""
        intent = POSITIONS.get(previous, (last_topic or "new_topic", 0))[0]
    else:
        intent = categorize_message(message)
    groups = eligible_categories(intent, character)
    eligible = [line for group in groups
                for line in passage(group, lines[group], recent_replies, continuing)]
    if session is not None and groups == [intent]:
        echoes = scene_replies(session, character, intent, language)
        if echoes:
            eligible = eligible + echoes if intent in {"greeting", "status", "hungry"} else echoes
    recent = tuple(dict.fromkeys(recent_replies[:RECENT_REPLY_LIMIT]))
    unseen = [line for line in eligible if line not in recent]
    if unseen:
        return choice(unseen)
    return next(line for line in reversed(recent) if line in eligible)


Cursor = Annotated[int | None, Query(ge=1, le=2_147_483_647)]


@router.get("/history", response_model=list[ChatMessage])
def history(locale: RequestLocale, before_id: Cursor = None, after_id: Cursor = None,
            limit: Annotated[int, Query(ge=1, le=80)] = 40) -> list[ChatMessage]:
    """Page in either direction on (user_id, id). Always return reading order."""
    if before_id is not None and after_id is not None:
        raise HTTPException(422, say(locale, "一次只能往一个方向翻页。", "Choose one direction at a time."))
    with SessionLocal.begin() as session:
        query = select(Chat).where(Chat.user_id == lock_player(session))
        if before_id is not None:
            query = query.where(Chat.id < before_id)
        if after_id is not None:
            query = query.where(Chat.id > after_id).order_by(Chat.id)
        else:
            query = query.order_by(Chat.id.desc())
        rows = [ChatMessage.model_validate(row) for row in session.scalars(query.limit(limit))]
        return rows if after_id is not None else rows[::-1]


@dataclass
class Reservation:
    token: str
    locale: Locale
    provider: Provider | None = None
    messages: list[dict] | None = None


def usage(row: ChatBudget | None) -> int:
    return row.used if row and row.day == local_date() else 0


@router.get("/engine")
def engine_status() -> dict:
    with SessionLocal.begin() as db:
        row = db.get(ChatBudget, lock_player(db))
        limit = deepseek.daily_limit()
        enabled = deepseek.configuration() is not None and limit > 0
        return {"available": enabled, "remaining": max(0, limit - usage(row)) if enabled else 0,
                "limit": limit if enabled else 0}


def reserve_chat(locale: Locale, body: ChatInput) -> Reservation:
    """Commit the daily slot before network I/O. Never hold a DB connection while waiting."""
    with SessionLocal.begin() as db:
        c = load_game(db)
        uid = c.user_id
        row = db.get(ChatBudget, uid)
        now = datetime.now(UTC)
        language = reply_locale(body.message, locale)
        ticket = Reservation((body.request_id or uuid4()).hex, language)
        if db.scalar(select(Chat.id).where(Chat.user_id == uid, Chat.client_ref == ticket.token)):
            raise HTTPException(409, say(locale, "这条消息已收到。", "Already received this message."))
        if row and row.expires and utc(row.expires) > now:
            raise HTTPException(429, say(locale, "上一句还在回复中。", "Still replying to the last message."))
        begin_chat(db, c, locale)
        if not row:
            row = ChatBudget(user_id=uid, day=local_date(now), used=0)
            db.add(row)
        if row.day != local_date(now):
            row.day, row.used = local_date(now), 0
        row.reservation, row.expires = ticket.token, now + timedelta(seconds=15)
        if body.prefer_ai and row.used < deepseek.daily_limit():
            provider = deepseek.configuration()
            if provider and deepseek.permitted(unicodedata.normalize("NFKC", body.message)):
                topic = eligible_categories(categorize_message(body.message), c)[0]
                try:
                    with db.begin_nested():
                        messages = chat_rag.assemble(db, c, language, body.message, topic)
                except (ValueError, TypeError, KeyError, IndexError, SQLAlchemyError):
                    return ticket
                row.used += 1
                ticket.provider = provider
                ticket.messages = messages
        return ticket


def local_emotion(message: str) -> deepseek.Emotion:
    return {"happy": "happy", "greeting": "happy", "goodnight": "sleepy", "comfort": "warm",
            "affection": "shy", "joke": "happy", "pet": "warm"}.get(categorize_message(message), "calm")


def save_turn(message: str, locale: Locale, ticket: Reservation | None = None,
              generated: deepseek.Reply | None = None) -> ChatReply:
    with SessionLocal.begin() as session:
        character = load_game(session)
        if ticket:
            row = session.get(ChatBudget, character.user_id)
            if not row or row.reservation != ticket.token:
                raise HTTPException(409, say(locale, "请重新打开聊天。", "Reopen chat to continue."))
            row.reservation, row.expires = None, None
        engine = "deepseek" if generated else "local"
        emotion = generated.emotion if generated else local_emotion(message)
        reply = generated.text if generated else local_reply(session, character, message, locale)
        user_message = Chat(user_id=character.user_id, role="user", content=message,
                            client_ref=ticket.token if ticket else None)
        answer = Chat(user_id=character.user_id, role="assistant", content=reply,
                      engine=engine, emotion=emotion)
        session.add_all([user_message, answer])
        session.flush()
        state = finish_chat(session, character, locale)
        return ChatReply(
            text=reply, id=answer.id, sent_id=user_message.id, engine=engine, emotion=emotion,
            cue=cue_for(reply), created_at=answer.created_at, character=state
        )


def local_reply(session: Session, character: Character, message: str, locale: Locale) -> str:
    recent = session.execute(
        select(Chat.role, Chat.content).where(Chat.user_id == character.user_id)
        .order_by(Chat.id.desc()).limit(2 * RECENT_REPLY_LIMIT)
    ).all()
    recent_replies = [text for role, text in recent if role == "assistant"]
    value = _normalized(message)
    # “今天穿哪套衣服” asks about the current look, unlike “常穿哪套衣服”.
    current_look = re.search(r"(?:今天|现在|此刻|这会儿)穿(?:的|着|的是)?哪套衣服", value)
    reply = None if current_look else memory_reply(
        session, character, value, reply_locale(value, locale), recent_replies
    )
    if reply is None:
        topic = None
        if is_follow_up(value) and recent_replies and recent_replies[0] not in POSITIONS:
            subject = next((text for role, text in recent
                            if role == "user" and not is_follow_up(_normalized(text))), "")
            topic = categorize_message(subject)
            if topic not in {"weather", "outfit", "last_snack", "bond"}:
                topic = None
        reply = choose_reply(value, character, recent_replies, locale, session=session, last_topic=topic)
    return reply


@router.post("/send", response_model=ChatReply)
async def send_chat(body: ChatInput, locale: RequestLocale) -> ChatReply:
    try:
        ticket = await run_in_threadpool(reserve_chat, locale, body)
        if ticket.provider and ticket.messages:
            generated = await deepseek.generate(ticket.provider, ticket.messages, ticket.locale)
        else:
            await asyncio.sleep(uniform(0.3, 0.8))
            generated = None
        return await run_in_threadpool(save_turn, body.message, locale, ticket, generated)
    except SQLAlchemyError as error:
        # Driver errors can include bound chat text. Keep the type, not the SQL or payload.
        logger.error("Could not complete chat turn (%s)", type(error).__name__)
        detail = (
            "这段聊天没能存下来，请再试一次。"
            if locale == "zh"
            else ("I couldn't save our chat. Could you try again?")
        )
        raise HTTPException(503, detail) from None
