"""Exercise the actual entry points against one private in-memory database."""

import json
import os
import runpy
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from io import BytesIO, TextIOWrapper
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, db, main
from app.i18n import locale_from_header
from app.models import PlayerFeedback, User


class RuntimeTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        self.addCleanup(engine.dispose)
        db.Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine)
        self.enterContext(patch.object(db, "SessionLocal", self.sessions))
        self.enterContext(patch.object(main, "engine", engine))
        photos = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, HUTAO_MODE="local", HUTAO_PHOTO_DIR=photos))

    def cli(self, name, *argv, expected=0):
        # Invoke the same __main__ as python -m, preserving the registered app modules.
        out, err = BytesIO(), BytesIO()
        with (TextIOWrapper(out, encoding="utf-8", write_through=True) as stdout,
              TextIOWrapper(err, encoding="utf-8", write_through=True) as stderr,
              redirect_stdout(stdout), redirect_stderr(stderr), patch.object(sys, "argv", [name, *argv])):
            previous = sys.modules.pop(name, None)
            try:
                runpy.run_module(name, run_name="__main__")
            except SystemExit as exit_info:
                self.assertEqual(exit_info.code, expected)
            else:
                self.assertEqual(expected, 0)
            finally:
                if previous is not None:
                    sys.modules[name] = previous
            self.assertEqual(bool(err.getvalue()), bool(expected))
            return out.getvalue().decode().strip()

    def test_invite_entry_reports_invalid_actions_and_only_prints_new_codes(self):
        token = self.cli("app.auth", "issue", "guest")
        self.assertIsNotNone(auth.token_hash(token))
        self.assertEqual(self.cli("app.auth", "issue", "guest", expected=1), "")
        self.assertEqual(self.cli("app.auth", "revoke", "guest"), "")

    def test_private_feedback_is_one_json_line_and_diagnostics_contain_only_counts(self):
        message = "小屋\nsecond line\u202e\x1b"
        with self.sessions.begin() as session:
            session.add(User(id=1, username="friend"))
            session.add(PlayerFeedback(user_id=1, category="idea", page="/", message=message,
                                       version=main.app.version, request_id="a" * 32))
        line = self.cli("app.feedback", "--limit", "1")
        self.assertEqual(len(line.splitlines()), 1)
        self.assertTrue(line.isprintable())
        self.assertEqual(json.loads(line)["message"], message)
        for value in ("0", "101"):
            self.assertEqual(self.cli("app.feedback", "--limit", value, expected=2), "")
        report = json.loads(self.cli("app.diagnostics", "--lang", "zh"))
        self.assertEqual(report["feedback"]["by_category"]["idea"], 1)
        self.assertNotIn("second line", str(report))

    def test_startup_configuration_cannot_silently_fall_back(self):
        with patch.dict(os.environ, DATABASE_URL="postgresql://localhost/example"):
            self.assertEqual(db.database_url(), "postgresql+psycopg://localhost/example")
        with patch.dict(os.environ, HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="invalid"):
            with self.assertRaisesRegex(RuntimeError, "HUTAO_COOKIE_SECURE"):
                self.cli("app.main")

    def test_database_health_and_validation_are_localized_without_exception_details(self):
        with TestClient(main.app) as client:
            self.assertEqual(client.get("/api/health").json(), {"status": "ok"})
            for lang, text, choose in (("zh", "数据库", "背景"), ("en", "database", "background")):
                client.headers["accept-language"] = lang
                with patch.object(main.engine, "connect", side_effect=SQLAlchemyError("private details")):
                    reply = client.get("/api/health")
                    self.assertEqual(reply.status_code, 503)
                    self.assertIn(text, reply.json()["detail"])
                    self.assertNotIn("private", reply.text)
                reply = client.post("/api/outfits/equip", json={})
                self.assertEqual(reply.status_code, 422)
                self.assertIn(choose, reply.json()["detail"][0]["msg"])

    def test_accept_language_honors_quality_and_ignores_unusable_entries(self):
        for value, expected in (
            ("en-US;q=0.4,zh-Hans;Q=0.9", "zh"), ("zh;q=NaN", "en"), ("zh;q=1.1", "en"),
            ("zh;other=1, en", "zh"), ("zh;q=broken, en;q=.3", "en"), ("zh;q=0", "en"),
        ):
            self.assertEqual(locale_from_header(value), expected)
