"""Settle completed recipes as part of loading the locked save."""

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from .game_clock import local_date, utc
from .inventory import ShopItem, inventory_item
from .life_records import remember
from .models import Character, Cooking
from .quest_rules import track_quest
from .v2progress import mark


def receive(session, uid, code, count):
    item = inventory_item(session, uid, code)
    if item:
        item.owned += count
    else:
        session.add(
            ShopItem(
                user_id=uid,
                item_type="ingredient" if code == "plum" else "food",
                item_code=code,
                owned=count,
            )
        )


def active_cooking(session, uid):
    return session.scalar(
        select(Cooking).where(Cooking.user_id == uid, ~Cooking.finished)
    )


def settle_cooking(session: Session, character: Character, now: datetime):
    job = active_cooking(session, character.user_id)
    if job and utc(job.ends_at) <= now:
        job.finished = True
        receive(session, character.user_id, "homemade_" + job.recipe, 1)
        track_quest(
            session, character.user_id, "cook", day=local_date(utc(job.ends_at))
        )
        mark(session, character, "cook", job.recipe, "en")
        remember(session, character.user_id, "cook", job.recipe, utc(job.ends_at))
