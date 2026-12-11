import asyncio
import logging
import re
from datetime import datetime
from random import choice, uniform
from typing import Annotated

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from starlette.concurrency import run_in_threadpool

from .chat_lines import CHAT_LINES
from .db import SessionLocal
from .game import begin_chat, finish_chat, load_game
from .i18n import Locale, RequestLocale
from .life_text import memory_reply
from .models import Character, Chat
from .schemas import CharacterView

router = APIRouter(prefix="/api/chat", tags=["chat"])
logger = logging.getLogger(__name__)
RECENT_REPLY_LIMIT = 10

# Match named stories before places, then everyday intents. A question about
# Big G playing on Wuwang Hill is about the friends, not the hill or a game.
KEYWORDS = {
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
    "goodnight": (
        ("goodnight", "good night", "sweet dreams", "nighty night", "sleep well"),
        ("晚安", "睡个好觉", "做个好梦"),
    ),
    "joke": (
        ("joke", "jokes", "pun", "puns", "make me laugh"),
        ("笑话", "讲个梗", "逗我笑"),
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
        ),
        ("天气", "下雨", "下雪", "打雷", "晴天", "阴天", "刮风"),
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
        ),
        ("怎么样", "感觉如何", "状态", "心情", "还好吗", "今天过得"),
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
        ("投喂", "喂你", "给你吃", "给你带", "请你吃"),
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
        ),
        ("摸头", "摸摸", "揉揉头", "摸你的头", "摸一下头"),
    ),
    "hungry": (
        ("hungry", "starving", "snack", "snacks", "hunger"),
        ("饿", "肚子叫", "零食", "想吃"),
    ),
    "tired": (
        ("tired", "exhausted", "sleepy", "nap", "need rest", "take a break"),
        ("累", "困", "疲惫", "想睡", "休息"),
    ),
    "comfort": (
        (
            "sad",
            "upset",
            "lonely",
            "having a bad day",
            "feel down",
            "crying",
            "heartbroken",
            "worried",
        ),
        ("难过", "不开心", "想哭", "伤心", "孤单", "担心", "焦虑"),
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
            "you re adorable",
            "i adore you",
        ),
        ("喜欢你", "爱你", "想你", "抱抱", "你好可爱"),
    ),
    "happy": (
        ("happy", "excited", "great news", "good news", "celebrate", "i m glad", "yay"),
        ("开心", "高兴", "快乐", "好消息", "太棒", "好耶"),
    ),
    "play": (
        ("play", "playing", "game", "games", "hide and seek", "let s play", "hang out"),
        ("玩耍", "玩游戏", "一起玩", "来玩", "捉迷藏", "玩"),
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
        ),
        ("你好", "哈喽", "嗨", "早上好", "下午好", "晚上好", "早安", "在吗"),
    ),
}
HAN = re.compile(r"[㐀-䶿一-鿿\U00020000-\U000323AF]")
ENGLISH_WORD = re.compile(r"[0-9]*[a-z]+")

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


class ChatInput(BaseModel):
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
    ]


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime


class ChatReply(BaseModel):
    text: str
    id: int
    created_at: datetime
    character: CharacterView


def reply_locale(message: str, fallback: Locale) -> Locale:
    english_words = [
        word
        for word in ENGLISH_WORD.findall(message.casefold())
        if word not in {"hu", "tao"}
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
    clue = message.casefold().strip(" \t\r\n.!?…。，！？‘’“”「」《》")
    if clue in STANDALONE_CLUES:
        return STANDALONE_CLUES[clue]
    english_words = " " + " ".join(ENGLISH_WORD.findall(message.casefold())) + " "
    for category, (english, chinese) in KEYWORDS.items():
        if any(f" {term} " in english_words for term in english) or any(
            term in message for term in chinese
        ):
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
    message: str, character: Character, recent_replies: list[str], locale: Locale
) -> str:
    lines = CHAT_LINES[reply_locale(message, locale)]
    groups = eligible_categories(categorize_message(message), character)
    eligible = [line for group in groups for line in lines[group]]
    recent = tuple(dict.fromkeys(recent_replies[:RECENT_REPLY_LIMIT]))
    unseen = [line for line in eligible if line not in recent]
    if unseen:
        return choice(unseen)
    return next(line for line in reversed(recent) if line in eligible)


@router.get("/history", response_model=list[ChatMessage])
def history() -> list[ChatMessage]:
    with SessionLocal.begin() as session:
        character = load_game(session)
        messages = session.scalars(
            select(Chat).where(Chat.user_id == character.user_id).order_by(Chat.id)
        )
        return [ChatMessage.model_validate(message) for message in messages]


def reserve_chat(locale: Locale) -> None:
    with SessionLocal.begin() as session:
        begin_chat(session, load_game(session), locale)


def save_turn(message: str, locale: Locale) -> ChatReply:
    with SessionLocal.begin() as session:
        character = load_game(session)
        recent_replies = list(
            session.scalars(
                select(Chat.content)
                .where(Chat.user_id == character.user_id, Chat.role == "assistant")
                .order_by(Chat.id.desc())
                .limit(RECENT_REPLY_LIMIT)
            )
        )
        reply = memory_reply(
            session, character, message, reply_locale(message, locale), recent_replies
        ) or choose_reply(message, character, recent_replies, locale)
        user_message = Chat(user_id=character.user_id, role="user", content=message)
        answer = Chat(user_id=character.user_id, role="assistant", content=reply)
        session.add_all([user_message, answer])
        session.flush()
        state = finish_chat(session, character, locale)
        return ChatReply(
            text=reply, id=answer.id, created_at=answer.created_at, character=state
        )


@router.post("/send", response_model=ChatReply)
async def send_chat(body: ChatInput, locale: RequestLocale) -> ChatReply:
    try:
        await run_in_threadpool(reserve_chat, locale)
        await asyncio.sleep(uniform(0.3, 0.8))
        return await run_in_threadpool(save_turn, body.message, locale)
    except SQLAlchemyError as error:
        logger.exception("Could not complete chat turn")
        detail = (
            "这段聊天没能存下来，请再试一次。"
            if locale == "zh"
            else ("I couldn't save our chat. Could you try again?")
        )
        raise HTTPException(503, detail) from error
