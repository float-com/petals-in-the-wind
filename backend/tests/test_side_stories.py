from datetime import timedelta
from unittest import TestCase
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import chat, game, letters, side_stories as books
from app.db import Base
from app.life_records import LifeMemory
from app.life_text import label
from app.models import Achievement, StoryEnding, StoryTrail, User


class FireflyTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, letters, books):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))

    def read(self):
        return books.get_book("fireflies")

    def turn(self, chapter, action, revision=None):
        if revision is None:
            revision = self.read().revision
        return books.save_turn("fireflies", books.Turn(
            chapter=chapter, action=action, revision=revision), "zh")

    def test_locked_acts_stale_trails_and_exact_retries(self):
        self.assertEqual(self.read().unlocked, [10])
        for n, action in [(10, "finish"), (11, "secret"), (12, "a"), (13, "a"), (13, "finish")]:
            with self.assertRaises(HTTPException):
                self.turn(n, action)
        for wrong in [dict(chapter=True), dict(chapter=9), dict(action="hidden"),
                      dict(revision=False), dict(revision=-1), dict(ready=True)]:
            with self.assertRaises(ValidationError):
                books.Turn.model_validate(dict(chapter=10, action="b", revision=0) | wrong)
        first = self.turn(10, "secret")
        self.assertEqual(first.unlocked, [10])
        self.assertEqual(self.turn(10, "secret", 0), first)
        second = self.turn(10, "b")
        with self.assertRaises(HTTPException) as err:
            self.turn(10, "a", 1)
        self.assertEqual(err.exception.status_code, 409)
        self.assertEqual(self.read(), second)

    def test_normal_ending_then_true_ending_survives_rereading(self):
        letters_before = letters.get_letters()
        with self.sessions.begin() as db:
            coins = game.load_game(db).coins
        for n, choice in enumerate("aaa", 10):
            self.turn(n, choice)
        normal = self.turn(13, "finish")
        self.assertTrue(normal.finished)
        self.assertFalse(normal.true_ending)
        for n in range(10, 13):
            self.turn(n, "secret")
        self.assertFalse(self.turn(10, "b").ready)
        ready = self.turn(12, "b")
        self.assertTrue(ready.ready)
        self.assertFalse(ready.true_ending)
        with self.assertRaises(HTTPException):
            self.turn(13, "finish", normal.revision)
        final = self.turn(13, "finish")
        self.assertTrue(final.true_ending)
        self.assertEqual(self.turn(13, "finish", ready.revision), final)
        self.assertTrue(self.turn(12, "a").true_ending)
        self.assertEqual(letters.get_letters(), letters_before)
        self.assertEqual(game.get_diary("en")[0].content.count("Home at Both Ends"), 1)
        self.assertEqual(game.get_diary("zh")[0].content.count("一条路，两头家"), 1)
        with self.sessions.begin() as db:
            self.assertEqual(game.load_game(db).coins, coins)
            marks = db.scalars(select(StoryEnding)).all()
            self.assertEqual(len(marks), 10)
            memories = db.scalars(select(LifeMemory).where(LifeMemory.kind == "story")).all()
            self.assertEqual(len(memories), 9)
            for memory in memories:
                for lang in ("zh", "en"):
                    self.assertNotEqual(label("story", memory.key, lang), memory.key)
            other = User(username="other")
            db.add(other)
            db.flush()
            self.assertEqual(books.progress(*books.read(db, other.id, "fireflies")).unlocked, [10])

    def test_daily_rechoose_limit_rollover_and_rollback(self):
        with patch.object(game, "record_activity", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.turn(10, "b")
        self.assertEqual(self.read().revision, 0)
        self.turn(10, "b")
        with self.sessions.begin() as db:
            db.scalar(select(StoryTrail)).changes = 48
        self.assertEqual(self.turn(10, "b").revision, 1)
        self.turn(10, "secret")
        with self.assertRaises(HTTPException) as err:
            self.turn(10, "a")
        self.assertEqual(err.exception.status_code, 429)
        with self.sessions.begin() as db:
            db.scalar(select(StoryTrail)).day -= timedelta(days=1)
        self.assertEqual(self.turn(10, "a").choices[10], ["a", "b"])

    def test_clue_prompts_reach_specific_dialogue_in_both_languages(self):
        topics = {10: "signpost", 11: "bridge_bell", 12: "blue_lamp",
                  14: "harbor_stamp", 15: "oar", 16: "upside_lamp"}
        for number, topic in topics.items():
            for language in ("zh", "en"):
                word = label("story", f"{number}secret", language)
                self.assertEqual(chat.categorize_message(word), topic)
                self.assertGreaterEqual(len(chat.CHAT_LINES[language][topic]), 3)

    def test_lantern_trail_is_independent_and_the_badge_is_paid_once(self):
        def lantern(chapter, action, revision=None):
            if revision is None:
                revision = books.get_book("lanterns").revision
            return books.save_turn("lanterns", books.Turn(
                chapter=chapter, action=action, revision=revision), "en")

        original = self.turn(10, "b")
        for method, n in [(self.turn, 14), (lantern, 10), (lantern, 15)]:
            with self.assertRaises(HTTPException):
                method(n, "a")
        with self.sessions.begin() as db:
            coins = game.load_game(db).coins
        for n in range(14, 17):
            lantern(n, "a")
        self.assertFalse(lantern(17, "finish").true_ending)
        for n in range(14, 17):
            self.assertFalse(lantern(n, "secret").ready)
        ready = lantern(15, "b")
        self.assertTrue(ready.ready)
        with patch.object(books, "unlock_achievement", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                lantern(17, "finish")
        self.assertEqual(books.get_book("lanterns"), ready)
        result = lantern(17, "finish")
        self.assertTrue(result.true_ending)
        self.assertEqual(result.character.coins, coins + 60)
        self.assertIn("harbor_lights", [a.code for a in result.character.achievements])
        self.assertIsNone(lantern(17, "finish", ready.revision).character)
        self.assertTrue(lantern(15, "a").true_ending)
        self.assertEqual(self.read(), original)
        with self.sessions.begin() as db:
            self.assertEqual(game.load_game(db).coins, coins + 60)
            self.assertEqual(len(db.scalars(select(Achievement).where(Achievement.code == "harbor_lights")).all()), 1)
            for row in db.scalars(select(LifeMemory).where(LifeMemory.kind == "story")):
                for lang in ("zh", "en"):
                    self.assertNotEqual(label("story", row.key, lang), row.key)
