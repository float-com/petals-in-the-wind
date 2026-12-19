"""Four-act books. A replay changes the trail, never the first-read record."""
from datetime import UTC, datetime
from typing import Literal, NamedTuple

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import game, secret_awards
from .db import SessionLocal
from .game_text import say
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import StoryEnding, StoryTrail
from .rewards import unlock_achievement
from .schemas import CharacterView
from .v2data import bundle, note_key

router = APIRouter(prefix="/api/story/books", tags=["story"])
Book = Literal["fireflies", "lanterns"]
Route = Literal["a", "b"]


class Edition(NamedTuple):
    first: int
    solution: str
    diary: str
    achievement: str | None = None

    @property
    def finale(self) -> int:
        return self.first + 3


BOOKS = {
    "fireflies": Edition(10, "bab", "fireflyDiary"),
    "lanterns": Edition(14, "aba", "lanternDiary", "harbor_lights"),
}


class Turn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    chapter: int = Field(strict=True, ge=10, le=17)
    action: Literal["a", "b", "secret", "finish"]
    revision: int = Field(strict=True, ge=0, le=2_147_483_647)


class Progress(BaseModel):
    revision: int
    unlocked: list[int]
    choices: dict[int, list[Route]]
    latest: dict[int, Route]
    secrets: list[int]
    ready: bool
    finished: bool
    true_ending: bool
    character: CharacterView | None = None


def read(session: Session, uid: int, book: Book):
    spec = BOOKS[book]
    trail = session.get(StoryTrail, (uid, book))
    marks = set(session.execute(select(StoryEnding.chapter, StoryEnding.branch).where(
        StoryEnding.user_id == uid, StoryEnding.chapter.between(spec.first, spec.finale)
    )).tuples())
    return spec, trail, marks


def progress(spec: Edition, trail: StoryTrail | None, marks: set) -> Progress:
    chapters = range(spec.first, spec.finale)
    route = trail.choices if trail else ""
    unlocked = [spec.first + i for i in range(len(route) + 1)]
    secrets = [n for n in chapters if (n, "secret") in marks]
    hidden = (spec.finale, "hidden") in marks
    return Progress(
        revision=trail.revision if trail else 0,
        unlocked=unlocked,
        choices={n: [b for b in ("a", "b") if (n, b) in marks] for n in chapters},
        latest={spec.first + i: branch for i, branch in enumerate(route)},
        secrets=secrets,
        ready=hidden or (len(secrets) == 3 and route == spec.solution),
        finished=(spec.finale, "finish") in marks,
        true_ending=hidden,
    )


@router.get("/{book}")
def get_book(book: Book) -> Progress:
    with SessionLocal.begin() as session:
        return progress(*read(session, game.lock_player(session), book))


@router.post("/{book}")
def save_turn(book: Book, body: Turn, locale: RequestLocale) -> Progress:
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        uid = character.user_id
        spec, trail, marks = read(session, uid, book)
        state = progress(spec, trail, marks)
        n, action = body.chapter, body.action
        if not spec.first <= n <= spec.finale or (action == "finish") != (n == spec.finale):
            raise HTTPException(422, say(locale, "这一幕没有这个选项。", "That option is not in this act."))
        if n not in state.unlocked:
            raise HTTPException(409, bundle(locale)["albumUI"]["blocked"])
        choosing = action in ("a", "b")
        hidden = action == "finish" and state.ready and not state.true_ending
        if (choosing and state.latest.get(n) == action) or (
            not choosing and (n, action) in marks and not hidden
        ):
            return state
        if state.revision != body.revision:
            raise HTTPException(409, say(locale, "书签有更新，请重选。", "The bookmark changed. Choose again."))
        now = datetime.now(UTC)
        day = game.local_date(now)
        if trail is None:
            trail = StoryTrail(user_id=uid, book=book, choices="", revision=0, day=day, changes=0)
            session.add(trail)
        if trail.day < day:
            trail.day, trail.changes = day, 0
        if choosing:
            if trail.changes >= 48:
                raise HTTPException(429, say(locale, "今天先读到这儿，明天再换路线吧。",
                                             "Try a different path tomorrow. You can still read this one."))
            offset = n - spec.first
            trail.choices = trail.choices[:offset] + action + trail.choices[offset + 1:]
            trail.changes += 1
        trail.revision += 1

        def mark(branch: str):
            session.add(StoryEnding(user_id=uid, chapter=n, branch=branch, created_at=now))
            marks.add((n, branch))

        if (n, action) not in marks:
            mark(action)
            participate(session, uid, "story", at=now)
            remember(session, uid, "story", str(n) + ("" if action == "finish" else action), at=now)
            if action == "finish" or (choosing and not state.choices[n]):
                game.record_activity(session, character, note_key(f"{spec.diary}.{n}"))
        if hidden:
            mark("hidden")
            game.record_activity(session, character, note_key(f"{spec.diary}.hidden"))
        result = progress(spec, trail, marks)
        if action in ("finish", "secret"):
            secret_awards.stories(session, character, locale)
        if hidden and spec.achievement:
            badge = unlock_achievement(session, character, spec.achievement, locale)
            if badge:
                result.character = game.snapshot(session, character, locale=locale, achievements=[badge])
        if result.character is None and session.info.get("v2_awards"):
            result.character = game.snapshot(session, character, locale=locale)
        return result
