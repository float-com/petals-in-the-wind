"""Save fixtures for real-browser journeys in browser_check's disposable schema."""

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy import func, select

from app.auth import manage_invite
from app.catalog import ACHIEVEMENTS, OUTFITS
from app.curios import PRICES
from app.models import Cabinet
from app.db import SessionLocal
from app.game_clock import local_date
from app.life_records import LifeProfile
from app.models import Achievement, Character, Chat, GameRecord, Item, Photo, SpendReceipt, User
from app.quest_rules import DailyQuest
from app.titles import PlayerTitle
from app.trips import GhostPet
from app.v2progress import COLLECTION, Collection, Progress

SCENARIOS = ("arrival", "collector", "mobile")


def selection(name):
    if name == "all":
        return SCENARIOS
    if name not in SCENARIOS:
        raise ValueError("Expected arrival, collector, mobile or all")
    return (name,)


def collector(db, uid):
    """Stop one outfit and one move before completion. Do not pre-claim any stamp."""
    now = datetime.now(UTC)
    yesterday = now - timedelta(days=1)
    db.add(Character(user_id=uid, last_decay_at=now, last_intimacy_decay_at=now,
                     level=18, coins=2500, intimacy=100, created_at=now - timedelta(days=45)))
    db.add(GhostPet(user_id=uid, level=5))
    db.add(Cabinet(user_id=uid, owned={k: yesterday.isoformat() for k in PRICES},
                   display="bell", secondary="bamboo", carry="fan", care_days=7, polished_on=local_date(yesterday),
                   edited_on=local_date(yesterday), edits=9, revision=29))
    for code in ("stamp_today", "background_once", "one_ghost_round"):
        db.add(DailyQuest(user_id=uid, date=local_date(now), quest_code=code))
    for group, keys in COLLECTION.items():
        for key in keys:
            if group == "outfit":
                if key == "bunny":
                    continue
                db.add(Item(user_id=uid, item_type="outfit", name=key))
            db.add(Collection(user_id=uid, type=group, key=key, unlocked_at=yesterday))
    for code, spec in ACHIEVEMENTS.items():
        if code not in ("wisp_stack", "golden_wisp"):
            db.add(Achievement(user_id=uid, code=code, name=spec.name.zh, unlocked_at=yesterday))
    db.add(GameRecord(user_id=uid, game_type="merge", started_at=now,
                      round_id=uuid4().hex, request_id=uuid4().hex,
                      details={"cells": [1024, 1024] + [0] * 14, "score": 7210,
                               "revision": 240, "destinations": []}))
    for i in range(200):
        db.add(Chat(user_id=uid, role="assistant" if i % 2 else "user",
                    content=f"梅下旧事 · A memory {i + 1}", created_at=yesterday + timedelta(seconds=i)))


def prepare(scenario):
    profiles = []
    for name in selection(scenario):
        widths = (390,) if name == "mobile" else (1366, 390)
        for width in widths:
            for language in ("en", "zh"):
                username = f"{name}-{width}-{language}"
                code = manage_invite("issue", username)
                with SessionLocal.begin() as db:
                    uid = db.scalar(select(User.id).where(User.username == username).with_for_update())
                    if name == "collector":
                        collector(db, uid)
                    profiles.append((name, width, language, uid, code))
    return profiles


def verify(profiles):
    with SessionLocal() as db:
        for name, width, language, uid, _ in profiles:
            def count(model):
                return db.scalar(select(func.count()).select_from(model).where(model.user_id == uid))

            character = db.scalar(select(Character).where(Character.user_id == uid))
            life = db.scalar(select(LifeProfile).where(LifeProfile.user_id == uid))
            assert character.language == language and not life.first_tea_pending, (name, width, language)
            if name == "collector":
                assert count(Item) == len(OUTFITS) and character.outfit == "bunny"
                assert count(Achievement) == len(ACHIEVEMENTS) == 28
                assert count(Collection) == 36 and count(GameRecord) == 1
                marks = db.scalar(select(Progress.milestones).where(Progress.user_id == uid))
                assert len([key for key in marks if key.startswith("collection.")]) == 12
                assert count(PlayerTitle) == 1
                assert character.last_sign_in is None
                assert not db.scalar(select(func.sum(DailyQuest.progress)).where(DailyQuest.user_id == uid))
            elif name == "arrival":
                assert character.last_sign_in and count(Chat) >= 2 and count(Photo) == 1
                assert count(Achievement) >= 1 and count(GameRecord) == 1
            else:
                assert count(SpendReceipt) == 2 and count(GameRecord) == 1
    print(f"Verified persistent state for {len(profiles)} independent player journeys")
