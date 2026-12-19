"""Seasonal room interactions. Dates always come from the game's timezone."""

from datetime import date, timedelta
from random import choice, randrange

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select

from . import v2progress as calendar
from .db import SessionLocal
from .game import load_game, snapshot
from .game_text import say
from .i18n import RequestLocale
from .life_records import participate
from .shop import RoomLayout

router = APIRouter(prefix="/api/calendar", tags=["seasonal keepsakes"])
FORTUNE_COUNT = 8


class Today(BaseModel, extra="forbid"):
    day: date

    @field_validator("day", mode="before")
    @classmethod
    def calendar_day(cls, value):
        if type(value) is date:
            return value
        if not isinstance(value, str) or len(value) != 10 or date.fromisoformat(value).isoformat() != value:
            raise ValueError("Use a calendar date")
        return value


class Display(Today):
    ornament: str = Field(max_length=12)


def current(session, body, locale):
    character = load_game(session)  # Locks this player before checking or advancing any draw.
    now = calendar.clock()
    if now.date() != body.day:
        raise HTTPException(409, say(locale, "日期已变，请刷新房间。", "The day has changed. Refresh the room."))
    row = calendar.keepsakes(session, character.user_id, now.date())
    return character, row, now


@router.post("/forecast")
def forecast(body: Today, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c, row, now = current(session, body, locale)
        tomorrow = now.date() + timedelta(days=1)
        if row.forecast_day != tomorrow:
            row.forecast_day = tomorrow
            row.forecast = choice(calendar.WEATHER)
        return snapshot(session, c, locale=locale)


@router.post("/fortune")
def fortune(body: Today, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c, row, now = current(session, body, locale)
        if row.draw_day != now.date():
            if calendar.period_at(now) not in ("evening", "late"):
                raise HTTPException(409, say(
                    locale, "傍晚六点到清晨六点前，灯下才有签。",
                    "Draw under the lantern from 6 pm until just before 6 am.",
                ))
            placed = session.scalar(select(RoomLayout.placed).where(
                RoomLayout.user_id == c.user_id, RoomLayout.furniture_code == "red_lantern",
            ))
            if not placed:
                raise HTTPException(409, say(
                    locale, "先在小屋挂上红灯笼吧。", "Hang a red lantern in the room first.",
                ))
            row.fortune = randrange(FORTUNE_COUNT)
            row.draw_day = now.date()
        return snapshot(session, c, locale=locale)


@router.post("/ornament")
def ornament(body: Display, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c, row, _ = current(session, body, locale)
        key = body.ornament
        if key and (key not in calendar.SEASONS or not row.unlocked & (1 << calendar.SEASONS.index(key))):
            raise HTTPException(409, say(
                locale, "在对应季节来过小屋，就能收下这件摆件。", "Visit in that season to collect this keepsake.",
            ))
        row.ornament = key
        return snapshot(session, c, locale=locale)


@router.post("/gift")
def gift(body: Today, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c, row, now = current(session, body, locale)
        reward = calendar.day_gift(now.date())
        if not reward:
            raise HTTPException(409, say(locale, "今天没有节令礼物。", "No seasonal gift today."))
        if row.gift_day != now.date():
            c.coins += reward
            row.gift_day = now.date()
            participate(session, c.user_id, at=now)
        return snapshot(session, c, locale=locale)
