from datetime import UTC, datetime, timedelta
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game, letters, secret_awards, side_stories, titles
from app.db import Base
from app.hidden_catalog import SEALS
from app.models import Achievement, Diary, GameRecord, Outing, Photo, StoryEnding
from app.rewards import achievement_view
from app.v2progress import Collection, Progress


def stories(uid, at):
    return [
        StoryEnding(user_id=uid, chapter=n, branch="finish" if n in (9, 13, 17) else "secret",
                    created_at=at) for n in range(6, 18)
    ]


def legacy(uid):
    now = datetime.now(UTC)
    day = game.local_date() - timedelta(days=1)
    data = {
        "rhythm": {"notes": [{}] * 32, "best_combo": 32},
        "merge": {"cells": [2048] + [0] * 15},
        "memory": {"flips": [1] * 20},
    }
    return [
        *stories(uid, now),
        Diary(user_id=uid, date=day, notes=[secret_awards.STUDY_NOTE] * 3, content="study"),
        *(GameRecord(user_id=uid, game_type=kind, details=data.get(kind), played_at=now,
                     score=6 if kind == "memory" else 0) for kind in secret_awards.GAME_SET),
        *(Collection(user_id=uid, type="bouquet", key=pair, unlocked_at=now)
          for pair in ("red_ink", "red_snow", "snow_ink")),
        *(Photo(user_id=uid, token=uuid4().hex, date=day, outfit=outfit, background="hall",
                weather="sun", line_id=1, created_at=now) for outfit in ("default", "pajamas", "gothic")),
        *(Outing(user_id=uid, date=day, location=place, line=0, coins_delta=0, intimacy_delta=0,
                 created_at=now) for place in ("hill", "market", "bridge", "harbor")),
    ]


class SecretAwards(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, letters, side_stories, titles):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        with self.sessions.begin() as session:
            c = game.load_game(session)
            self.uid, self.coins = c.user_id, c.coins

    def test_unearned_has_just_a_hint_and_a_sealed_title(self):
        self.assertEqual(len(SEALS), 12)
        for i, lang in enumerate(("zh", "en")):
            sealed = titles.list_titles(lang)["titles"]
            for code, seal in SEALS.items():
                masked = achievement_view(code, None, lang)
                self.assertTrue(masked.secret)
                self.assertEqual(masked.description, seal.hint[i])
                self.assertNotEqual(masked.name, seal.name[i])
                self.assertNotEqual(sealed[code], seal.title[i])
                self.assertEqual(achievement_view(code, datetime.now(UTC), lang).name, seal.name[i])

    def test_once_per_save_backfill_seals_and_wear_them_without_repaying(self):
        with self.sessions.begin() as db:
            db.get(Progress, self.uid).counts = {"cook": 1}
            db.add_all(legacy(self.uid))
        for _ in range(2):
            with self.sessions.begin() as db:
                c = game.load_game(db)
                self.assertEqual(c.coins, self.coins + sum(s.reward for s in SEALS.values()))
                self.assertEqual(db.get(Progress, self.uid).counts["cook"], 1)
                self.assertEqual(set(db.scalars(select(Achievement.code))), set(SEALS))
        for i, (code, seal) in enumerate(SEALS.items()):
            wear = titles.TitleInput(code=code, revision=i)
            reply = titles.wear_title(wear, "zh")
            self.assertEqual(reply, titles.wear_title(wear, "zh"))
            self.assertEqual(reply["titles"][code], seal.title[0])
            self.assertEqual(titles.list_titles("en")["selected"], code)
        with self.sessions.begin() as db:
            self.assertEqual(game.load_game(db).coins, c.coins)

    def test_titles_can_read_a_legacy_save_before_the_badges_load(self):
        with self.sessions.begin() as db:
            db.get(Progress, self.uid).counts = {}
            db.add_all(legacy(self.uid))
        names = titles.list_titles("en")["titles"]
        self.assertEqual({key: names[key] for key in SEALS}, {key: seal.title[1] for key, seal in SEALS.items()})
        self.assertEqual(sum(a.secret and a.unlocked_at is not None for a in game.get_achievements("zh")), 12)
        self.assertEqual(game.get_character("en").coins, self.coins + sum(s.reward for s in SEALS.values()))

    def test_no_foreign_unsettled_or_deleted_evidence(self):
        with self.sessions.begin() as db:
            db.get(Progress, self.uid).counts = {}
            db.add_all(legacy(self.uid + 1))
            for row in legacy(self.uid):
                if isinstance(row, GameRecord):
                    row.played_at = None
                    db.add(row)
                if isinstance(row, Photo):
                    row.deleted = row.outfit == "gothic"
                    db.add(row)
        self.assertEqual(game.get_character("en").coins, self.coins)
        self.assertFalse(any(a.secret and a.unlocked_at for a in game.get_achievements("zh")))

    def test_letters_can_be_last_and_replays_pay_nothing(self):
        with self.sessions.begin() as db:
            db.add_all([e for e in stories(self.uid, datetime.now(UTC)) if e.chapter >= 10])
        for n in range(6, 9):
            letters.save_letter(letters.LetterRequest(chapter=n, action="b"), "en")
            found = letters.save_letter(letters.LetterRequest(chapter=n, action="secret"), "en")
        self.assertIn("nine_secrets", [a.code for a in found.character.achievements])
        end = letters.LetterRequest(chapter=9, action="finish")
        chapter = letters.save_letter(end, "zh")
        self.assertIn("three_books", [a.code for a in chapter.character.achievements])
        self.assertIsNone(letters.save_letter(end, "zh").character)
        self.assertEqual(game.get_character("en").coins, self.coins + 66 + 80)

    def test_game_thresholds_do_not_depend_on_untrusted_scores(self):
        codes = lambda kind, score, details: set(secret_awards.round_codes(kind, score, details))
        self.assertFalse(codes("merge", 9999, {"cells": [256]}))
        self.assertEqual(codes("merge", 0, {"cells": [512]}), {"wisp_stack"})
        self.assertFalse(codes("rhythm", 4800, {"best_combo": 47, "notes": [0] * 48}))
        self.assertTrue(codes("rhythm", 2880, {"best_combo": 48, "notes": [0] * 48}))
        self.assertFalse(codes("memory", 6, {"flips": [0] * 22}))
        self.assertFalse(codes("memory", 5, {"flips": [0] * 12}))
        self.assertTrue(codes("memory", 6, {"flips": [0] * 12}))
