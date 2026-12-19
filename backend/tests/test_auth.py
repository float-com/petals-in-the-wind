import os
import unittest
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select, update
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.concurrency import run_in_threadpool

from app import auth
from app.game import lock_player
from app.models import PlayerInvite, PlayerSession, User


class InviteAccessTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.object(auth, "login_window", auth.LoginWindow()))
        self.engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.addCleanup(self.engine.dispose)
        for table in (User.__table__, PlayerInvite.__table__, PlayerSession.__table__):
            table.create(self.engine)
        self.sessions = sessionmaker(self.engine)
        self.enterContext(patch.object(auth, "SessionLocal", self.sessions))
        self.enterContext(
            patch.dict(os.environ, HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="true")
        )
        app = FastAPI()
        app.middleware("http")(auth.authenticate)
        app.include_router(auth.router)

        def game_player():
            with self.sessions.begin() as session:
                return {"user_id": lock_player(session)}

        @app.post("/api/future-game")
        @app.get("/api/future-game")
        async def future_game():
            return await run_in_threadpool(game_player)

        self.client = self.enterContext(TestClient(app, base_url="https://game.test"))

    def issue(self, name="friend"):
        return auth.manage_invite("issue", name)

    def login(self, code):
        return self.client.post("/api/auth/login", json={"code": code})

    def test_authentication_is_global_and_identity_reaches_threadpool(self):
        self.assertEqual(self.client.get("/api/auth/status").json(), {
            "required": True, "authenticated": False, "player": None,
        })
        self.assertEqual(self.client.post("/api/future-game").status_code, 401)
        response = self.login(self.issue())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["cache-control"], "no-store")
        for attr in ("HttpOnly", "Secure", "Path=/", "SameSite=lax"):
            self.assertIn(attr, response.headers["set-cookie"])
        player = self.client.post("/api/future-game").json()["user_id"]
        self.assertEqual(response.json()["player"], f"friend-{player}")
        with self.sessions() as session:
            self.assertEqual(session.scalars(select(User.username)).all(), ["friend"])

    def test_code_rotation_revocation_expiry_and_logout(self):
        code = self.issue()
        initial = self.login(code).json()
        cookie = self.client.cookies[auth.COOKIE_NAME]
        with self.sessions.begin() as session:
            self.assertEqual(session.scalar(select(PlayerInvite.code_hash)), auth.digest(code))
            self.assertEqual(session.scalar(select(PlayerSession.token_hash)), auth.digest(cookie))
            session.execute(update(PlayerSession).values(expires_at=datetime.now(UTC) - timedelta(days=1)))
        self.assertEqual(self.client.post("/api/future-game").status_code, 401)
        self.assertEqual(self.login(code).json(), initial)
        rotated = auth.manage_invite("rotate", "friend")
        self.assertEqual(self.client.post("/api/future-game").status_code, 401)
        self.assertEqual(self.login(code).status_code, 401)
        self.assertEqual(self.login(rotated).json(), initial)
        self.assertFalse(self.client.post("/api/auth/logout").json()["authenticated"])
        self.assertEqual(self.client.post("/api/future-game").status_code, 401)
        self.assertEqual(self.login(rotated).json(), initial)
        auth.manage_invite("revoke", "friend")
        self.assertEqual(self.client.post("/api/future-game").status_code, 401)
        self.assertEqual(self.login(rotated).status_code, 401)
        self.assertEqual(self.login(self.issue()).json(), initial)

    def test_stale_tab_cannot_use_a_different_players_cookie(self):
        first_player = self.login(self.issue("first")).json()["player"]
        second_player = self.login(self.issue("second")).json()["player"]
        self.assertNotEqual(first_player, second_player)
        for method in ("GET", "POST"):
            stale = self.client.request(
                method, "/api/future-game", headers={"X-Hutao-Player": first_player}
            )
            self.assertEqual(stale.status_code, 401)
            current = self.client.request(
                method, "/api/future-game", headers={"X-Hutao-Player": second_player}
            )
            self.assertEqual(current.status_code, 200)

    def test_stale_tab_cannot_log_out_a_different_player(self):
        first_player = self.login(self.issue("first")).json()["player"]
        second_player = self.login(self.issue("second")).json()["player"]
        original_cookie = self.client.cookies[auth.COOKIE_NAME]
        rejected = self.client.post(
            "/api/auth/logout", headers={"X-Hutao-Player": first_player}
        )
        self.assertEqual(rejected.status_code, 401)
        self.assertEqual(rejected.headers["cache-control"], "no-store")
        self.assertNotIn("set-cookie", rejected.headers)
        self.assertEqual(self.client.cookies[auth.COOKIE_NAME], original_cookie)
        self.assertEqual(self.client.get("/api/auth/status").json()["player"], second_player)
        logged_out = self.client.post(
            "/api/auth/logout", headers={"X-Hutao-Player": second_player}
        )
        self.assertEqual(logged_out.status_code, 200)
        self.assertFalse(logged_out.json()["authenticated"])
        missing = self.client.post(
            "/api/auth/logout", headers={"X-Hutao-Player": second_player}
        )
        self.assertEqual(missing.status_code, 401)
        self.assertNotIn("set-cookie", missing.headers)

    def test_rejects_cross_origin_writes_and_non_json_login(self):
        code = self.issue()
        rejected = self.client.post("/api/auth/login", json={"code": code}, headers={
            "Origin": "https://other.test",
        })
        self.assertEqual(rejected.status_code, 403)
        self.assertEqual(self.client.post("/api/auth/login", data={"code": code}).status_code, 415)
        accepted = self.client.post("/api/auth/login", json={"code": code}, headers={
            "Origin": "https://game.test",
        })
        self.assertEqual(accepted.status_code, 200)
        for route in ("/api/auth/logout", "/api/future-game"):
            self.assertEqual(self.client.post(route, headers={
                "Origin": "http://game.test",
            }).status_code, 403)
        self.assertEqual(self.client.post("/api/future-game").status_code, 200)

    def test_local_mode_uses_legacy_save_without_auth(self):
        with patch.dict(os.environ, HUTAO_MODE="local"):
            self.assertEqual(self.client.get("/api/auth/status").json(), {
                "required": False, "authenticated": True, "player": None,
            })
            self.assertEqual(self.client.post("/api/future-game").status_code, 200)
            with self.sessions() as session:
                self.assertEqual(session.scalar(select(User.username)), "local-player")

    def test_login_limit_is_per_client_and_expires(self):
        with patch.object(auth, "monotonic", return_value=100.0):
            for _ in range(10):
                self.assertEqual(self.login("invalid").status_code, 401)
            for language, message in [("zh", "频繁"), ("en", "Too many")]:
                response = self.client.post("/api/auth/login", json={"code": "invalid"},
                                            headers={"Accept-Language": language})
                self.assertEqual(response.status_code, 429)
                self.assertEqual(response.headers["Retry-After"], "60")
                self.assertIn(message, response.json()["detail"])
            self.assertEqual(auth.login_window.reserve("another")[1], 0)
        with patch.object(auth, "monotonic", return_value=160.0):
            self.assertEqual(self.login(self.issue()).status_code, 200)

    def test_reservations_include_inflight_calls_and_expire_on_the_exact_boundary(self):
        window = auth.LoginWindow()
        ready = Barrier(16)

        def attempt(_):
            ready.wait(timeout=10)
            return window.reserve("friend")[1]

        with patch.object(auth, "monotonic", return_value=1.25) as clock:
            with ThreadPoolExecutor(max_workers=16) as pool:
                waits = list(pool.map(attempt, range(16)))
            self.assertCountEqual(waits, [0] * 10 + [60] * 6)
            window.release("friend", 1.25)
            self.assertEqual(window.reserve("friend")[1], 0)
            clock.return_value = 61.249
            self.assertEqual(window.reserve("friend")[1], 1)
            clock.return_value = 61.25
            self.assertEqual(window.reserve("friend")[1], 0)
            self.assertEqual(len(window.windows["friend"]), 1)

    def test_bounded_window_keeps_recent_peers_and_allows_late_release(self):
        window = auth.LoginWindow()
        for peer in range(4096):
            window.reserve(str(peer))
        window.reserve("0")
        window.reserve("another")
        self.assertIn("0", window.windows)
        self.assertNotIn("1", window.windows)
        window.release("1", 0.0)
        self.assertEqual(len(window.windows), 4096)

    def test_origins_and_invalid_json_never_create_a_session(self):
        code = self.issue()
        for origin in ("null", "not-a-url", "https://game.test:bad", "https://game.test:0",
                       "https://game.test:444", "https://game.test/path"):
            with self.subTest(origin=origin):
                r = self.client.post("/api/auth/login", json={"code": code}, headers={"Origin": origin})
                self.assertEqual(r.status_code, 403)
        r = self.client.post("/api/auth/login", content=b"{", headers={"content-type": "application/json"})
        self.assertEqual(r.status_code, 400)
        with self.sessions() as db:
            self.assertIsNone(db.scalar(select(PlayerSession)))
        self.assertEqual(self.client.post("/api/auth/login", json={"code": code},
                                         headers={"Origin": "https://game.test:443"}).status_code, 200)

    def test_a_session_revoked_between_the_request_and_player_lock_cannot_write(self):
        self.login(self.issue())
        identity = auth.resolve_identity(auth.token_hash(self.client.cookies[auth.COOKIE_NAME]))
        self.assertIsNotNone(identity)
        auth.manage_invite("revoke", "friend")
        for value in (identity, None):
            marker = auth.request_identity.set(value)
            try:
                with self.sessions.begin() as db, self.assertRaises(HTTPException) as error:
                    lock_player(db)
                self.assertEqual(error.exception.status_code, 401)
            finally:
                auth.request_identity.reset(marker)

    def test_invite_cannot_unlock_the_reserved_local_save(self):
        code = self.issue()
        with self.sessions.begin() as db:
            db.scalar(select(User)).username = auth.LOCAL_USERNAME
        self.assertEqual(self.login(code).status_code, 401)
        with patch.dict(os.environ, HUTAO_MODE="local"):
            for path in ("login", "logout"):
                self.assertEqual(self.client.post("/api/auth/" + path).json(), auth.auth_status(False))
        with patch.dict(os.environ, HUTAO_COOKIE_SECURE="sometimes"):
            with self.assertRaisesRegex(RuntimeError, "HUTAO_COOKIE_SECURE"):
                auth.secure_cookie()

    def test_invite_manager_validates_arguments_and_does_not_replace_by_accident(self):
        code = self.issue()
        for action, name in (("issue", " "), ("issue", "a" * 65), ("issue", auth.LOCAL_USERNAME),
                             ("invent", "friend"), ("rotate", "missing"), ("issue", "friend")):
            with self.assertRaises(ValueError):
                auth.manage_invite(action, name)
        self.assertEqual(self.login(code).status_code, 200)
        for _ in range(2):
            self.assertIsNone(auth.manage_invite("revoke", "friend"))

    def test_unknown_mode_does_not_serve_local_game(self):
        with patch.dict(os.environ, HUTAO_MODE="unknown"):
            with self.assertRaisesRegex(RuntimeError, "HUTAO_MODE"):
                self.client.post("/api/future-game")
