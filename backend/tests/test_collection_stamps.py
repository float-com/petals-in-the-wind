import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import almanac, game, v2progress
from app.almanac import CollectionClaim, claim_collection, collection_status
from app.db import Base
from app.main import app  # noqa: F401 - register feature tables
from app.models import Character, User

TARGETS = {"outfit": [3, 6, 12], "food": [2, 4, 7], "ghost": [2, 3, 5], "encounter": [2, 4, 8]}


class CollectionStampTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(almanac, "SessionLocal", self.sessions))
        self.enterContext(patch.object(game, "SessionLocal", self.sessions))
        self.enterContext(patch.dict("os.environ", HUTAO_MODE="local"))
        with self.sessions.begin() as session:
            session.add(User(username=game.LOCAL_USERNAME))
            game.load_game(session)

    def collect(self, group, n):
        with self.sessions.begin() as session:
            c = game.load_game(session)
            for key in v2progress.COLLECTION[group][:n]:
                v2progress.collect(session, c, group, key)

    def test_all_twelve_stamps_and_coin_gifts_are_bilingual_and_one_time(self):
        for group, targets in TARGETS.items():
            self.collect(group, targets[-1])
        en = collection_status("en")
        zh = collection_status("zh")
        self.assertEqual((en["collected"], en["total"]), (32, 36))
        self.collect("encounter", 12)
        extended = collection_status("en")
        self.assertEqual(extended["collected"], 36)
        self.assertEqual(extended["milestones"], en["milestones"])
        start = game.get_character("en").coins
        credited = 0
        for group, targets in TARGETS.items():
            stamps = en["milestones"][group]
            self.assertEqual([stamp["target"] for stamp in stamps], targets)
            self.assertEqual([stamp["coins"] for stamp in stamps], [10, 20, 40])
            for index, stamp in enumerate(stamps):
                other = zh["milestones"][group][index]
                self.assertEqual(stamp["earned_at"], other["earned_at"])
                self.assertIsNotNone(stamp["earned_at"])
                self.assertIsNone(stamp["claimed_on"])
                for field in ("line", "name"):
                    self.assertRegex(other[field], "[\u4e00-\u9fff]")
                    self.assertRegex(stamp[field], "[A-Za-z]")
                    self.assertNotRegex(stamp[field], "[\u4e00-\u9fff]")
                claim = CollectionClaim(group=group, target=stamp["target"])
                result = claim_collection(claim, "zh")
                self.assertEqual(result["granted"], stamp["coins"])
                self.assertEqual(result["character"].message, other["line"])
                credited += stamp["coins"]
                retry = claim_collection(claim, "en")
                self.assertEqual(retry["granted"], 0)
                self.assertEqual(retry["character"].coins, start + credited)
                self.assertIsNone(retry["character"].message)
                self.assertIsNotNone(retry["collection"]["milestones"][group][index]["claimed_on"])
        self.assertEqual(credited, 280)
        self.assertEqual(game.get_character("zh").coins, start + 280)
        self.assertTrue(all(
            stamp["claimed_on"] for stamps in collection_status("zh")["milestones"].values()
            for stamp in stamps
        ))

    def test_old_unlock_dates_determine_stamp_dates_without_overwriting_anniversaries(self):
        then = datetime(2025, 3, 1, tzinfo=UTC)
        with self.sessions.begin() as session:
            c = game.load_game(session)
            p = v2progress.profile(session, c)
            p.milestones = {**p.milestones, "bond50": "2025-02-01"}
            for i, key in enumerate(("plum_cake", "tanghulu", "milk_tea")):
                v2progress.collect(session, c, "food", key, then - timedelta(days=i))
        stamps = collection_status("zh")["milestones"]["food"]
        self.assertEqual(stamps[0]["earned_at"], then - timedelta(days=1))
        self.assertIsNone(stamps[1]["line"])
        self.assertIsNone(stamps[1]["earned_at"])
        self.assertEqual(claim_collection(CollectionClaim(group="food", target=2), "en")["granted"], 10)
        with self.sessions() as session:
            p = session.scalar(select(v2progress.Progress))
            self.assertEqual(p.milestones["bond50"], "2025-02-01")
            self.assertIn("meet", p.milestones)

    def test_invalid_and_locked_claims_never_read_another_players_entries(self):
        for payload in ({"target": True}, {"group": "bogus"}, {"coins": 500}, {"user_id": 42}):
            with self.assertRaises(ValidationError):
                CollectionClaim.model_validate({"group": "food", "target": 2, **payload})
        with self.sessions.begin() as session:
            c = game.load_game(session)
            session.add(User(id=42, username="another"))
            for uid, key in ((42, "plum_cake"), (42, "milk_tea"), (c.user_id, "unknown")):
                session.add(v2progress.Collection(
                    user_id=uid, type="food", key=key, unlocked_at=datetime.now(UTC)
                ))
        self.collect("food", 1)
        before = game.get_character("zh").coins
        for target, status in ((1, 422), (2, 409)):
            for lang, pattern in (("en", "[A-Za-z]"), ("zh", "[\u4e00-\u9fff]")):
                with self.assertRaises(HTTPException) as error:
                    claim_collection(CollectionClaim(group="food", target=target), lang)
                self.assertEqual(error.exception.status_code, status)
                self.assertRegex(error.exception.detail, pattern)
        self.assertEqual(game.get_character("en").coins, before)

    def test_failed_transaction_does_not_spend_the_claim(self):
        self.collect("food", 2)
        claim = CollectionClaim(group="food", target=2)
        before = game.get_character("en").coins
        with patch.object(almanac, "snapshot", side_effect=RuntimeError("interrupted")):
            with self.assertRaises(RuntimeError):
                claim_collection(claim, "en")
        with self.sessions() as session:
            self.assertEqual(session.scalar(select(Character.coins)), before)
        self.assertEqual(claim_collection(claim, "en")["character"].coins, before + 10)
