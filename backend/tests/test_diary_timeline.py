import unittest
from datetime import timedelta
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import game
from app.db import Base
from app.life_records import BondDay, participate
from app.models import Diary, User


class TimelineTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(game, "SessionLocal", self.sessions))

    def test_day_filter_has_no_activity_leak_across_players_or_quiet_days(self):
        today = game.local_date()
        with self.sessions.begin() as db:
            uid = game.load_game(db).user_id
            other = User(username="separate-save")
            db.add(other)
            db.flush()
            db.add(BondDay(user_id=other.id, day=today, activities=["story"]))
            db.add(Diary(user_id=uid, date=today - timedelta(days=1), content="Quiet", notes=[]))
            participate(db, uid, "chat")
            participate(db, uid, "care")
            participate(db, uid, "chat")
        for lang in ("en", "zh"):
            entries = game.get_diary(lang)
            self.assertEqual([e.date for e in entries], [today, today - timedelta(days=1)])
            self.assertEqual([e.activities for e in entries], [["chat", "care"], []])

    def test_each_activity_has_the_same_key_in_both_languages(self):
        types = ["care", "chat", "gift", "cook", "outing", "story", "photo"]
        with self.sessions.begin() as db:
            uid = game.load_game(db).user_id
            for kind in types:
                participate(db, uid, kind)
        for lang in ("en", "zh"):
            self.assertEqual(game.get_diary(lang)[0].activities, types)
