from datetime import date as CalendarDate

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .db import SessionLocal
from .game import load_game, snapshot, update_diary
from .game_clock import local_date
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_records import participate
from .quest_rules import QUESTS, DailyQuest, quest_rows, track_quest
from .schemas import CharacterView

router = APIRouter(prefix="/api/quests", tags=["daily quests"])


class QuestView(BaseModel):
    code: str
    title: str
    goal: int
    progress: int
    completed: bool
    claimed: bool
    reward: int


class TodayQuests(BaseModel):
    date: CalendarDate
    quests: list[QuestView]


class ClaimQuest(BaseModel):
    code: str = Field(max_length=32)
    date: CalendarDate | None = None


class ClaimResult(BaseModel):
    character: CharacterView


def quest_view(row: DailyQuest, locale: Locale) -> QuestView:
    spec = QUESTS[row.quest_code]
    return QuestView(
        code=row.quest_code,
        title=spec.title.in_locale(locale),
        goal=spec.goal,
        progress=row.progress,
        completed=row.completed,
        claimed=row.claimed,
        reward=spec.reward,
    )


@router.get("/today")
def get_today(locale: RequestLocale) -> TodayQuests:
    with SessionLocal.begin() as session:
        character = load_game(session)
        day = local_date()
        rows = quest_rows(session, character.user_id, day)
        return TodayQuests(date=day, quests=[quest_view(row, locale) for row in rows])


@router.post("/claim")
def claim_quest(request: ClaimQuest, locale: RequestLocale) -> ClaimResult:
    with SessionLocal.begin() as session:
        character = load_game(session)
        day = local_date()
        if request.date is not None and request.date != day:
            raise HTTPException(
                409,
                say(
                    locale, "新一天的任务已经换啦。", "A new day of quests has started."
                ),
            )

        rows = quest_rows(session, character.user_id, day)
        row = next((row for row in rows if row.quest_code == request.code), None)
        if row is None:
            raise HTTPException(
                404,
                say(locale, "今天没有这个任务。", "This quest is not in today’s list."),
            )
        if not row.completed:
            raise HTTPException(
                409,
                say(
                    locale,
                    "先做完这个任务再来领取吧。",
                    "Finish this quest to claim its reward.",
                ),
            )
        if row.claimed:
            raise HTTPException(
                409,
                say(
                    locale,
                    "这份任务奖励已经领过啦。",
                    "You’ve already claimed this quest reward.",
                ),
            )

        row.claimed = True
        reward = QUESTS[row.quest_code].reward
        character.coins += reward
        participate(session, character.user_id)
        update_diary(session, character, day, f"领了 {reward} 枚每日任务金币")
        message = say(
            locale,
            f"任务完成！这 {reward} 枚金币归你啦。",
            f"Quest complete! These {reward:,} coins are yours.",
        )
        return ClaimResult(
            character=snapshot(session, character, locale=locale, message=message)
        )
