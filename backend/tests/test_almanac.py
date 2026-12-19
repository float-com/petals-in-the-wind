import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

from app import almanac, game
from app import v2progress as life
from app.catalog import ACHIEVEMENTS, EVENTS
from app.db import Base
from app.main import app  # noqa: F401 - register feature tables before creating the fixture
from app.models import Achievement, Character, Chat, User
from app.v2data import DATA, LINE_COUNTS, lookup
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


class AlmanacTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (almanac, game):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        actual = datetime.now(UTC)
        with self.sessions.begin() as session:
            user = User(username=game.LOCAL_USERNAME)
            session.add(user)
            session.flush()
            session.add(
                Character(
                    user_id=user.id,
                    last_decay_at=actual,
                    last_intimacy_decay_at=actual,
                    created_at=datetime(2024, 3, 8, 4, tzinfo=UTC),
                    energy=0,
                )
            )
        self.now = datetime(2027, 3, 8, 6, 0, tzinfo=life.ZONE)
        self.enterContext(patch.object(life, "clock", side_effect=lambda: self.now))

    def test_calendar_season_weather_and_anniversary_only_once(self):
        self.enterContext(patch.object(life, "choice", return_value="sun"))
        first = game.get_character("en")
        self.assertEqual(
            (first.mood, first.coins, first.atmosphere["anniversaries"]),
            (72, 130, ["meet"]),
        )
        self.assertTrue(first.atmosphere["season_new"])
        self.assertFalse(almanac.acknowledge("en").atmosphere["season_new"])
        self.assertEqual(game.get_character("en").coins, 130)
        with self.sessions() as s:
            self.assertEqual(len(s.scalars(select(Chat)).all()), 1)
        self.assertIn(DATA["en"]["anniversary"][0], game.get_diary("en")[0].content)
        self.assertIn(DATA["zh"]["anniversary"][0], game.get_diary("zh")[0].content)
        self.now = self.now.replace(month=6)
        self.assertTrue(game.get_character("zh").atmosphere["season_new"])
        with patch.object(life, "choice", return_value="rain"):
            self.now += timedelta(days=1)
            before = game.get_character("zh").mood
            self.assertEqual(before, 72)
            self.assertEqual(game.get_character("en").mood, before)

    def test_time_boundaries_morning_reward_and_late_rest(self):
        for hour, want in (
            (5, "late"),
            (6, "morning"),
            (11, "morning"),
            (12, "afternoon"),
            (17, "afternoon"),
            (18, "evening"),
            (21, "evening"),
            (22, "late"),
        ):
            self.assertEqual(life.period_at(self.now.replace(hour=hour)), want)
        for month in range(1, 13):
            self.assertEqual(
                life.season_at(self.now.replace(month=month)),
                ("winter", "spring", "summer", "autumn")[(month % 12) // 3],
            )
        self.assertEqual(game.pet("en").exp, 5)
        self.assertEqual(game.feed("en").exp, 5)
        self.now = self.now.replace(hour=22)
        self.assertEqual(game.rest("zh").energy, 45)
        self.now += timedelta(hours=8)
        self.assertEqual(game.play("en").exp, 35)

    def test_collections_awards_replays_and_translation(self):
        with self.sessions.begin() as s:
            c = game.load_game(s)
            for group, keys in life.COLLECTION.items():
                for key in keys:
                    if group == "encounter":
                        life.mark(
                            s,
                            c,
                            "season" if key in life.SEASONS else "outing",
                            key,
                            "zh",
                        )
                    else:
                        life.mark(s, c, group, key, "zh")
            for kind, key in [("harvest", "10"), ("cook", "plum_tea"), ("photo", "1")]:
                for _ in range(10):
                    life.mark(s, c, kind, key)
            for d in ("2027-03-01", "2027-03-02", "2027-03-03"):
                life.mark(s, c, "work", d)
            life.mark(s, c, "story", "5")
            c.intimacy = 100
            game.snapshot(s, c, locale="zh")
            balance = c.coins
            for kind, key in (
                ("ghost", "5"),
                ("outing", "granny"),
                ("work", "2027-03-03"),
                ("story", "5"),
            ):
                life.mark(s, c, kind, key)
            game.snapshot(s, c, locale="en")
            self.assertEqual(c.coins, balance)
            self.assertEqual(len(s.scalars(select(Achievement)).all()), 9)
        catalog = almanac.collection_status("en")
        self.assertEqual((catalog["collected"], catalog["total"]), (36, 36))
        self.assertEqual(len(ACHIEVEMENTS), 28)
        self.assertEqual(len(EVENTS), 7)
        for group in catalog["groups"].values():
            for item in group:
                self.assertTrue(item["unlocked_at"])
                self.assertFalse(any("\u4e00" <= ch <= "\u9fff" for ch in item["name"]))

    def test_language_preference_and_bilingual_pack(self):
        self.assertEqual(almanac.preferences()["language"], "en")
        almanac.set_preferences(almanac.LanguageChoice(language="zh"))
        self.assertEqual(almanac.preferences()["language"], "zh")
        for locale in ("zh", "en"):
            self.assertEqual(sum(len(lookup(locale, p)) for p in LINE_COUNTS), 276)
