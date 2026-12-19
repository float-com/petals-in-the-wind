import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import focus, game
from app.db import Base
from app.models import Character


class StudyTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in [focus, game]:
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.now = datetime(2026, 1, 2, 10, tzinfo=UTC)
        clock = self.enterContext(patch.object(focus, "datetime"))
        clock.now.side_effect = lambda zone: self.now

    def command(self, state, action, locale="en"):
        command = focus.Command(action=action, token=state["token"], revision=state["revision"])
        return focus.control(command, locale)

    def stats(self):
        with self.sessions() as session:
            player = session.scalar(select(Character))
            return player.exp, player.mood

    def test_paused_time_stale_command_cancel_and_cross_session(self):
        first = focus.start()
        self.assertEqual(first, focus.start())
        self.assertEqual(first["remaining"], 1500)
        self.now += timedelta(seconds=200)
        paused = self.command(first, "pause")
        self.now += timedelta(hours=2)
        self.assertEqual(self.command(first, "pause"), paused)
        self.assertEqual(self.command(paused, "finish"), paused)
        resumed = self.command(paused, "resume")
        self.assertEqual(resumed["remaining"], 1300)
        self.assertEqual(self.command(first, "stop"), resumed)
        self.assertEqual(self.command(resumed, "stop")["state"], "stopped")
        self.assertNotEqual(first["token"], focus.start()["token"])
        for lang, part in [("zh", "更换"), ("en", "changed")]:
            with self.assertRaises(HTTPException) as caught:
                self.command({**first, "token": str(uuid4())}, "finish", lang)
            self.assertIn(part, caught.exception.detail)
        self.assertEqual(self.stats()[0], 0)

    def test_completion_requires_duration_and_reward_is_capped_per_game_day(self):
        first = focus.start()
        exp, mood = self.stats()
        self.assertEqual(self.command(first, "finish")["state"], "running")
        for i in range(4):
            timer = focus.start()
            self.now += timedelta(seconds=1500)
            result = self.command(timer, "finish")
            self.assertEqual(result["rewarded"], i < 3)
            self.assertEqual(self.command(timer, "finish")["state"], "finished")
            self.assertEqual(self.stats(), (exp + min(i + 1, 3) * 5, mood + min(i + 1, 3) * 3))
        for lang, part in [("en", "Studied together"), ("zh", "专注自习")]:
            self.assertIn(part, game.get_diary(lang)[0].content)
        timer = focus.start()
        self.now += timedelta(days=1)
        self.assertEqual(self.command(timer, "finish")["rewards_left"], 2)
