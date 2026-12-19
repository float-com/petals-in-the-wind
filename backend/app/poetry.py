"""Turn-based poetry and lantern riddles, with one bounded row per save."""

from time import time
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import JSON, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, SessionLocal
from .game import lock_player
from .game_text import say
from .i18n import RequestLocale
from .poem_text import RIDDLES, VERSES

router = APIRouter(prefix="/api/poetry", tags=["poetry"])
Kind = Literal["verse", "riddle"]
PAGES = {"verse": VERSES, "riddle": RIDDLES}
CATALOG = {page.id: page for pages in PAGES.values() for page in pages}


class PoetryBook(Base):
    __tablename__ = "poetry_books"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    progress: Mapped[dict] = mapped_column(JSON)


class Answer(BaseModel, extra="forbid"):
    kind: Kind
    turn: int = Field(strict=True, ge=0, le=2**31 - 1)
    choice: int = Field(strict=True, ge=0, le=2)


def question(kind: Kind, solved: int):
    pages = PAGES[kind]
    page = pages[(solved // 2) % len(pages)]
    clue = page.questions[solved % 2]
    # Rotate the options on later readings while keeping both languages and
    # retries in sync. Persist only the cursor, not copies of translated text.
    slot = (solved * 2 + solved // (2 * len(pages)) + int(kind == "riddle")) % 3
    return page, clue, slot


def challenge(kind: Kind, progress: dict):
    state = progress.get(kind, {})
    solved = state.get("solved", 0)
    page, clue, slot = question(kind, solved)
    choices = list(clue.distractors)
    choices.insert(slot, clue.answer)
    return {
        "turn": state.get("turn", 0), "part": solved % 2 + 1,
        "prompt": clue.prompt, "choices": choices,
        "hint": clue.hint if state.get("correct") is False else None,
        "first": page.questions[0].answer if solved % 2 else None,
    }


def book(progress: dict):
    return {
        "poems": [CATALOG[key].poem() for key in progress.get("unlocked", [])],
        "total": len(CATALOG),
        **{kind: challenge(kind, progress) for kind in PAGES},
    }


@router.get("")
def read_book():
    with SessionLocal.begin() as session:
        row = session.get(PoetryBook, lock_player(session))
        return book(row.progress if row else {})


@router.post("/answer")
def answer(payload: Answer, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = lock_player(session)
        row = session.get(PoetryBook, uid)
        if row is None:
            row = PoetryBook(user_id=uid, progress={})
            session.add(row)
        progress = row.progress
        state = progress.get(payload.kind, {})
        turn = state.get("turn", 0)
        if payload.turn != turn:
            # Lost acknowledgement: return the previous result without another
            # attempt. A conflicting or older turn must refresh its question.
            if payload.turn == turn - 1 and payload.choice == state["choice"]:
                return {**book(progress), "result": state["result"]}
            raise HTTPException(409, say(locale, "题目已更新，请重新打开。", "This question has changed. Reopen it."))

        now = time()
        recent = [stamp for stamp in progress.get("recent", []) if stamp > now - 60]
        if len(recent) >= 30:
            raise HTTPException(429, say(locale, "让我蘸点墨，稍后再答吧。", "Let me refill my ink. Try again shortly."))

        solved = state.get("solved", 0)
        page, _, slot = question(payload.kind, solved)
        correct = payload.choice == slot
        completed = page.id if correct and solved % 2 == 1 else None
        unlocked = progress.get("unlocked", [])
        added = completed is not None and completed not in unlocked
        result = {"correct": correct, "page": completed, "added": added}
        row.progress = {
            **progress,
            "recent": [*recent, now],
            "unlocked": [*unlocked, completed] if added else unlocked,
            payload.kind: {
                "turn": turn + 1, "solved": solved + int(correct),
                "choice": payload.choice, "correct": correct, "result": result,
            },
        }
        return {**book(row.progress), "result": result}
