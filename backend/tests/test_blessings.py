import unittest
from datetime import UTC, datetime, timedelta
from itertools import product
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, blessings
from app.blessings import PlumBlessing
from app.game_clock import ZONE
from app.main import app
from app.models import PlayerInvite, PlayerSession, User


class BlessingTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.addCleanup(engine.dispose)
        with engine.begin() as connection:
            connection.exec_driver_sql("PRAGMA foreign_keys = ON")
            for model in (User, PlayerInvite, PlayerSession, PlumBlessing):
                model.__table__.create(connection)
        self.sessions = sessionmaker(engine)
        for module in (auth, blessings):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.enterContext(patch.object(auth, "login_window", auth.LoginWindow()))
        self.enterContext(patch.dict("os.environ", HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="true"))
        self.now = datetime(2026, 7, 14, 12, tzinfo=ZONE)
        self.enterContext(patch.object(blessings, "clock", side_effect=lambda: self.now))
        self.client = self.enterContext(TestClient(app, base_url="https://game.test"))

    def login(self, name):
        code = auth.manage_invite("issue", name)
        result = self.client.post("/api/auth/login", json={"code": code})
        self.assertEqual(result.status_code, 200)
        return result.json()["player"]

    def submit(self, key=1, locale="en", **fields):
        return self.client.post("/api/blessings", headers={"Accept-Language": locale}, json={
            "request_id": f"{key:032x}", "motif": "plum", "wish": "peace", **fields,
        })

    def read(self):
        return self.client.get("/api/blessings")

    def test_template_expansion_must_fit_both_languages_before_a_slip_is_spent(self):
        self.login("visitor")
        for zh, en in (("花" * 25, "plum"), ("梅", "a" * 81)):
            with patch.object(blessings, "public_note", return_value={"zh": zh, "en": en}):
                self.assertEqual(self.submit().status_code, 422)
        self.assertEqual(self.submit().status_code, 200)

    def test_invite_required_for_read_and_write_and_local_route_is_closed(self):
        self.assertEqual(self.read().status_code, 401)
        self.assertEqual(self.submit().status_code, 401)
        self.login("visitor")
        with patch.dict("os.environ", HUTAO_MODE="local"):
            self.assertEqual(self.read().status_code, 403)
            self.assertIn("好友", self.submit(locale="zh").json()["detail"])
            self.assertIn("invited", self.submit().json()["detail"])
        self.assertEqual(self.read().json()["notes"], [])

    def test_only_bilingual_wishes_cross_saves_and_revoke_removes_notes(self):
        old = self.login("a-private-name")
        with patch.object(blessings, "lock_player", wraps=blessings.lock_player) as lock:
            sent = self.submit()
            lock.assert_called_once()
        self.assertEqual(sent.status_code, 200)
        self.assertEqual(sent.headers["Cache-Control"], "no-store")
        self.assertEqual(sent.json()["remaining"], 2)
        first = sent.json()["notes"][0]
        self.assertEqual(set(first), {"zh", "en"})
        self.assertIn("梅花", first["zh"])
        self.assertIn("blossom", first["en"])
        self.login("another-private-name")
        stale = self.client.get("/api/blessings", headers={"X-Hutao-Player": old})
        self.assertEqual(stale.status_code, 401)
        second = self.read()
        self.assertEqual(second.json()["remaining"], 3)
        self.assertEqual(second.json()["seconds"], 0)
        self.assertEqual(second.json()["notes"], [first])
        for private in ("private-name", "request_id", "user_id", old, "created_at", "token", "player"):
            self.assertNotIn(private, second.text)
        self.assertEqual(self.submit(wish="dream").status_code, 200)
        self.assertEqual(len(self.read().json()["notes"]), 2)
        auth.manage_invite("revoke", "a-private-name")
        self.assertEqual(self.read().json()["notes"], [blessings.public_note("plum", "dream")])
        auth.manage_invite("revoke", "another-private-name")
        self.assertEqual(self.read().status_code, 401)
        with self.sessions() as db:
            self.assertIsNone(db.scalar(select(PlumBlessing)))

    def test_replays_rate_limit_daily_quota_and_calendar_rollover(self):
        self.login("visitor")
        first = self.submit()
        self.assertEqual(self.submit().json(), first.json())
        for locale, conflict, limited in (("en", "another", "five"), ("zh", "别的", "五分钟")):
            changed = self.submit(locale=locale, motif="tea")
            self.assertEqual(changed.status_code, 409)
            self.assertIn(conflict, changed.json()["detail"])
            rate = self.submit(2, locale)
            self.assertEqual(rate.status_code, 429)
            self.assertEqual(rate.headers["Retry-After"], "300")
            self.assertIn(limited, rate.json()["detail"])
        self.now += timedelta(minutes=5)
        self.assertEqual(self.submit(2, motif="tea").json()["remaining"], 1)
        self.now = self.now.replace(hour=23, minute=59)
        self.assertEqual(self.submit(3, motif="rain").json()["remaining"], 0)
        for locale, word in (("en", "tomorrow"), ("zh", "明天")):
            full = self.submit(4, locale)
            self.assertEqual(full.status_code, 429)
            self.assertIn(word, full.json()["detail"])
        self.assertEqual(len(self.submit().json()["notes"]), 3)
        self.now += timedelta(minutes=1)
        self.assertEqual(self.read().json()["remaining"], 3)
        self.assertEqual(self.submit(4).headers["Retry-After"], "240")
        self.now += timedelta(minutes=4)
        self.assertEqual(self.submit(4).json()["remaining"], 2)

    def test_rejects_free_text_forged_fields_and_invalid_tokens_without_echoing_input(self):
        self.login("visitor")
        for fields in (
            {"request_id": "a" * 31}, {"request_id": "A" * 32}, {"request_id": "0" * 33},
            {"user_id": 8}, {"created_at": "2026-01-01"}, {"text": "private-value"},
            {"motif": "plum\u200b"}, {"wish": "a" * 1000}, {"wish": 1},
            {"wish": "<span>private-value</span>"}, {"motif": "https://private-value"},
        ):
            for locale, expected in (("zh", "[一-鿿]"), ("en", "[a-zA-Z]")):
                response = self.submit(locale=locale, **fields)
                self.assertEqual(response.status_code, 422)
                self.assertNotIn("private-value", response.text)
                self.assertRegex(response.json()["detail"][0]["msg"], expected)
        self.assertEqual(self.read().json()["notes"], [])

    def test_every_phrase_pair_is_bilingual_short_and_distinct(self):
        self.login("visitor")
        menu = self.read().json()
        seen = set()
        for motif, wish in product(menu["motifs"], menu["wishes"]):
            note = blessings.public_note(motif, wish)
            self.assertRegex(note["zh"], r"^[一-鿿，。]{1,24}$")
            self.assertRegex(note["en"], r"^[a-zA-Z ,.]{1,80}$")
            for lang in ("zh", "en"):
                self.assertEqual(note[lang], menu["motifs"][motif][lang] + menu["wishes"][wish][lang])
                seen.add(note[lang])
        self.assertEqual(len(seen), 32)

    def test_only_latest_twelve_visible_for_seven_days_and_expired_retries_stay_hidden(self):
        self.login("visitor")
        with self.sessions.begin() as db:
            uid = db.scalar(select(User.id))
            for i in range(13):
                db.add(PlumBlessing(
                    user_id=uid, request_id=f"{i + 1:032x}", motif="plum",
                    wish="peace" if i == 0 else "dream",
                    created_at=self.now.astimezone(UTC) - timedelta(hours=13 - i),
                ))
        self.assertEqual(self.read().json()["notes"], [blessings.public_note("plum", "dream")] * 12)
        self.now += timedelta(days=7)
        self.assertEqual(self.submit().json()["notes"], [])
