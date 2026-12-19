from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .chapters import CHAPTERS, Illustration, Speaker, StoryProgress, unlock_chapters
from .db import SessionLocal
from .game import gain_experience, load_game, record_activity, snapshot
from .game_text import say
from .i18n import RequestLocale
from .life_records import participate, remember
from .schemas import CharacterView

router = APIRouter(prefix="/api/story", tags=["story"])


class StoryLine(BaseModel):
    speaker: Speaker
    text: str


class ChapterView(BaseModel):
    chapter: int
    title: str
    required_intimacy: int
    unlocked: bool
    finished_at: datetime | None
    lines: list[StoryLine]
    illustration: Illustration


class StoryView(BaseModel):
    chapters: list[ChapterView]


class FinishStoryRequest(BaseModel):
    chapter: int = Field(strict=True, ge=1, le=3)


class FinishStoryView(BaseModel):
    coins_earned: int
    exp_earned: int
    character: CharacterView


@router.get("")
def get_story(locale: RequestLocale) -> StoryView:
    with SessionLocal.begin() as session:
        progress = unlock_chapters(session, load_game(session))
        chapters = []
        for number, spec in CHAPTERS.items():
            row = progress.get(number)
            unlocked = row is not None and row.unlocked
            chapters.append(
                ChapterView(
                    chapter=number,
                    title=spec.title.in_locale(locale),
                    required_intimacy=spec.required_intimacy,
                    unlocked=unlocked,
                    finished_at=row.finished_at if unlocked else None,
                    lines=[
                        StoryLine(speaker=speaker, text=text.in_locale(locale))
                        for speaker, text in spec.lines
                    ]
                    if unlocked
                    else [],
                    illustration=spec.illustration,
                )
            )
        return StoryView(chapters=chapters)


@router.post("/finish")
def finish_story(request: FinishStoryRequest, locale: RequestLocale) -> FinishStoryView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        progress = unlock_chapters(session, character).get(request.chapter)
        if progress is None or not progress.unlocked:
            raise HTTPException(
                409, say(locale, "这章还锁着呢。", "This chapter is still locked.")
            )
        if progress.finished_at is not None:
            return FinishStoryView(
                coins_earned=0,
                exp_earned=0,
                character=snapshot(session, character, locale=locale),
            )
        progress.finished_at = datetime.now(UTC)
        participate(session, character.user_id, "story", progress.finished_at)
        remember(
            session,
            character.user_id,
            "story",
            str(request.chapter),
            progress.finished_at,
        )
        character.coins += 50
        gain_experience(character, 5)
        spec = CHAPTERS[request.chapter]
        record_activity(session, character, f"读完了剧情「{spec.title.zh}」")
        message = say(locale, "这一章读完啦！", "You reached the end of this chapter!")
        return FinishStoryView(
            coins_earned=50,
            exp_earned=5,
            character=snapshot(session, character, locale=locale, message=message),
        )
