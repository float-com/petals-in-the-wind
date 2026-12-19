"""Cross-midnight saves and history constraints, with an isolated in-memory database."""

import os
import unittest
from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch

from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import sessionmaker

from app import almanac, game, game_clock, life_records, v2progress
from app.db import Base
from app.models import Character, Diary, User


class GameCalendarTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        with engine.begin() as conn:
            conn.execute(text("PRAGMA foreign_keys=ON"))
            Base.metadata.create_all(conn)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (almanac, game):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))

    def test_shared_zone_and_dst(self):
        self.assertIs(game.LOCAL_ZONE, game_clock.ZONE)
        self.assertIs(v2progress.ZONE, game_clock.ZONE)
        self.assertIs(life_records.ZONE, game_clock.ZONE)
        with patch.dict(os.environ, {"APP_TIMEZONE": "America/New_York"}):
            zone = game_clock.configured_zone()
        with patch.object(game_clock, "ZONE", zone):
            # The local 02:00 hour is skipped on this date.
            before = datetime(2026, 3, 8, 6, 59, tzinfo=UTC)
            self.assertEqual(v2progress.as_local(before).hour, 1)
            self.assertEqual(v2progress.as_local(before + timedelta(minutes=1)).hour, 3)
            self.assertEqual(game.local_date(before), date(2026, 3, 8))

    def test_calendar_and_bond_days_cross_the_same_midnight(self):
        with patch.dict(os.environ, {"APP_TIMEZONE": "America/Los_Angeles"}):
            zone = game_clock.configured_zone()
        self.enterContext(patch.object(game_clock, "ZONE", zone))
        self.enterContext(patch.object(game, "LOCAL_ZONE", zone))
        self.enterContext(patch.object(almanac, "ZONE", zone))
        self.assertEqual(almanac.preferences()["timezone"], "America/Los_Angeles")
        self.assertEqual(game.get_character("zh").timezone, "America/Los_Angeles")
        before = datetime(2026, 7, 15, 6, 59, 59, tzinfo=UTC)
        with self.sessions.begin() as db:
            c = db.scalar(select(Character))
            for stamp, day in ((before, 14), (before + timedelta(seconds=1), 15)):
                expected = date(2026, 7, day)
                self.assertEqual(game.local_date(stamp), expected)
                self.assertEqual(game.local_date(stamp.replace(tzinfo=None)), expected)
                self.assertEqual(v2progress.calendar_day(db, c, stamp).day, expected)
                life_records.participate(db, c.user_id, "chat", stamp)
                self.assertIsNotNone(db.get(life_records.BondDay, (c.user_id, expected)))

    def test_calendar_transitions_in_seven_zones(self):
        for region in ("Asia/Shanghai", "America/Los_Angeles", "Europe/Berlin", "Asia/Kathmandu",
                       "Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"):
            with self.subTest(region=region), patch.dict(os.environ, APP_TIMEZONE=region):
                zone = game_clock.configured_zone()
                with patch.object(game_clock, "ZONE", zone):
                    for month in (1, 2, 3, 4, 7, 11, 12):
                        midnight = datetime(2028, month, 1, tzinfo=zone)
                        utc = midnight.astimezone(UTC)
                        for delta in (-3600, -1, 0, 1, 3600):
                            stamp = utc + timedelta(seconds=delta)
                            expected = midnight.date() - timedelta(days=int(delta < 0))
                            self.assertEqual(game.local_date(stamp), expected)
                            self.assertEqual(v2progress.as_local(stamp).date(), expected)
                            self.assertEqual(game.local_date(stamp.replace(tzinfo=None)), expected)

    def test_all_player_foreign_keys_cascade_and_other_save_survives(self):
        for table in Base.metadata.tables.values():
            for fk in table.foreign_keys:
                if fk.target_fullname == "users.id":
                    self.assertEqual(fk.ondelete, "CASCADE", table.name)
        with self.sessions.begin() as db:
            c = game.load_game(db)
            uid = c.user_id
            db.add(User(username="other"))
            db.flush()
            db.delete(db.get(User, uid))
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(User.username)), "other")
            for table in (Character, Diary, v2progress.CalendarDay,
                          v2progress.Progress, v2progress.Collection):
                self.assertIsNone(db.scalar(select(table)))
