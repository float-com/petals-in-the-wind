"""HTTP endpoints for seasonal reminders, collections and preferences."""

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictInt

from .collection_stamps import receipt, stamp_views
from .db import SessionLocal
from .game import load_game, snapshot
from .game_clock import ZONE, local_date
from .i18n import Locale, RequestLocale
from .v2progress import COLLECTION, TOTAL, collection_dates, entry_name, observe, profile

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


def catalog(rows, receipts, locale):
    groups = {}
    milestones = {}
    for group, keys in COLLECTION.items():
        groups[group] = [
            {"key": key, "name": entry_name(group, key, locale), "unlocked_at": rows.get((group, key))}
            for key in keys
        ]
        dates = [rows[group, key] for key in keys if (group, key) in rows]
        milestones[group] = stamp_views(group, dates, receipts, locale)
    return {"collected": len(rows), "total": TOTAL, "groups": groups, "milestones": milestones}


@router.get("/collection/status")
def collection_status(locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = load_game(session)
        rows = collection_dates(session, c)
        observe(session, c, locale, entries=rows)
        return catalog(rows, profile(session, c).milestones, locale)


class CollectionClaim(BaseModel):
    model_config = ConfigDict(extra="forbid")
    group: Literal["outfit", "food", "ghost", "encounter"]
    target: StrictInt


@router.post("/collection/claim")
def claim_collection(body: CollectionClaim, locale: RequestLocale):
    with SessionLocal.begin() as session:
        # load_game holds the player lock across the eligibility check, receipt
        # and balance update. Each group + threshold is its own idempotency key.
        c = load_game(session)
        progress = profile(session, c)
        data = catalog(collection_dates(session, c), progress.milestones, locale)
        stamp = next((item for item in data["milestones"][body.group]
                      if item["target"] == body.target), None)
        if stamp is None:
            raise HTTPException(422, "请选择图鉴中的纪念印。" if locale == "zh"
                                else "Choose a stamp from your collection.")
        if not stamp["earned_at"]:
            raise HTTPException(409, "再收集几样就能解锁这枚纪念印了。" if locale == "zh"
                                else "Collect more entries to earn this stamp.")
        granted = 0
        if stamp["claimed_on"] is None:
            stamp["claimed_on"] = local_date().isoformat()
            progress.milestones = {
                **progress.milestones, receipt(body.group, body.target): stamp["claimed_on"],
            }
            granted = stamp["coins"]
            c.coins += granted
        return {
            "granted": granted,
            "collection": data,
            "character": snapshot(session, c, locale=locale, message=stamp["line"] if granted else None),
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
