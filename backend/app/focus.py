"""One server-timed study session per save, guarded by the player lock."""

from datetime import UTC, datetime, timedelta
from math import ceil
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from .secret_awards import STUDY_NOTE
from .v2progress import award
from .db import Base, SessionLocal
from .game import load_game, snapshot
from .game_clock import local_date, utc
from .game_text import say
from .i18n import RequestLocale
from .life_records import participate
from .rewards import change_stats, gain_experience, record_activity

router = APIRouter(prefix="/api/focus", tags=["study"])
DURATION = 25 * 60
LIMIT = 3


class Study(Base):
    __tablename__ = "study_sessions"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    token: Mapped[str] = mapped_column(String(36))
    revision: Mapped[int] = mapped_column(default=0)
    state: Mapped[str] = mapped_column(String(10))
    deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    remaining: Mapped[int]
    reward_day: Mapped[str] = mapped_column(String(10), default="")
    rewards: Mapped[int] = mapped_column(default=0)
    rewarded: Mapped[bool] = mapped_column(default=False)


class Command(BaseModel, extra="forbid"):
    action: Literal["pause", "resume", "finish", "stop"]
    token: UUID
    revision: int = Field(ge=0, le=2**31 - 1, strict=True)


def seconds_left(study, now):
    if study.state == "running":
        return max(0, ceil((utc(study.deadline) - now).total_seconds()))
    return study.remaining


def view(study, now):
    return {
        "token": study.token,
        "revision": study.revision,
        "remaining": seconds_left(study, now),
        "state": study.state,
        "rewarded": study.rewarded,
        "rewards_left": LIMIT - (study.rewards if study.reward_day == local_date(now).isoformat() else 0),
    }


@router.post("/start")
def start():
    with SessionLocal.begin() as session:
        player = load_game(session)
        now = datetime.now(UTC)
        study = session.get(Study, player.user_id)
        if not study:
            study = Study(user_id=player.user_id)
            session.add(study)
        if study.state not in ("running", "paused"):
            study.token = str(uuid4())
            study.revision = 0
            study.state = "running"
            study.deadline = now + timedelta(seconds=DURATION)
            study.remaining = DURATION
            study.rewarded = False
            session.flush()
        return view(study, now)


@router.post("/control")
def control(body: Command, locale: RequestLocale):
    with SessionLocal.begin() as session:
        player = load_game(session)
        now = datetime.now(UTC)
        study = session.get(Study, player.user_id)
        if not study or study.token != str(body.token):
            raise HTTPException(409, say(locale, "自习场次已更换，请重新打开。", "This session has changed. Reopen study mode."))
        # An old tab or a retry receives the latest state without repeating a transition.
        if study.revision == body.revision and study.state in ("running", "paused"):
            remaining = seconds_left(study, now)
            if body.action == "stop":
                study.state = "stopped"
                study.remaining = 0
            elif body.action == "pause" and study.state == "running" and remaining:
                study.remaining = remaining
                study.state = "paused"
            elif body.action == "resume" and study.state == "paused":
                study.deadline = now + timedelta(seconds=remaining)
                study.state = "running"
            elif body.action == "finish" and study.state == "running" and not remaining:
                study.state = "finished"
                study.remaining = 0
                day = local_date(now).isoformat()
                if study.reward_day != day:
                    study.reward_day, study.rewards = day, 0
                if study.rewards < LIMIT:
                    study.rewards += 1
                    study.rewarded = True
                    change_stats(player, {"mood": 3})
                    gain_experience(player, 5)
                    record_activity(session, player, STUDY_NOTE)
                    if study.rewards == LIMIT:
                        award(session, player, "study_trio", locale)
                    participate(session, player.user_id, "care", now)
            else:
                return view(study, now)
            study.revision += 1
        result = view(study, now)
        if study.state == "finished":
            result["character"] = snapshot(session, player, locale=locale)
        return result
