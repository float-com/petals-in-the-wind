"""One open promise per player. Call only inside a locked life transaction."""

from datetime import datetime, timedelta
from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import DateTime, ForeignKey, Index, String, select, text, update
from sqlalchemy.orm import Mapped, Session, mapped_column

from .game_clock import utc
from .db import Base
from .game_text import say
from .i18n import Locale
from .life_records import LifeProfile, remember

RETURN_AFTER = timedelta(minutes=30)


class ReturnPromise(Base):
    __tablename__ = "return_promises"
    __table_args__ = (
        Index(
            "uq_return_promises_open",
            "user_id",
            unique=True,
            postgresql_where=text("fulfilled_at IS NULL"),
            sqlite_where=text("fulfilled_at IS NULL"),
        ),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    request_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    kind: Mapped[str] = mapped_column(String(12))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    fulfilled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PromiseRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal["cake", "rain", "walk", "poem"]
    request_id: UUID


def pending_for(session: Session, uid: int) -> dict | None:
    row = session.scalar(
        select(ReturnPromise).where(
            ReturnPromise.user_id == uid, ReturnPromise.fulfilled_at.is_(None)
        )
    )
    if row:
        return {"kind": row.kind, "created_at": utc(row.created_at)}
    return None


def agree(
    session: Session, profile: LifeProfile, body: PromiseRequest, now: datetime, locale: Locale
):
    uid, token = profile.user_id, str(body.request_id)
    existing = session.get(ReturnPromise, (uid, token))
    if existing:
        if existing.kind != body.kind:
            raise HTTPException(
                409,
                say(locale, "这张约定笺已经写过了。", "This note already holds a different promise."),
            )
        return  # A lost response can be retried even after the promise was kept.
    if pending_for(session, uid):
        raise HTTPException(
            409,
            say(locale, "先赴上一次的约吧。", "Let’s keep our last promise first."),
        )
    session.add(ReturnPromise(user_id=uid, request_id=token, kind=body.kind, created_at=now))
    # The note itself proves presence, even if the first heartbeat was lost.
    if profile.last_seen is None or utc(profile.last_seen) < now:
        profile.last_seen = now


def keep_on_return(session: Session, profile: LifeProfile, now: datetime) -> str | None:
    # All visible tabs share last_seen. Only a fresh enter after a full absence
    # can release the single open slot, at most once per 30 minutes.
    if profile.last_seen is None or now - utc(profile.last_seen) < RETURN_AFTER:
        return None
    kind = session.scalar(
        update(ReturnPromise)
        .where(
            ReturnPromise.user_id == profile.user_id,
            ReturnPromise.fulfilled_at.is_(None),
            ReturnPromise.created_at <= now - RETURN_AFTER,
        )
        .values(fulfilled_at=now)
        .returning(ReturnPromise.kind)
    )
    if kind:
        remember(session, profile.user_id, "promise", kind, now)
    return kind
