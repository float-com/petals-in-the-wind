"""Server-owned decks. A client can see matches and the current turn only."""

from random import SystemRandom

from fastapi import HTTPException
from pydantic import BaseModel, Field

from .catalog import OUTFITS, LocalizedText
from .game_text import say
from .i18n import Locale
from .inventory import PRODUCTS

SECONDS = 90
MAX_FLIPS = 120
PAIRS = 6
TREATS = ("plum_cake", "milk_tea", "tanghulu")


class Flip(BaseModel, extra="forbid"):
    round_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    turn: int = Field(ge=0, lt=MAX_FLIPS, strict=True)
    index: int = Field(ge=0, lt=PAIRS * 2, strict=True)


class Face(BaseModel):
    code: str
    name: LocalizedText


class Board(BaseModel):
    cards: list[Face | None]
    turn: int
    matched: list[int]
    showing: list[int]
    finished: bool


def deal() -> dict:
    rng = SystemRandom()
    faces = rng.sample(list(OUTFITS), PAIRS - 2) + [rng.choice(TREATS), "wisp"]
    deck = faces * 2
    rng.shuffle(deck)
    return {"deck": deck, "flips": []}


def face(code: str) -> Face:
    if code == "wisp":
        name = LocalizedText("阿飘", "Wisp")
    elif code in TREATS:
        name = PRODUCTS[code].name
    else:
        name = OUTFITS[code].name
    return Face(code=code, name=name)


def board(details: dict) -> Board:
    deck, flips = details["deck"], details["flips"]
    matched = []
    for left, right in zip(flips[::2], flips[1::2]):
        if deck[left] == deck[right]:
            matched.extend([left, right])
    showing = flips[-1:] if len(flips) % 2 else flips[-2:]
    visible = set(matched + showing)
    return Board(
        cards=[face(code) if i in visible else None for i, code in enumerate(deck)],
        turn=len(flips),
        matched=matched,
        showing=showing,
        finished=len(matched) == len(deck) or len(flips) >= MAX_FLIPS,
    )


def flip(details: dict, request: Flip, locale: Locale) -> dict:
    flips = details["flips"]
    # Idempotent retry after an acknowledgement was lost. Never overwrite
    # a concurrent player's turn from another tab of the same save.
    if request.turn < len(flips) and flips[request.turn] == request.index:
        return details
    state = board(details)
    if request.turn != state.turn or state.finished:
        raise HTTPException(409, say(locale, "牌局已更新，请重新打开。", "The board changed. Reopen the game."))
    if request.index in state.matched or (state.turn % 2 and request.index == flips[-1]):
        raise HTTPException(409, say(locale, "这张牌已翻开，再选一张吧。", "That card is face up. Pick another."))
    return {**details, "flips": [*flips, request.index]}
