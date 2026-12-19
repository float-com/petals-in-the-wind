"""Room attendance and preferences. Never run the gameplay settlement pipeline here."""

from datetime import datetime, time, timedelta
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select

from .game_clock import utc
from .db import SessionLocal
from .game import lock_player
from .game_text import say
from .i18n import RequestLocale
from .life_records import (
    LifeVisit,
    days_together,
    participate,
    profile_for,
    remember,
)
from .life_text import memories_for
from .models import Character
from .promises import RETURN_AFTER, PromiseRequest, agree, keep_on_return, pending_for
from .v2progress import ZONE, as_local, clock, period_at

router = APIRouter(prefix="/api/life", tags=["daily life"])


class VisitRequest(BaseModel):
    visit_id: UUID
    phase: Literal["enter", "stay", "leave"]


class ResponseRequest(BaseModel):
    visit_id: UUID
    choice: Literal["home", "busy"]


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    nickname: str | None = Field(default=None, max_length=16)
    autonomy: bool | None = None
    greetings: bool | None = None

    @field_validator("nickname")
    @classmethod
    def normalize(cls, value):
        if value is None:
            return None
        if not value.isprintable():
            raise ValueError("Invalid nickname")
        return value.strip()


def player(session):
    uid = lock_player(session)
    character = session.scalar(select(Character).where(Character.user_id == uid))
    return profile_for(session, uid, character)


def view(session, p, locale, greeting=None):
    return {
        "nickname": p.nickname,
        "autonomy": p.autonomy,
        "greetings": p.greetings,
        "first_tea_pending": p.first_tea_pending,
        "days": days_together(session, p.user_id),
        "categories": p.categories,
        "stage": p.stage,
        "memories": memories_for(session, p.user_id, locale),
        "promise": pending_for(session, p.user_id),
        "greeting": greeting,
    }


@router.get("/status")
def status(locale: RequestLocale):
    with SessionLocal.begin() as session:
        return view(session, player(session), locale)


@router.post("/first-tea/finish")
def finish_first_tea(locale: RequestLocale):
    with SessionLocal.begin() as session:
        p = player(session)
        p.first_tea_pending = False
        return view(session, p, locale)


@router.post("/promise")
def make_promise(body: PromiseRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        p = player(session)
        agree(session, p, body, utc(clock()), locale)
        return view(session, p, locale)


@router.get("/memories")
def memories(locale: RequestLocale):
    with SessionLocal.begin() as session:
        return {"memories": memories_for(session, player(session).user_id, locale)}


@router.put("/preferences")
def preferences(body: Settings, locale: RequestLocale):
    with SessionLocal.begin() as session:
        p = player(session)
        for key, value in body.model_dump(exclude_none=True).items():
            setattr(p, key, value)
        return view(session, p, locale)


def welcome(session, p, now):
    if not p.greetings:
        return None
    if p.last_seen is None:
        return {"kind": "first", "minutes_away": 0, "delta_minutes": None}
    away = now - utc(p.last_seen)
    if away < RETURN_AFTER:
        return None
    minutes = int(away.total_seconds() // 60)
    kind = next(
        name
        for threshold, name in (
            (4320, "reunion"),
            (1440, "miss"),
            (720, "scene"),
            (180, "warm"),
            (0, "short"),
        )
        if minutes >= threshold
    )
    # A refresh is a visit too, but not an arrival worth comparing with yesterday.
    local = as_local(now)
    today = datetime.combine(local.date(), time.min, ZONE)
    previous = session.scalars(
        select(LifeVisit.arrived_at).where(
            LifeVisit.user_id == p.user_id,
            LifeVisit.greeting.is_not(None),
            LifeVisit.arrived_at >= utc(today - timedelta(days=1)),
            LifeVisit.arrived_at < utc(today),
        )
    )
    candidates = [as_local(stamp) for stamp in previous]
    delta = min(
        (
            int((local - (stamp + timedelta(days=1))).total_seconds() / 60)
            for stamp in candidates
            if period_at(stamp) == period_at(local)
            and abs(local.hour - stamp.hour) < 12
        ),
        key=abs,
        default=None,
    )
    return {"kind": kind, "minutes_away": minutes, "delta_minutes": delta}


HEARTBEAT_TIMEOUT = timedelta(seconds=95)
MINIMUM_STAY = timedelta(seconds=60)


@router.post("/visit")
def visit(body: VisitRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        p = player(session)
        now = utc(clock())
        uid = p.user_id
        key = str(body.visit_id)
        row = session.get(LifeVisit, (uid, key))
        greeting = None
        if body.phase == "enter" and row is None:
            greeting = welcome(session, p, now)
            kept = keep_on_return(session, p, now)
            if kept and greeting:
                greeting["promise"] = kept
            session.add(
                LifeVisit(
                    user_id=uid,
                    visit_id=key,
                    arrived_at=now,
                    seen_at=now,
                    greeting=greeting and greeting["kind"],
                )
            )
            if p.last_seen is None or now > utc(p.last_seen):
                p.last_seen = now
        else:
            if row is None or row.left_at is not None:
                return {**view(session, p, locale), "visit_expired": True}
            seen = utc(row.seen_at)
            if not timedelta(0) <= now - seen <= HEARTBEAT_TIMEOUT:
                # Preserve the last confirmed time. A new UUID starts a fresh interval.
                row.left_at = row.seen_at
                return {**view(session, p, locale), "visit_expired": True}
            if body.phase != "enter":
                row.seen_at = now
                if p.last_seen is None or now > utc(p.last_seen):
                    p.last_seen = now
                midnight = datetime.combine(as_local(now).date(), time.min, ZONE)
                arrived = utc(row.arrived_at)
                # A valid heartbeat can straddle midnight. Evaluate the two days separately.
                if seen < midnight and midnight - arrived >= MINIMUM_STAY:
                    participate(session, uid, at=seen)
                if now - max(arrived, midnight) >= MINIMUM_STAY:
                    participate(session, uid, at=now)
                if body.phase == "leave":
                    row.left_at = now
        return view(session, p, locale, greeting)


@router.post("/respond")
def respond(body: ResponseRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        p = player(session)
        row = session.get(LifeVisit, (p.user_id, str(body.visit_id)))
        now = utc(clock())
        if (
            not row
            or not row.greeting
            or row.left_at
            or not p.greetings
            or now - utc(row.seen_at) > HEARTBEAT_TIMEOUT
        ):
            raise HTTPException(
                409, say(locale, "这次迎接已经结束啦。", "This welcome has ended.")
            )
        if row.choice is None:
            row.choice = body.choice
            remember(session, p.user_id, "reply", body.choice, now)
            participate(session, p.user_id, at=now)
        return view(session, p, locale)
