import unittest
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, feedback
from app.main import app
from app.models import PlayerFeedback, PlayerInvite, PlayerSession, User


class FeedbackTest(unittest.TestCase):
    def setUp(self):
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.addCleanup(engine.dispose)
        for model in (User, PlayerInvite, PlayerSession, PlayerFeedback):
            model.__table__.create(engine)
        self.sessions = sessionmaker(engine)
        self.enterContext(patch.object(auth, "SessionLocal", self.sessions))
        self.enterContext(patch.object(feedback, "SessionLocal", self.sessions))
        self.enterContext(
            patch.dict("os.environ", HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="true")
        )
        self.client = self.enterContext(TestClient(app, base_url="https://game.test"))

    def login(self, name):
        code = auth.manage_invite("issue", name)
        self.assertEqual(
            self.client.post("/api/auth/login", json={"code": code}).status_code, 200
        )

    def submit(self, number=1, language="en", **overrides):
        body = {
            "category": "bug",
            "message": "  something broke  ",
            "page": "/diary",
            "version": "3.2.2",
            "request_id": f"{number:032x}",
            **overrides,
        }
        return self.client.post(
            "/api/feedback", json=body, headers={"Accept-Language": language}
        )

    def test_requires_invite_session_and_has_no_read_endpoint(self):
        self.assertEqual(self.submit().status_code, 401)
        with patch.dict("os.environ", HUTAO_MODE="local"):
            self.assertEqual(self.submit().status_code, 401)
        self.login("friend")
        self.assertEqual(self.client.get("/api/feedback").status_code, 405)

    def test_idempotency_is_scoped_to_player(self):
        self.login("one")
        first = self.submit()
        self.assertEqual(first.status_code, 200)
        self.assertEqual(self.submit(message="changed").json(), first.json())
        self.login("two")
        self.assertNotEqual(self.submit().json(), first.json())
        with self.sessions() as session:
            entries = session.scalars(
                select(PlayerFeedback).order_by(PlayerFeedback.id)
            ).all()
            self.assertEqual(
                [entry.message for entry in entries], ["something broke"] * 2
            )
            self.assertNotEqual(entries[0].user_id, entries[1].user_id)

    def test_session_recheck_localizes_expiry_but_preserves_other_failures(self):
        self.login("friend")
        with patch.object(feedback, "lock_player", side_effect=HTTPException(401, "stale")):
            reply = self.submit(language="zh")
            self.assertEqual(reply.status_code, 401)
            self.assertIn("登录", reply.json()["detail"])
        with patch.object(feedback, "lock_player", side_effect=HTTPException(503, "busy")):
            self.assertEqual(self.submit().status_code, 503)
        self.assertEqual(feedback.recent_feedback(1), [])

    def test_invalid_fields_are_localized_without_echoing_private_values(self):
        self.login("friend")
        for overrides in (
            {"category": "invalid"},
            {"message": "  "},
            {"message": "private-value\0"},
            {"message": "a" * 1001},
            {"page": "/diary?secret=private-value"},
            {"page": "/diary#memories"},
            {"page": "/api/health"},
            {"version": "invalid"},
            {"version": "3.2.2?code=private-value"},
            {"request_id": "A" * 32},
            {"secret": "private-value"},
        ):
            with self.subTest(overrides=overrides):
                response = self.submit(language="zh", **overrides)
                self.assertEqual(response.status_code, 422)
                self.assertNotIn("private-value", response.text)
                self.assertRegex(response.json()["detail"][0]["msg"], "[\u4e00-\u9fff]")

    def test_open_clients_can_report_their_own_release_during_an_update(self):
        self.login("one")
        self.assertEqual(self.submit(version="3.2.3").status_code, 200)
        self.assertEqual(feedback.recent_feedback(1)[0]["version"], "3.2.3")

    def test_rate_limit_allows_retry_of_accepted_request(self):
        self.login("friend")
        for number in range(1, 6):
            self.assertEqual(self.submit(number).status_code, 200)
        blocked = self.submit(6, language="zh")
        self.assertEqual(blocked.status_code, 429)
        self.assertRegex(blocked.json()["detail"], "[\u4e00-\u9fff]")
        self.assertEqual(self.submit().status_code, 200)
        self.login("another")
        self.assertEqual(self.submit(6).status_code, 200)

    def test_recent_feedback_excludes_client_request_id(self):
        self.login("friend")
        self.submit(message="older")
        self.submit(2, message="newer\nline")
        rows = feedback.recent_feedback(1)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["message"], "newer\nline")
        self.assertNotIn("request_id", rows[0])
