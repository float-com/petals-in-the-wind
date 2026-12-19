from datetime import UTC, datetime, timedelta
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game, minigames as games, rhythm
from app.db import Base
from app.main import app
from app.models import GameRecord


class RhythmTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, games):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.now = datetime.now(game.LOCAL_ZONE).replace(hour=10, minute=0).astimezone(UTC)
        self.clock = self.enterContext(patch.object(games, "now_utc", return_value=self.now))
        self.request = games.StartRound(game_type="rhythm", difficulty="calm", request_id=uuid4())
        self.round = games.start_round(self.request, "en")
        self.play = games.PlayRound(game_type="rhythm", round_id=self.round.round_id)

    def tap(self, i=0, delay=0, wrong=False):
        note = self.round.chart.notes[i]
        return rhythm.Tap(round_id=self.round.round_id, index=i, lane=(note.lane + int(wrong)) % 4,
                          offset_ms=note.at + delay)

    def test_both_charts_have_non_overlapping_windows_in_all_lanes(self):
        self.assertIn("/api/games/rhythm/tap", app.openapi()["paths"])
        for key, count in (("calm", 32), ("flurry", 48)):
            chart = rhythm.compose(key, "a" * 32)
            self.assertEqual(chart, rhythm.compose(key, "a" * 32))
            notes = chart["notes"]
            self.assertEqual(len(notes), count)
            self.assertEqual({note["lane"] for note in notes}, set(range(4)))
            self.assertTrue(all(0 <= note["pitch"] < 8 for note in notes))
            self.assertTrue(all(b["at"] - a["at"] > 2 * chart["good_ms"] for a, b in zip(notes, notes[1:])))
            for delay, expected in ((0, "perfect"), (chart["perfect_ms"], "perfect"),
                                    (chart["perfect_ms"] + 1, "good"), (chart["good_ms"], "good"),
                                    (chart["good_ms"] + 1, "miss")):
                for sign in (-1, 1):
                    self.assertEqual(rhythm.classify(chart, notes[0], notes[0]["lane"],
                                                    notes[0]["at"] + delay * sign), expected)

    def test_perfect_combo_replays_and_receipts(self):
        rid = self.round.round_id
        self.assertEqual(games.start_round(self.request, "zh").round_id, rid)
        for i in range(32):
            tap = self.tap(i)
            self.clock.return_value = self.now + timedelta(milliseconds=tap.offset_ms + 60)
            result = games.tap_note(tap, "zh")
            self.assertEqual(result["grade"], "perfect")
            self.assertEqual(games.tap_note(tap, "en"), result)
        self.assertEqual(len(games.start_round(self.request, "en").chart.grades), 32)
        with self.assertRaises(HTTPException):
            games.play_round(self.play, "en")
        self.clock.return_value = self.now + timedelta(seconds=23)
        result = games.play_round(self.play, "en")
        self.assertEqual((result.score, result.coins_earned, result.exp_earned, result.best_combo),
                         (3200, 37, 8, 32))
        retry = games.play_round(self.play, "zh")
        self.assertEqual([(a.code, a.reward) for a in result.character.achievements], [("lantern_chain", 40)])
        self.assertEqual(retry.character.achievements, [])
        self.assertEqual(retry.grades, result.grades)
        self.assertEqual(retry.character.coins, result.character.coins)
        self.assertEqual(retry.character.exp, result.character.exp)
        self.assertEqual(retry.outcome, "win")
        with self.assertRaises(HTTPException):
            games.tap_note(tap, "zh")
        with self.assertRaises(HTTPException):
            games.start_round(self.request, "zh")

    def test_future_old_wrong_lane_and_forged_results(self):
        with self.assertRaises(HTTPException):
            games.tap_note(self.tap(), "zh")
        self.clock.return_value = self.now + timedelta(milliseconds=2500)
        with self.assertRaises(HTTPException):
            games.tap_note(self.tap(delay=149), "en")
        with self.assertRaises(HTTPException):
            games.tap_note(self.tap().model_copy(update={"index": 35}), "en")
        self.assertEqual(games.tap_note(self.tap(wrong=True), "en")["grade"], "miss")
        with self.assertRaises(HTTPException):
            games.tap_note(self.tap(), "zh")
        self.clock.return_value = self.now + timedelta(milliseconds=7000)
        with self.assertRaises(HTTPException):
            games.tap_note(self.tap(1), "en")
        self.assertEqual(games.tap_note(self.tap(7, 120), "zh")["grade"], "good")
        for bad in ({"lane": True}, {"lane": 4}, {"offset_ms": -1}, {"index": 48}, {"grade": "perfect"}):
            with self.assertRaises(ValidationError):
                rhythm.Tap.model_validate(self.tap().model_dump() | bad)
        with self.assertRaises(ValidationError):
            games.PlayRound.model_validate(self.play.model_dump() | {"hits": ["fake"]})
        with self.assertRaises(ValidationError):
            games.PlayRound.model_validate(self.play.model_dump() | {"score": 999})
        self.clock.return_value = self.now + timedelta(seconds=23)
        result = games.play_round(self.play, "en")
        self.assertEqual((result.outcome, result.score, result.grades.miss, result.best_combo), ("loss", 60, 31, 1))
        self.assertEqual(games.play_round(self.play, "zh").outcome, "loss")

    def test_expiry_and_three_plays_shared_between_modes(self):
        self.clock.return_value = self.now + timedelta(seconds=120)
        with self.assertRaises(HTTPException):
            games.play_round(self.play, "zh")
        for difficulty in ("flurry", "calm", "flurry"):
            start = games.StartRound(game_type="rhythm", difficulty=difficulty, request_id=uuid4())
            round_ = games.start_round(start, "en")
            self.clock.return_value += timedelta(seconds=round_.duration_seconds)
            games.play_round(games.PlayRound(game_type="rhythm", round_id=round_.round_id), "zh")
        with self.assertRaises(HTTPException):
            games.start_round(start.model_copy(update={"request_id": uuid4()}), "zh")
        with self.sessions() as db:
            self.assertEqual(len(db.scalars(select(GameRecord).where(GameRecord.played_at.is_not(None))).all()), 3)
        self.clock.return_value += timedelta(days=1)
        self.assertIsNotNone(games.start_round(start.model_copy(update={"request_id": uuid4()}), "en"))
