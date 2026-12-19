from datetime import UTC, date, datetime, time, timedelta
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app import game_clock, weekly
from app.db import Base
from app.inventory import PRODUCTS
from app.life_records import BondDay
from app.models import Achievement, Chat, Diary, GameRecord, Photo


class DigestTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = self.enterContext(Session(engine))

    def test_food_and_outfits_use_only_exact_successful_notes_latest_wins_ties(self):
        snack = "给小胡桃准备了点心"
        plum = "给小胡桃喂了「" + PRODUCTS["tanghulu"].name.zh + "」"
        dress = "给小胡桃换上了「巫女服」"
        notes = [[snack, dress, "送给小胡桃「糖葫芦」"], [dress, plum, snack + "？"]]
        picks = weekly.favorites(notes)
        self.assertEqual(picks["food"]["en"], PRODUCTS["tanghulu"].name.en)
        self.assertEqual(picks["outfit"], {"zh": "巫女服", "en": "Shrine Maiden", "count": 2})
        self.assertEqual(weekly.favorites([*notes, [snack]])["food"]["count"], 2)
        self.assertEqual(weekly.favorites([]), {"food": None, "outfit": None})

    def test_local_days_span_dst_and_exclude_foreign_or_future_data(self):
        today = date(2026, 3, 10)
        first = today - timedelta(days=6)
        zone = ZoneInfo("America/New_York")
        start = datetime.combine(first, time.min, zone).astimezone(UTC)
        end = datetime.combine(today + timedelta(days=1), time.min, zone).astimezone(UTC)
        self.assertEqual((end - start).total_seconds(), 167 * 3600)
        for at in (start - timedelta(seconds=1), start, end - timedelta(seconds=1), end):
            for uid in [1, 2]:
                self.db.add_all([Chat(user_id=uid, role=r, created_at=at, content="private message")
                                 for r in ("user", "assistant")])
                self.db.add(GameRecord(user_id=uid, game_type="rps", played_at=at))
        self.db.add_all([
            BondDay(user_id=1, day=today), BondDay(user_id=2, day=first),
            GameRecord(user_id=1, game_type="merge", started_at=start),
            Achievement(user_id=1, code="first_feed", name="Hungry", unlocked_at=start),
            Diary(user_id=1, date=today, notes=[], content="private diary"),
            Diary(user_id=1, date=first - timedelta(days=1), notes=["给小胡桃准备了点心"], content="old"),
            Diary(user_id=2, date=today, notes=["给小胡桃准备了点心"], content="foreign"),
        ])
        with patch.object(game_clock, "ZONE", zone):
            result = weekly.digest(self.db, 1, today)
        self.assertEqual(len(result["days"]), 7)
        self.assertEqual([d["date"] for d in result["days"] if d["together"]], [today])
        self.assertEqual((result["messages"], result["games"], result["awards"]), (2, 2, 1))
        self.assertIsNone(result["food"])
        self.assertNotIn("private", str(result))

    def test_highlight_prefers_saved_starred_photo_and_never_returns_capture_token(self):
        today = date(2026, 1, 3)
        for i, uid, days, star, deleted in [
            (1, 1, 6, True, False), (2, 1, 1, False, False), (3, 1, 2, True, True),
            (4, 2, 0, True, False), (5, 1, 7, True, False), (6, 1, 0, True, False)
        ]:
            day = today - timedelta(days=days)
            self.db.add(Photo(id=i, user_id=uid, date=day, token=uuid4().hex, outfit="default",
                              background="hall", weather="sunny", line_id=0, favorite=star,
                              deleted=deleted, created_at=datetime.combine(day, time.min, UTC)))
        with patch.object(weekly.photo_store, "has_image", side_effect=lambda p: p.id != 6):
            result = weekly.digest(self.db, 1, today)
        self.assertEqual(result["photos"], 3)
        self.assertEqual(result["highlight"], {"id": 1, "favorite": True, "date": date(2025, 12, 28)})
        with patch.object(weekly.photo_store, "has_image", return_value=False):
            self.assertIsNone(weekly.digest(self.db, 1, today)["highlight"])
