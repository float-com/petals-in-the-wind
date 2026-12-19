"""Continue only the last exchange in this save. No profile of past topics."""
import re
from typing import Literal

from .chat_lines import LINE_PAIRS
from .chat_tales import VIGNETTES

Cue = Literal["follow", "choose", "quiet"]
POSITIONS = {
    text: (topic, index)
    for topic, pairs in LINE_PAIRS.items()
    for index, pair in enumerate(pairs)
    for text in pair
}
FOLLOW_UP = re.compile(
    r"然后(?:呢|哪|怎样|怎么样|发生了什么)?|后来(?:呢|怎样了|怎么样了)?|为什么(?:呢|呀)?|再后来呢?|"
    r"接下来呢?|再讲(?:讲|一个|一点|点)?|接着(?:讲|说|聊)(?:吧|呀)?|还有呢?|"
    r"继续(?:讲|说|聊)?(?:吧|呢|呀)?|再说(?:说|点|一个)|我想听|讲下去|说下去|真的吗|你呢|"
    r"and you|(?:and )?(?:then|what next|what happened(?: next| then)?|why|more|what else|after that)|"
    r"(?:please )?(?:go on|carry on|keep going|keep talking|tell me more|continue|one more|another one)"
    r"(?: please)?|really|how so|what about you|how about you|i m listening"
)


def is_follow_up(normalized: str) -> bool:
    # Only whole questions continue a conversation. “Why is it raining?” starts
    # a weather question even if the preceding message was about the harbor.
    value = re.sub(r"[^a-z0-9一-鿿]+", " ", normalized).strip()
    return FOLLOW_UP.fullmatch(value) is not None


def cue_for(line: str) -> Cue:
    key, index = POSITIONS.get(line, ("", 0))
    if key in {"goodnight", "parting", "comfort", "anger", "setback", "homesick"}:
        return "quiet"
    if key in VIGNETTES:
        if index % 4 < 3:
            return "follow"
        if key in {"late_work", "awake"}:
            return "quiet"
    return "choose"


def passage(topic: str, lines: tuple[str, ...], replies: list[str], continuing: bool) -> list[str]:
    """Start with an opening line. Keep the same position across translations."""
    if topic not in VIGNETTES:
        return list(lines)
    previous, index = POSITIONS.get(replies[0], (None, 0)) if replies else (None, 0)
    if continuing and topic == previous and index % 4 != 3:
        return [lines[index + 1]]
    for text in replies:
        key, index = POSITIONS.get(text, (None, 0))
        if key == topic:
            return [lines[4 if index < 4 else 0]]
    return [lines[0], lines[4]]
