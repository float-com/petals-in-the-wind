"""HTTP endpoints for seasonal reminders, collections and preferences."""

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from .db import SessionLocal
from .game import load_game, snapshot
from .game_clock import ZONE
from .i18n import Locale, RequestLocale
from .v2progress import COLLECTION, Collection, entry_name, observe, profile

router = APIRouter(prefix="/api")


class SeasonNotice(BaseModel):
    token: str


@router.post("/calendar/season")
def acknowledge(locale: RequestLocale, body: SeasonNotice | None = None):
    with SessionLocal.begin() as session:
        c = load_game(session)
        token = observe(session, c, locale)["season_token"]
        if body is None or body.token == token:
            profile(session, c).last_season = token
        return snapshot(session, c, locale=locale)


@router.get("/collection/status")
def collection_status(locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = load_game(session)
        info = observe(session, c, locale)
        rows = {
            (r.type, r.key): r.unlocked_at
            for r in session.scalars(
                select(Collection).where(Collection.user_id == c.user_id)
            )
        }
        return {
            "collected": info["collected"],
            "total": info["total"],
            "groups": {
                group: [
                    {
                        "key": key,
                        "name": entry_name(group, key, locale),
                        "unlocked_at": rows.get((group, key)),
                    }
                    for key in keys
                ]
                for group, keys in COLLECTION.items()
            },
        }


class LanguageChoice(BaseModel):
    language: Locale


@router.get("/preferences")
def preferences():
    with SessionLocal.begin() as session:
        return {"language": load_game(session).language, "timezone": ZONE.key}


@router.post("/preferences")
def set_preferences(body: LanguageChoice):
    with SessionLocal.begin() as session:
        c = load_game(session)
        c.language = body.language
        return {"language": c.language, "timezone": ZONE.key}
