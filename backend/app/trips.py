from datetime import UTC, datetime, timedelta
from math import ceil
from random import choice, random, randrange
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, String, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .game_clock import utc
from . import secret_awards
from . import game
from .receipts import reserve
from .db import Base, SessionLocal
from .i18n import Locale, RequestLocale
from .life_records import participate, remember
from .models import Character, Chat, Outing
from .inventory import ShopItem, inventory_item
from .v2data import bundle, note_key
from .v2progress import mark

router = APIRouter(prefix="/api", tags=["walks and ghost"])
LOCAL_ENCOUNTERS = {"inn": "windbell", "terraces": "heron", "cliffs": "conch", "pool": "lotus"}
WALK_COOLDOWN = timedelta(minutes=30)
HIDE_TIME = timedelta(seconds=30)


class GhostPet(Base):
    __tablename__ = "ghost_pet"
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    name: Mapped[str | None] = mapped_column(String(16))
    level: Mapped[int] = mapped_column(default=1)
    exp: Mapped[int] = mapped_column(default=70)
    mood: Mapped[int] = mapped_column(default=70)
    hunger: Mapped[int] = mapped_column(default=60)
    last_fed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    feed_count: Mapped[int] = mapped_column(default=0)
    played_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    hits: Mapped[int] = mapped_column(default=0)
    target: Mapped[str | None]


def reject(locale: Locale, key: str):
    raise HTTPException(409, bundle(locale)["tripsUI"][key])


def walks(session: Session, user_id: int, now: datetime):
    day = game.local_date(now)
    rows = session.scalars(
        select(Outing)
        .where(Outing.user_id == user_id, Outing.date >= day - timedelta(days=1))
        .order_by(Outing.created_at.desc())
    ).all()
    wait = (
        max(
            0,
            ceil((utc(rows[0].created_at) + WALK_COOLDOWN - now).total_seconds()),
        )
        if rows
        else 0
    )
    cards = [
        {
            "location": row.location,
            "line": row.line,
            "encounter": row.encounter,
            "encounter_line": row.encounter_line,
            "created_at": row.created_at,
        }
        for row in rows
        if row.date == day
    ]
    return {"cards": cards, "remaining": 3 - len(cards), "cooldown": wait}


@router.get("/outing/today")
def today():
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        return walks(session, character.user_id, datetime.now(UTC))


