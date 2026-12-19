import unittest
from datetime import UTC, datetime, timedelta
from uuid import uuid4
from unittest.mock import patch

from app import game, main, trips
from app.db import Base
from app.game_text import localized_diary
from app.models import Achievement, Character, Chat, Diary, User
from app.shop import ShopItem, inventory_item
from app.v2data import bundle
from app.v2progress import Collection
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


class TripsTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(trips, "SessionLocal", self.sessions))
        self.clock = self.enterContext(patch.object(trips, "datetime"))
        self.clock.now.return_value = datetime(2026, 12, 11, 3, tzinfo=UTC)
        self.enterContext(patch("app.v2progress.choice", return_value="cloud"))
        with self.sessions.begin() as session:
            session.add(User(username=game.LOCAL_USERNAME))
            session.flush()
            now = datetime.now().astimezone()
            session.add(
                Character(
                    user_id=1, coins=100, last_decay_at=now, last_intimacy_decay_at=now
                )
            )

    def advance(self, **delta):
        self.clock.now.return_value += timedelta(**delta)

    def test_all_trip_routes_are_available_in_the_primary_app(self):
        paths = main.app.openapi()["paths"]
        for feature in ("outing/today", "ghost/status"):
            self.assertIn("get", paths[f"/api/{feature}"])
        for feature in ("outing/go", "ghost/feed", "ghost/rename", "ghost/play"):
            self.assertIn("post", paths[f"/api/{feature}"])

    def rejected(self, action, *args):
        with self.assertRaises(HTTPException) as error:
            action(*args)
        self.assertEqual(error.exception.status_code, 409)

    def test_three_walks_one_encounter_and_one_reward(self):
        with (
            patch.object(trips, "random", return_value=0.2),
            patch.object(
                trips, "choice", side_effect=["gate", "granny", "market", "trail"]
            ),
        ):
            first = trips.go("zh")
            self.assertEqual(first["character"].coins, 100 - 20 + 30)
            self.assertEqual(first["cooldown"], 1800)
            self.advance(seconds=1799)
            self.rejected(trips.go, "en")
            self.advance(seconds=1)
            trips.go("en")
            self.advance(minutes=30)
            trips.go("en")
            self.advance(minutes=30)
            self.rejected(trips.go, "zh")
        saved = trips.today()
        self.assertEqual(saved["remaining"], 0)
        self.assertEqual(
            [c["encounter"] for c in saved["cards"]], [None, None, "granny"]
        )
        with self.sessions() as session:
            self.assertEqual(session.get(Character, 1).energy, 45)
            self.assertEqual(inventory_item(session, 1, "tanghulu").owned, 1)
            messages = list(session.scalars(select(Chat).order_by(Chat.id)))
            self.assertEqual(len(messages), 3)
            self.assertEqual(messages[0].content, first["character"].message)
            self.assertEqual(messages[0].role, "assistant")
            entry = session.scalar(select(Diary))
            index = first["cards"][0]["encounter_line"]
            for locale in ("en", "zh"):
                text = localized_diary(entry.content, entry.notes, locale)
                self.assertIn(
                    bundle(locale)["encounter"]["granny"][index].rstrip("。."), text
                )
            entries = set(session.scalars(select(Collection.key)))
            self.assertTrue({"granny", "tanghulu"} <= entries)
        self.advance(days=1)
        self.assertEqual(trips.today()["remaining"], 3)

    def test_regional_walks_preserve_bilingual_encounters_and_unlocks(self):
        for place, code in trips.LOCAL_ENCOUNTERS.items():
            self.advance(days=1)
            with self.sessions.begin() as session:
                c = session.get(Character, 1)
                c.energy, c.intimacy, c.mood = 80, 10, 10
                before = c.coins
            with (patch.object(trips, "choice", return_value=place), patch.object(trips, "random", return_value=.1),
                  patch.object(trips, "randrange", side_effect=(7, 3))):
                result = trips.go("zh")
            card = result["cards"][0]
            self.assertEqual((card["location"], card["encounter"]), (place, code))
            self.assertEqual((card["line"], card["encounter_line"]), (7, 3))
            for lang in ("en", "zh"):
                self.assertEqual(len(bundle(lang)["outing"][place]), 8)
                self.assertEqual(len(bundle(lang)["encounter"][code]), 4)
            with self.sessions() as db:
                c = db.get(Character, 1)
                self.assertEqual(c.energy, 70)
                self.assertTrue(db.scalar(select(Collection).where(Collection.key == code)))
                if code == "heron":
                    self.assertEqual(c.intimacy, 15)
                elif code == "conch":
                    self.assertEqual(c.coins, before + 15)
                else:
                    self.assertEqual(c.mood, 20)
                self.assertEqual(result["character"].message, bundle("zh")["encounter"][code][3])
        with self.sessions() as db:
            self.assertEqual(len(db.scalars(select(Achievement).where(Achievement.code == "four_roads")).all()), 1)

    def test_other_encounters_and_energy_limit(self):
        for code, stat, delta in (
            ("lost", "intimacy", 5),
            ("friend", "mood", 10),
            ("petal", "coins", 15),
        ):
            with self.sessions() as session:
                before = getattr(session.get(Character, 1), stat)
            with (
                patch.object(trips, "random", return_value=0),
                patch.object(trips, "choice", side_effect=["river", code]),
            ):
                result = trips.go("en")
            self.assertEqual(getattr(result["character"], stat), before + delta)
            self.advance(days=1)
        with self.sessions.begin() as session:
            session.get(Character, 1).energy = 9
        self.rejected(trips.go, "en")
        self.assertEqual(trips.today()["remaining"], 3)

    def test_cooldown_survives_beijing_midnight(self):
        self.clock.now.return_value = datetime(2026, 12, 11, 15, 50, tzinfo=UTC)
        with patch.object(trips, "random", return_value=0.30):
            self.assertIsNone(trips.go("en")["cards"][0]["encounter"])
        self.advance(minutes=10)
        self.assertEqual(trips.today(), {"cards": [], "remaining": 3, "cooldown": 1200})
        self.rejected(trips.go, "zh")
        self.advance(minutes=20)
        self.assertEqual(trips.today()["cooldown"], 0)

    def test_default_name_translates_but_an_identical_custom_name_does_not(self):
        self.assertFalse(trips.status("zh")["has_custom_name"])
        self.assertEqual(trips.status("en")["name"], "Wisp")
        named = trips.rename(trips.Rename(name="阿飘"), "zh")
        self.assertTrue(named["has_custom_name"])
        self.assertEqual(trips.status("en")["name"], "阿飘")

    def test_pet_names_feeding_and_levels(self):
        self.assertEqual(trips.status("zh")["name"], "阿飘")
        self.rejected(trips.rename, trips.Rename(name="  "), "en")
        trips.rename(trips.Rename(name="Echo"), "en")
        self.assertEqual(trips.status("zh")["name"], "Echo")
        self.rejected(trips.feed, "zh", trips.Feed(request_id=uuid4(), food="plum_cake"))
        for _ in range(3):
            state = trips.feed("en", trips.Feed(request_id=uuid4()))
        self.assertEqual((state["level"], state["exp"], state["feeds"]), (2, 0, 0))
        self.assertEqual(
            (state["character"].coins, state["character"].intimacy), (85, 26)
        )
        self.rejected(trips.feed, "en", trips.Feed(request_id=uuid4()))
        self.rejected(trips.play, "en")
        self.advance(days=1)
        with self.sessions.begin() as session:
            session.get(trips.GhostPet, 1).exp = 90
            for code in ("plum_cake", "homemade_plum_cake"):
                session.add(
                    ShopItem(user_id=1, item_type="food", item_code=code, owned=1)
                )
        for count in (1, 0):
            state = trips.feed("en", trips.Feed(request_id=uuid4(), food="plum_cake"))
            self.assertEqual(state["cakes"], count)
            self.assertEqual(state["character"].coins, 135)
        self.assertEqual(state["level"], 3)
        with self.sessions() as session:
            self.assertEqual(
                list(session.scalars(select(Achievement.code))), ["ghost3"]
            )

    def test_hide_and_seek_uses_server_deadline_and_single_use_targets(self):
        trips.status("en")
        with self.sessions.begin() as session:
            session.get(trips.GhostPet, 1).level = 3
        start = trips.play("en")
        self.advance(seconds=30)
        self.rejected(trips.play, "en", trips.Play(target=start["target"]))
        self.rejected(trips.play, "en")
        self.advance(days=1)
        state = trips.play("en")
        for hits in range(1, 6):
            target = trips.Play(target=state["target"])
            self.advance(seconds=5)
            state = trips.play("zh", target)
            self.assertEqual(trips.status("en")["hits"], hits)
            self.rejected(trips.play, "zh", target)
        self.assertEqual((state["character"].coins, state["character"].exp), (130, 20))
        self.assertIsNone(state["target"])
        self.rejected(trips.play, "en")
