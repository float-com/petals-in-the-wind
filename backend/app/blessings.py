"""An invite-only branch. Only approved pairs of phrases appear in its feed."""

from datetime import datetime, time, timedelta
from math import ceil
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import DateTime, ForeignKey, Index, String, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .auth import invite_required
from .db import Base, SessionLocal
from .game import lock_player
from .game_clock import ZONE, as_local, clock
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_records import utc

router = APIRouter(prefix="/api/blessings", tags=["friends"])
DAILY_LIMIT = 3
COOLDOWN = timedelta(minutes=5)
DISPLAY_WINDOW = timedelta(days=7)
DISPLAY_LIMIT = 12

MOTIFS = {
    "plum": {"zh": "借一枝梅花，", "en": "With this plum blossom, "},
    "lamp": {"zh": "点一盏小灯，", "en": "By this little lantern, "},
    "rain": {"zh": "听一阵檐雨，", "en": "As rain taps the eaves, "},
    "tea": {"zh": "斟一杯热茶，", "en": "Over a cup of tea, "},
}
WISHES = {
    "peace": {"zh": "愿你来去平安。", "en": "may your travels be safe."},
    "smile": {"zh": "愿你今天笑弯了眼。", "en": "may your eyes crinkle with laughter today."},
    "dream": {"zh": "愿你今夜有个好梦。", "en": "may sweet dreams find you tonight."},
    "luck": {"zh": "愿你转角就遇见好运。", "en": "may good luck be just around the corner."},
}


class PlumBlessing(Base):
    __tablename__ = "plum_blessings"
    __table_args__ = (
        Index("ix_plum_blessings_user_created", "user_id", "created_at"),
        Index("ix_plum_blessings_created", "created_at"),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("player_invites.user_id", ondelete="CASCADE"), primary_key=True
    )
    request_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    motif: Mapped[str] = mapped_column(String(12))
    wish: Mapped[str] = mapped_column(String(12))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class BlessingInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    request_id: str = Field(min_length=32, max_length=32, pattern=r"^[0-9a-f]{32}$")
    motif: Literal["plum", "lamp", "rain", "tea"]
    wish: Literal["peace", "smile", "dream", "luck"]


def public_note(motif: str, wish: str) -> dict[str, str]:
    return {lang: MOTIFS[motif][lang] + WISHES[wish][lang] for lang in ("zh", "en")}


def friend(session: Session, locale: Locale) -> int:
    if not invite_required():
        raise HTTPException(
            403, say(locale, "梅枝寄语只在好友模式开放。", "The plum branch is for invited friends only.")
        )
    return lock_player(session)


def allowance(session: Session, uid: int, now: datetime) -> tuple[int, int]:
    midnight = utc(datetime.combine(as_local(now).date(), time.min, ZONE))
    # The cooldown crosses midnight even though the daily limit resets there.
    times = session.scalars(
        select(PlumBlessing.created_at).where(
            PlumBlessing.user_id == uid,
            PlumBlessing.created_at >= min(midnight, now - COOLDOWN),
        )
    )
    stamps = [utc(stamp) for stamp in times]
    left = DAILY_LIMIT - sum(stamp >= midnight for stamp in stamps)
    latest = max(stamps, default=now - COOLDOWN)
    seconds = ceil((latest + COOLDOWN - now).total_seconds())
    return max(0, left), max(0, seconds)


def board(session: Session, uid: int, now: datetime) -> dict:
    left, seconds = allowance(session, uid, now)
    rows = session.execute(
        select(PlumBlessing.motif, PlumBlessing.wish)
        .where(PlumBlessing.created_at > now - DISPLAY_WINDOW, PlumBlessing.created_at <= now)
        .order_by(PlumBlessing.created_at.desc(), PlumBlessing.request_id)
        .limit(DISPLAY_LIMIT)
    )
    return {
        "motifs": MOTIFS,
        "wishes": WISHES,
        "notes": [public_note(m, w) for m, w in rows if m in MOTIFS and w in WISHES],
        "remaining": left,
        "seconds": seconds,
    }


@router.get("")
def read_branch(locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = friend(session, locale)
        return board(session, uid, utc(clock()))


@router.post("")
def leave_blessing(body: BlessingInput, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = friend(session, locale)
        now = utc(clock())
        previous = session.get(PlumBlessing, (uid, body.request_id))
        if previous:
            if (previous.motif, previous.wish) != (body.motif, body.wish):
                raise HTTPException(409, say(
                    locale, "这张签已写过别的寄语。", "This slip already carries another wish."
                ))
            return board(session, uid, now)
        left, seconds = allowance(session, uid, now)
        if not left:
            raise HTTPException(429, say(
                locale, "今天的三张签已用完，明天再来吧。", "All three slips are used. Come back tomorrow."
            ))
        if seconds:
            raise HTTPException(429, say(
                locale, "两次寄语请间隔五分钟。", "Leave five minutes between wishes."
            ), headers={"Retry-After": str(seconds)})
        note = public_note(body.motif, body.wish)
        if len(note["zh"]) > 24 or len(note["en"]) > 80:
            raise HTTPException(422, say(locale, "寄语太长了。", "This wish is too long."))
        session.add(PlumBlessing(user_id=uid, created_at=now, **body.model_dump()))
        return board(session, uid, now)
