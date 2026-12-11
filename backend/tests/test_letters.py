import unittest
from unittest.mock import patch

from app import albumstory, game, letters
from app.db import Base
from app.main import app
from app.models import Character, Diary
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, event, select
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import sessionmaker


class LetterTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, albumstory, letters):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))

    def save(self, chapter, action, lang="en"):
        body = letters.LetterRequest(chapter=chapter, action=action)
        return letters.save_letter(body, lang)

    def test_letters_are_open_from_the_start_but_secrets_do_not_unlock_chapters(self):
        routes = app.openapi()["paths"]["/api/story/letters"]
        self.assertEqual(set(routes), {"get", "post"})
        state = letters.get_letters()
        self.assertEqual(state.unlocked, [6])
        self.assertEqual(state.choices, {"6": [], "7": [], "8": []})
        self.assertEqual(state.latest, {})
        self.assertEqual(state.secrets, [])
        self.assertFalse(state.finished)
        first = self.save(6, "secret")
        self.assertEqual(first.secrets, [6])
        self.assertEqual(first.unlocked, [6])
        self.assertEqual(self.save(6, "secret"), first)
        for n, action, locale in [
            (7, "a", "en"),
            (8, "secret", "zh"),
            (9, "finish", "zh"),
        ]:
            with self.subTest(chapter=n), self.assertRaises(HTTPException) as error:
                self.save(n, action, locale)
            self.assertEqual(error.exception.status_code, 409)
            self.assertIn("锁" if locale == "zh" else "locked", error.exception.detail)
        self.assertEqual(letters.get_letters(), first)
        with self.sessions() as session:
            self.assertEqual(session.scalar(select(Diary)).notes, [])

    def test_invalid_actions_are_rejected_before_any_save(self):
        for chapter, action in [
            (5, "a"),
            (10, "a"),
            (6, "finish"),
            (7, "c"),
            (9, "secret"),
            (9, "b"),
            ("6", "a"),
            (6.0, "a"),
            (True, "b"),
        ]:
            with (
                self.subTest(chapter=chapter, action=action),
                self.assertRaises(ValidationError),
            ):
                self.save(chapter, action)

    def test_postgres_profile_lock_precedes_story_queries_on_reads_and_writes(self):
        letters.get_letters()
        sql = []

        @event.listens_for(self.sessions, "do_orm_execute")
        def capture_statement(ctx):
            if ctx.is_select:
                sql.append(str(ctx.statement.compile(dialect=postgresql.dialect())))

        for request in (letters.get_letters, lambda: self.save(6, "a")):
            sql.clear()
            request()
            self.assertIn("FROM users", sql[0])
            self.assertIn("FOR UPDATE", sql[0])
            self.assertTrue(any("FROM story_endings" in q for q in sql[1:]))

    def test_failed_diary_write_rolls_back_the_entire_choice(self):
        before = self.save(6, "secret")

        def fail_after_flush(session, character, note):
            session.flush()
            raise RuntimeError("diary write failed")

        with (
            patch.object(game, "record_activity", fail_after_flush),
            self.assertRaisesRegex(RuntimeError, "diary write failed"),
        ):
            self.save(6, "b")
        self.assertEqual(letters.get_letters(), before)
        self.assertEqual(self.save(6, "a").choices["6"], ["a"])
        self.assertEqual(
            game.get_diary("en")[0].content.count("The Cats Who Never Blink"), 1
        )

    def test_collecting_all_letters_does_not_count_toward_the_original_true_ending(
        self,
    ):
        with self.sessions.begin() as session:
            character = game.load_game(session)
            character.intimacy = 100
            character.streak = 7
            character.last_sign_in = game.local_date()
        for n in (6, 7, 8):
            for action in ("a", "b", "secret"):
                self.save(n, action)
        letters_before = self.save(9, "finish")
        with self.sessions.begin() as session:
            keys = albumstory.unlock_branches(session, game.load_game(session))
            self.assertEqual(keys, {(4, "open")})

        def read(chapter, branch):
            body = albumstory.StoryRequest(chapter=chapter, branch=branch)
            return albumstory.read_story(body, "en")["coins_earned"]

        # The first chapter-five read still awards the existing story5 achievement.
        for n, branch, reward in [(4, "a", 0), (5, "a", 100), (5, "b", 0)]:
            self.assertEqual(read(n, branch), reward)
            self.assertFalse(albumstory.story_endings()["true_ending"])
        self.assertEqual(read(4, "b"), 100)
        self.assertEqual(read(4, "b"), 0)
        self.assertTrue(albumstory.story_endings()["true_ending"])
        self.assertEqual(letters.get_letters(), letters_before)

    def test_replay_remembers_both_branches_and_latest_choice_after_the_epilogue(self):
        self.assertEqual(self.save(6, "b").unlocked, [6, 7])
        self.assertEqual(self.save(7, "a").unlocked, [6, 7, 8])
        self.assertEqual(self.save(8, "secret").unlocked, [6, 7, 8])
        state = self.save(8, "a")
        self.assertEqual(state.unlocked, [6, 7, 8, 9])
        self.assertEqual(state.latest, {"6": "b", "7": "a", "8": "a"})
        self.assertFalse(state.finished)
        self.assertTrue(self.save(9, "finish").finished)
        self.assertEqual(self.save(6, "a").choices["6"], ["a", "b"])
        self.assertEqual(self.save(6, "b").latest["6"], "b")
        self.assertEqual(self.save(6, "a").latest["6"], "a")
        self.save(7, "secret")
        self.save(6, "secret")
        final = self.save(9, "finish")
        self.assertEqual(final, letters.get_letters())
        self.assertEqual(final.latest, {"6": "a", "7": "a", "8": "a"})
        self.assertEqual(final.choices, {"6": ["a", "b"], "7": ["a"], "8": ["a"]})
        self.assertEqual(final.secrets, [6, 7, 8])
        self.assertTrue(final.finished)

    def test_no_rewards_or_main_story_changes_and_diary_localizes_once(self):
        with self.sessions.begin() as session:
            character = game.load_game(session)
            character.intimacy = 100
            character.streak = 7
            character.last_sign_in = game.local_date()
        for n in (4, 5):
            albumstory.read_story(albumstory.StoryRequest(chapter=n, branch="a"), "en")
        wall = albumstory.story_endings()
        self.assertEqual(wall["endings"], ["4a", "5a"])
        before = game.get_character("zh")
        self.assertEqual(letters.get_letters().latest, {})
        for chapter in (6, 7, 8):
            for action in ("secret", "a", "b", "a", "a"):
                self.save(chapter, action, "zh")
        self.save(9, "finish")
        self.save(9, "finish")
        self.assertEqual(albumstory.story_endings(), wall)
        with self.sessions() as session:
            after = session.scalar(select(Character))
            self.assertEqual(
                (after.level, after.exp, after.coins),
                (before.level, before.exp, before.coins),
            )
        en = game.get_diary("en")[0].content
        zh = game.get_diary("zh")[0].content
        for title in (
            "The Cats Who Never Blink",
            "A Stitch in the Brim",
            "A Reply from Wuwang Hill",
            "The 77th Letter",
        ):
            self.assertEqual(en.count(title), 1)
        for title in ("不肯眨眼的猫", "帽檐里的一针", "无妄坡的回信", "第七十七封信"):
            self.assertEqual(zh.count(title), 1)
        self.assertNotRegex(en, r"[一-龥]|@v2/")
        self.assertNotIn("@v2/", zh)
