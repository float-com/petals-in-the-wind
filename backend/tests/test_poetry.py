from unittest import TestCase
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import poetry
from app.models import User


class PoetryTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        for model in (User, poetry.PoetryBook):
            model.__table__.create(engine)
        self.sessions = sessionmaker(engine)
        self.enterContext(patch.object(poetry, "SessionLocal", self.sessions))
        self.clock = self.enterContext(patch.object(poetry, "time", return_value=1000))

    def paired(self, value):
        self.assertEqual(set(value), {"en", "zh"})
        self.assertRegex(value["zh"], "[一-鿿]")
        self.assertRegex(value["en"], "[A-Za-z]")

    def test_all_questions_and_poems_are_bilingual_with_distinct_answers(self):
        self.assertEqual(len(poetry.CATALOG), 6)
        for page in poetry.CATALOG.values():
            self.paired(page.title)
            self.assertEqual(len(page.lines), 4)
            for line in page.lines:
                self.paired(line)
            for question in page.questions:
                self.paired(question.prompt)
                self.paired(question.hint)
                choices = [question.answer, *question.distractors]
                for choice in choices:
                    self.paired(choice)
                for lang in ("en", "zh"):
                    self.assertEqual(len({c[lang] for c in choices}), 3)

    def test_challenges_progress_independently_and_only_two_correct_answers_unlock_a_page(self):
        initial = poetry.read_book()
        self.assertEqual(initial["poems"], [])
        self.assertNotIn("answer", initial["verse"])
        mistake = poetry.Answer(kind="verse", turn=0, choice=1)
        wrong = poetry.answer(mistake, "en")
        self.paired(wrong["verse"]["hint"])
        self.assertEqual(wrong["verse"]["part"], 1)
        self.assertEqual(wrong, poetry.answer(mistake, "zh"))
        first = poetry.answer(poetry.Answer(kind="verse", turn=1, choice=0), "zh")
        self.assertEqual(first["verse"]["part"], 2)
        self.assertEqual(first["riddle"], initial["riddle"])
        self.assertEqual(first["poems"], [])
        self.assertEqual(poetry.read_book()["verse"], first["verse"])
        second = poetry.Answer(kind="verse", turn=2, choice=2)
        result = poetry.answer(second, "en")
        self.assertEqual(result, poetry.answer(second, "zh"))
        self.assertTrue(result["result"]["added"])
        self.assertEqual(result["poems"], [poetry.VERSES[0].poem()])
        for stale in [mistake, second.model_copy(update={"choice": 0})]:
            for locale in ("en", "zh"):
                with self.assertRaises(HTTPException) as error:
                    poetry.answer(stale, locale)
                self.assertEqual(error.exception.status_code, 409)
                self.assertEqual(error.exception.detail.isascii(), locale == "en")
        with patch.object(poetry, "lock_player", return_value=200):
            self.assertEqual(poetry.read_book(), initial)
        with self.sessions() as session:
            self.assertEqual(len(session.scalar(select(poetry.PoetryBook)).progress["recent"]), 3)

    def test_replays_never_add_duplicates_or_store_translated_copies(self):
        for solved in range(12):
            for kind in ("verse", "riddle"):
                _, _, choice = poetry.question(kind, solved)
                result = poetry.answer(poetry.Answer(kind=kind, turn=solved, choice=choice), "zh")
                self.assertTrue(result["result"]["correct"])
                self.assertEqual(result["result"]["added"], solved < 6 and solved % 2 == 1)
        poems = poetry.read_book()["poems"]
        self.assertEqual(len(poems), 6)
        self.assertEqual({p["id"] for p in poems}, set(poetry.CATALOG))
        with self.sessions() as session:
            self.assertNotIn("lines", str(session.scalar(select(poetry.PoetryBook)).progress))

    def test_new_answers_are_rate_limited_but_the_last_turn_can_be_retried(self):
        for turn in range(30):
            request = poetry.Answer(kind="riddle", turn=turn, choice=2)
            result = poetry.answer(request, "en")
        new = poetry.Answer(kind="verse", turn=0, choice=0)
        for locale in ("zh", "en"):
            with self.assertRaises(HTTPException) as error:
                poetry.answer(new, locale)
            self.assertEqual(error.exception.status_code, 429)
            self.assertEqual(error.exception.detail.isascii(), locale == "en")
        self.assertEqual(poetry.answer(request, "en"), result)
        self.clock.return_value += 60
        self.assertEqual(poetry.answer(new, "zh")["verse"]["part"], 2)
        for invalid in [{"choice": True}, {"turn": -1}, {"choice": 3}, {"unlocked": ["boat-lamp"]}]:
            with self.assertRaises(ValidationError):
                poetry.Answer.model_validate({**new.model_dump(), **invalid})
