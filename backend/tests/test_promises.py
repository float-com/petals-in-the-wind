import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app import life
from app.db import Base
from app.game_clock import utc
from app.life_records import LifeMemory, LifeProfile
from app.models import Character, Item, User
from app.promises import PromiseRequest, ReturnPromise


class PromiseTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(life, "SessionLocal", self.db))
        self.now = datetime(2026, 12, 5, 15, 55, tzinfo=UTC)
        self.enterContext(patch.object(life, "clock", side_effect=lambda: self.now))

    def visit(self, token=None, phase="enter", locale="en"):
        return life.visit(life.VisitRequest(visit_id=token or uuid4(), phase=phase), locale)

    def make(self, kind, token=None, locale="en"):
        return life.make_promise(PromiseRequest(kind=kind, request_id=token or uuid4()), locale)

    def test_four_promises_are_localized_and_only_remembered_on_return(self):
        self.visit()
        for kind, zh, en in (
            ("cake", "梅花糕", "plum cake"),
            ("rain", "听雨", "rain"),
            ("walk", "吃虎岩", "Chihu Rock"),
            ("poem", "诗", "verses"),
        ):
            with self.subTest(kind=kind):
                active = self.make(kind)["promise"]
                self.assertEqual(active, {"kind": kind, "created_at": self.now})
                self.assertEqual(life.status("zh")["promise"], active)
                self.now += timedelta(minutes=30)
                self.assertEqual(life.status("en")["promise"], active)
                before = life.memories("en")["memories"]
                self.assertFalse(any(m["kind"] == "promise" and m["key"] == kind for m in before))
                arrival = self.visit(locale="zh")
                self.assertIsNone(arrival["promise"])
                self.assertEqual(arrival["greeting"]["kind"], "short")
                self.assertEqual(arrival["greeting"]["promise"], kind)
                self.assertIn(zh, arrival["memories"][0]["label"])
                memory = life.memories("en")["memories"][0]
                self.assertIn(en, memory["label"])
                self.assertEqual(memory["kind"], "promise")
                self.assertEqual(memory["count"], 1)
                self.assertEqual(memory["last_at"], self.now)
                self.assertEqual(arrival["days"], 0)
                self.assertEqual(arrival["categories"], [])
        with self.db() as session:
            self.assertIsNone(session.scalar(select(Character)))
            self.assertIsNone(session.scalar(select(Item)))

    def test_live_tab_short_returns_stale_heartbeats_and_visit_replay(self):
        token = uuid4()
        self.visit(token)
        self.make("rain")
        for _ in range(61):
            self.now += timedelta(seconds=30)
            self.visit(token, "stay")
        self.assertEqual(self.visit()["promise"]["kind"], "rain")
        self.visit(token, "leave")
        self.now += timedelta(minutes=29, seconds=59)
        earlier = uuid4()
        self.assertEqual(self.visit(earlier)["promise"]["kind"], "rain")
        self.now += timedelta(minutes=30)
        for phase in ("stay", "leave", "enter"):
            expired = self.visit(earlier, phase)
            self.assertTrue(expired["visit_expired"])
            self.assertEqual(expired["promise"]["kind"], "rain")
        fresh = uuid4()
        self.assertEqual(self.visit(fresh)["greeting"]["promise"], "rain")
        self.assertIsNone(self.visit(fresh)["greeting"])
        self.assertIsNone(self.visit()["greeting"])
        self.assertEqual(life.memories("en")["memories"][0]["count"], 1)

    def test_open_quota_and_request_key_survive_retries_and_fulfillment(self):
        first = uuid4()
        saved = self.make("cake", first)
        self.now += timedelta(minutes=20)
        self.assertEqual(self.make("cake", first), saved)
        for locale, conflict, open_note in (("en", "different", "last"), ("zh", "写过", "赴")):
            for token, word in ((first, conflict), (uuid4(), open_note)):
                with self.assertRaises(HTTPException) as exc:
                    self.make("walk", token, locale)
                self.assertEqual(exc.exception.status_code, 409)
                self.assertIn(word, exc.exception.detail)
        self.now += timedelta(minutes=10)
        self.assertEqual(self.visit()["greeting"]["promise"], "cake")
        self.assertIsNone(self.make("cake", first)["promise"])
        self.make("cake")
        self.now += timedelta(days=1)
        repeat = self.visit()
        self.assertEqual(repeat["greeting"]["promise"], "cake")
        self.assertEqual(repeat["memories"][0]["count"], 2)
        with self.db() as session:
            self.assertEqual(session.scalar(select(func.count()).select_from(ReturnPromise)), 2)
            self.assertEqual(utc(session.get(ReturnPromise, (1, str(first))).fulfilled_at),
                             self.now - timedelta(days=1))

    def test_muted_greetings_keep_promise_in_private_memories_only(self):
        self.visit()
        life.preferences(life.Settings(greetings=False), "en")
        self.make("poem")
        self.now += timedelta(hours=3)
        result = self.visit()
        self.assertIsNone(result["greeting"])
        self.assertIsNone(result["promise"])
        self.assertEqual(result["memories"][0]["key"], "poem")
        self.assertEqual(result["days"], 0)

    def test_locked_player_scope_and_atomic_memory_write(self):
        with self.db.begin() as session:
            session.add_all([User(id=i, username=f"visitor{i}") for i in (1, 2)])
        key = uuid4()
        with patch.object(life, "lock_player", return_value=1) as lock:
            self.make("cake", key)
            lock.assert_called_once()
        with patch.object(life, "lock_player", return_value=2):
            self.make("rain", key)
            self.now += timedelta(minutes=30)
            self.assertEqual(self.visit()["greeting"]["promise"], "rain")
        with patch.object(life, "lock_player", return_value=1):
            with patch("app.promises.remember", side_effect=RuntimeError("write failed")):
                with self.assertRaises(RuntimeError):
                    self.visit()
            self.assertEqual(life.status("en")["promise"]["kind"], "cake")
            self.assertEqual(self.visit()["greeting"]["promise"], "cake")
        with self.db() as session:
            self.assertEqual(session.get(LifeMemory, (2, "promise", "rain")).count, 1)
            self.assertIsNone(session.get(LifeMemory, (2, "promise", "cake")))
            self.assertEqual(utc(session.get(LifeProfile, 1).last_seen), self.now)

    def test_invalid_payload_and_client_time_are_rejected(self):
        for fields in ({"kind": "gift"}, {"user_id": 3}, {"fulfilled_at": self.now},
                       {"minutes_away": 999}, {"request_id": "bad"}):
            with self.assertRaises(ValidationError):
                PromiseRequest.model_validate({"kind": "rain", "request_id": uuid4(), **fields})
