from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import game, secret_awards
from .schemas import CharacterView
from .db import SessionLocal
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import StoryEnding
from .v2data import bundle, note_key

router = APIRouter(prefix="/api/story", tags=["story"])
EPISODES = (6, 7, 8)
Route = Literal["a", "b"]


class LetterRequest(BaseModel):
    chapter: int = Field(strict=True, ge=6, le=9)
    action: Literal["a", "b", "secret", "finish"]

    @model_validator(mode="after")
    def check_epilogue(self) -> "LetterRequest":
        if (self.chapter == 9) != (self.action == "finish"):
            raise ValueError("Only the epilogue accepts finish")
        return self


class LetterState(BaseModel):
    unlocked: list[int]
    choices: dict[str, list[Route]]
    latest: dict[str, Route]
    secrets: list[int]
    finished: bool
    character: CharacterView | None = None


def _marks(session: Session, user_id: int):
    rows = session.scalars(
        select(StoryEnding).where(
            StoryEnding.user_id == user_id, StoryEnding.chapter.between(6, 9)
        )
    )
    return {(row.chapter, row.branch): row for row in rows}


def _view(marks: dict[tuple[int, str], StoryEnding]) -> LetterState:
    choices = {str(n): [b for b in ("a", "b") if (n, b) in marks] for n in EPISODES}
    unlocked = [6]
    for n in EPISODES:
        if not choices[str(n)]:
            break
        unlocked.append(n + 1)
    return LetterState(
        unlocked=unlocked,
        choices=choices,
        latest={
            str(n): b
            for n in EPISODES
            for b in ("a", "b")
            if (n, f"latest:{b}") in marks
        },
        secrets=[n for n in EPISODES if (n, "secret") in marks],
        finished=(9, "finish") in marks,
    )


@router.get("/letters")
def get_letters() -> LetterState:
    with SessionLocal.begin() as session:
        return _view(_marks(session, game.load_game(session).user_id))


@router.post("/letters")
def save_letter(body: LetterRequest, locale: RequestLocale) -> LetterState:
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        marks = _marks(session, character.user_id)
        state = _view(marks)
        n, action = body.chapter, body.action
        if n not in state.unlocked:
            raise HTTPException(409, bundle(locale)["albumUI"]["blocked"])

        def add(branch: str):
            row = StoryEnding(
                user_id=character.user_id,
                chapter=n,
                branch=branch,
                created_at=datetime.now(UTC),
            )
            session.add(row)
            marks[n, branch] = row

        if (n, action) not in marks:
            add(action)
            participate(session, character.user_id, "story")
            key = str(n) if action == "finish" else f"{n}{action}"
            remember(session, character.user_id, "letter", key)
        if action in ("a", "b"):
            # Keep both first-read dates intact when a replay changes the epilogue.
            previous = state.latest.get(str(n))
            if not previous:
                add(f"latest:{action}")
            elif previous != action:
                row = marks.pop((n, f"latest:{previous}"))
                row.branch = f"latest:{action}"
                marks[n, row.branch] = row
        if (action == "finish" and not state.finished) or (
            action in ("a", "b") and not state.choices[str(n)]
        ):
            game.record_activity(session, character, note_key(f"letterDiary.{n}"))
        result = _view(marks)
        if action in ("finish", "secret"):
            secret_awards.stories(session, character, locale)
            if session.info.get("v2_awards"):
                result.character = game.snapshot(session, character, locale=locale)
        return result
