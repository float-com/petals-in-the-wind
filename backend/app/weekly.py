"""Seven local calendar dates, including today. Never expose messages or diary text."""

from collections import Counter
from datetime import UTC, date, datetime, time, timedelta

from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import game, photo_store
from .catalog import OUTFITS, LocalizedText
from .db import SessionLocal
from .game_clock import ZONE, local_date
from .inventory import PRODUCTS
from .life_records import BondDay, diary_items
from .models import Achievement, Chat, Diary, GameRecord, Photo

router = APIRouter(prefix="/api/diary", tags=["diary"])


def favorites(notes):
    # Notes are appended in order. Ties go to the latest successful action.
    lookup = diary_items()
    counts = Counter()
    latest = {}
    order = 0
    for entries in notes:
        for note in entries:
            if item := lookup.get(note):
                counts[item] += 1
                order += 1
                latest[item] = order
    best = {"food": None, "outfit": None}
    for kind in best:
        options = [item for item in counts if item[0] == kind]
        if not options:
            continue
        winner = max(options, key=lambda item: (counts[item], latest[item]))
        key, count = winner[1], counts[winner]
        if kind == "outfit":
            label = OUTFITS[key].name
        else:
            label = LocalizedText("小点心", "Little snack") if key == "basic" else PRODUCTS[key].name
        best[kind] = {"zh": label.zh, "en": label.en, "count": count}
    return best


def digest(session: Session, uid: int, today: date):
    first = today - timedelta(days=6)
    start = datetime.combine(first, time.min, ZONE).astimezone(UTC)
    end = datetime.combine(today + timedelta(days=1), time.min, ZONE).astimezone(UTC)
    active = set(session.scalars(select(BondDay.day).where(
        BondDay.user_id == uid, BondDay.day.between(first, today)
    )))
    notes = session.scalars(select(Diary.notes).where(
        Diary.user_id == uid, Diary.date.between(first, today)
    ).order_by(Diary.date))
    picks = favorites(notes)
    pictures = session.scalars(select(Photo).where(
        Photo.user_id == uid, Photo.deleted.is_(False), Photo.date.between(first, today)
    ).order_by(Photo.favorite.desc(), Photo.created_at.desc(), Photo.id.desc())).all()
    highlight = next((p for p in pictures if photo_store.has_image(p)), None)

    def total(model, timestamp, *where):
        return session.scalar(select(func.count()).select_from(model).where(
            model.user_id == uid, timestamp >= start, timestamp < end, *where
        ))

    dates = [first + timedelta(days=d) for d in range(7)]
    return {
        "days": [{"date": d, "together": d in active} for d in dates],
        "messages": total(Chat, Chat.created_at, Chat.role == "user"),
        "games": total(GameRecord, GameRecord.played_at),
        "awards": total(Achievement, Achievement.unlocked_at),
        "photos": len(pictures),
        "highlight": {"id": highlight.id, "date": highlight.date, "favorite": highlight.favorite}
        if highlight else None,
        **picks,
    }


@router.get("/weekly")
def get_week():
    with SessionLocal.begin() as session:
        uid = game.load_game(session).user_id
        return digest(session, uid, local_date())