@router.post("/outing/go")
def go(locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        now = datetime.now(UTC)
        status = walks(session, c.user_id, now)
        if not status["remaining"]:
            reject(locale, "empty")
        if status["cooldown"]:
            reject(locale, "hint")
        if c.energy < 10:
            reject(locale, "energy")

        text = bundle(locale)
        location = choice(list(text["outing"]))
        line = randrange(8)
        encounter = None
        encounter_line = None
        coins = bond = mood = 0
        if not any(card["encounter"] for card in status["cards"]) and random() < 0.3:
            encounter = LOCAL_ENCOUNTERS.get(location)
            if encounter is None:
                options = ["lost", "petal", "friend"]
                if c.coins >= 20:
                    options.append("granny")
                encounter = choice(options)
            encounter_line = randrange(4)
            if encounter == "granny":
                coins = -20
                item = inventory_item(session, c.user_id, "tanghulu")
                if item:
                    item.owned += 1
                else:
                    session.add(
                        ShopItem(
                            user_id=c.user_id,
                            item_type="food",
                            item_code="tanghulu",
                            owned=1,
                        )
                    )
            elif encounter in ("lost", "heron"):
                bond = 5
            elif encounter in ("petal", "conch"):
                coins = 15
            else:
                mood = 10
        old_bond = c.intimacy
        game.change_stats(
            c, {"energy": -10, "intimacy": bond, "mood": mood, "coins": coins}
        )
        session.add(
            Outing(
                user_id=c.user_id,
                date=game.local_date(now),
                created_at=now,
                location=location,
                line=line,
                encounter=encounter,
                encounter_line=encounter_line,
                intimacy_delta=c.intimacy - old_bond,
                coins_delta=coins,
            )
        )
        group, code, index = (
            ("encounter", encounter, encounter_line)
            if encounter
            else ("outing", location, line)
        )
        message = text[group][code][index]
        session.add(Chat(user_id=c.user_id, role="assistant", content=message))
        session.flush()
        mark(session, c, "outing", encounter or "", locale)
        secret_awards.roads(session, c, locale)
        participate(session, c.user_id, "outing", now)
        remember(session, c.user_id, "outing", location, now)
        if encounter:
            remember(session, c.user_id, "encounter", encounter, now)
        if encounter == "granny":
            mark(session, c, "food", "tanghulu", locale)
        game.record_activity(session, c, note_key(f"tripsUI.{location}Event"))
        state = game.finish_action(
            session, c, note_key(f"{group}.{code}", index), message, locale=locale
        )
        return {"character": state, **walks(session, c.user_id, now)}


def pet_for(session: Session, c: Character) -> GhostPet:
    pet = session.get(GhostPet, c.user_id)
    if pet is None:
        pet = GhostPet(user_id=c.user_id)
        session.add(pet)
        session.flush()
    return pet


def feeds_left(pet: GhostPet, now: datetime) -> int:
    if pet.last_fed_at and game.local_date(pet.last_fed_at) == game.local_date(now):
        return 3 - pet.feed_count
    return 3


def ghost_view(session: Session, pet: GhostPet, locale: Locale):
    now = datetime.now(UTC)
    cake = inventory_item(session, pet.user_id, "plum_cake")
    homemade = inventory_item(session, pet.user_id, "homemade_plum_cake")
    played = pet.played_at and game.local_date(pet.played_at) == game.local_date(now)
    seconds = (
        max(0, (utc(pet.played_at) + HIDE_TIME - now).total_seconds())
        if pet.played_at
        else 0
    )
    return {
        "name": pet.name or bundle(locale)["tripsUI"]["name"],
        "has_custom_name": bool(pet.name),
        "level": pet.level,
        "exp": pet.exp,
        "mood": pet.mood,
        "hunger": pet.hunger,
        "feeds": feeds_left(pet, now),
        "cakes": (cake.owned if cake else 0) + (homemade.owned if homemade else 0),
        "played": bool(played),
        "hits": pet.hits if played or seconds else 0,
        "target": pet.target if seconds else None,
        "seconds": seconds if pet.target else 0,
    }


@router.get("/ghost/status")
def status(locale: RequestLocale):
    with SessionLocal.begin() as session:
        return ghost_view(session, pet_for(session, game.load_game(session)), locale)


class Rename(BaseModel):
    name: str


class Feed(BaseModel, extra="forbid"):
    request_id: UUID
    food: Literal["cookie", "plum_cake"] = "cookie"


class Play(BaseModel):
    target: str | None = Field(default=None, max_length=32)


@router.post("/ghost/rename")
def rename(body: Rename, locale: RequestLocale):
    name = body.name.strip()
    if not 1 <= len(name) <= 16 or not name.isprintable():
        reject(locale, "invalid")
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        pet = pet_for(session, c)
        pet.name = name
        return {
            "character": game.snapshot(session, c, locale=locale),
            **ghost_view(session, pet, locale),
        }


@router.post("/ghost/feed")
def feed(locale: RequestLocale, body: Feed):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        pet = pet_for(session, c)
        if not reserve(session, c.user_id, body.request_id, "ghost_feed", body.food, locale):
            return {"character": game.snapshot(session, c, locale=locale), **ghost_view(session, pet, locale)}
        now = datetime.now(UTC)
        left = feeds_left(pet, now)
        if left <= 0:
            reject(locale, "full")
        if body.food == "cookie":
            if c.coins < 5:
                reject(locale, "money")
            c.coins -= 5
        else:
            cake = inventory_item(session, c.user_id, "plum_cake")
            if not cake or not cake.owned:
                cake = inventory_item(session, c.user_id, "homemade_plum_cake")
            if not cake or not cake.owned:
                reject(locale, "missing")
            cake.owned -= 1
        pet.last_fed_at = now
        participate(session, c.user_id, "care", now)
        pet.feed_count = 4 - left
        pet.mood = min(100, pet.mood + 5)
        pet.hunger = min(100, pet.hunger + 10)
        levels, pet.exp = divmod(pet.exp + 10, 100)
        pet.level += levels
        game.change_stats(c, {"intimacy": 2})
        mark(session, c, "ghost", str(pet.level), locale)
        message = bundle(locale)["tripsUI"]["fed"]
        if levels:
            message = bundle(locale)["ghost"]["level"][(pet.level - 2) % 5]
        state = game.finish_action(
            session,
            c,
            note_key("tripsUI.fed"),
            message,
            locale=locale,
        )
        return {"character": state, **ghost_view(session, pet, locale)}


@router.post("/ghost/play")
def play(locale: RequestLocale, body: Play | None = None):
    body = body or Play()
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        pet = pet_for(session, c)
        if pet.level < 3:
            reject(locale, "lock")
        now = datetime.now(UTC)
        current = ghost_view(session, pet, locale)
        if body.target is None:
            if current["target"] or current["played"]:
                reject(locale, "done")
            pet.played_at = now
            pet.hits = 0
        else:
            if body.target != current["target"]:
                reject(locale, "expired")
            pet.hits += 1
        pet.target = uuid4().hex if pet.hits < 5 else None
        if pet.hits == 5:
            participate(session, c.user_id, "care", now)
            c.coins += 30
            game.gain_experience(c, 20)
            game.record_activity(session, c, note_key("ghost.play", 4))
        return {
            "character": game.snapshot(session, c, locale=locale),
            **ghost_view(session, pet, locale),
        }
