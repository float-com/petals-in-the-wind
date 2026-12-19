import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, titles
from app.catalog import ACHIEVEMENTS
from app.models import Achievement, Character, PlayerInvite, PlayerSession, User
from app.titles import PlayerTitle


class TitleTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.addCleanup(engine.dispose)
        with engine.begin() as db:
            db.exec_driver_sql("PRAGMA foreign_keys = ON")
            for model in (User, Character, PlayerInvite, PlayerSession, Achievement, PlayerTitle):
                model.__table__.create(db)
        self.sessions = sessionmaker(engine)
        for module in (auth, titles):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.enterContext(patch.object(auth, "login_window", auth.LoginWindow()))
        self.enterContext(patch.dict("os.environ", HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="true"))
        app = FastAPI()
        app.middleware("http")(auth.authenticate)
        app.include_router(auth.router)
        app.include_router(titles.router)
        self.client = self.enterContext(TestClient(app, base_url="https://game.test"))

    def login(self, name, *awards):
        code = auth.manage_invite("issue", name)
        reply = self.client.post("/api/auth/login", json={"code": code})
        self.assertEqual(reply.status_code, 200)
        with self.sessions.begin() as db:
            uid = db.scalar(select(User.id).where(User.username == name))
            for award in awards:
                db.add(Achievement(user_id=uid, code=award, name=ACHIEVEMENTS[award].name.zh))
        return uid, reply.json()["player"]

    def choose(self, code, revision=0, lang="en", **extra):
        return self.client.post(
            "/api/titles",
            json={"code": code, "revision": revision, **extra},
            headers={"Accept-Language": lang},
        )

    def test_catalog_matches_every_achievement_in_both_languages(self):
        self.login("friend")
        for lang, pattern in (("zh", "[一-龥]"), ("en", "[a-zA-Z]")):
            reply = self.client.get("/api/titles", headers={"Accept-Language": lang})
            self.assertEqual(reply.headers["Cache-Control"], "no-store")
            with self.sessions() as db:
                self.assertIsNone(db.scalar(select(Character)))
            view = reply.json()
            self.assertIsNone(view["selected"])
            self.assertEqual(view["revision"], 0)
            self.assertEqual(set(view["titles"]), set(ACHIEVEMENTS))
            self.assertEqual(len(set(view["titles"].values())), len(ACHIEVEMENTS))
            for title in view["titles"].values():
                self.assertRegex(title, pattern)

    def test_lock_replay_switch_and_removal_without_reissuing_rewards(self):
        uid, _ = self.login("friend", "first_feed", "story5")
        self.assertEqual(self.choose(None).json()["revision"], 0)
        with patch.object(titles, "lock_player", wraps=titles.lock_player) as lock:
            first = self.choose("first_feed").json()
            lock.assert_called_once()
        self.assertEqual(first["revision"], 1)
        self.assertEqual(first, self.choose("first_feed").json())
        with self.sessions() as db:
            self.assertEqual(titles.equipped_title(db, uid), {
                "code": "first_feed", "zh": "首席投喂官", "en": "Chief Snack Officer",
            })
        second = self.choose("story5", 1).json()
        for lang, text in (("en", "Refresh"), ("zh", "刷新")):
            stale = self.choose("first_feed", 0, lang)
            self.assertEqual(stale.status_code, 409)
            self.assertIn(text, stale.json()["detail"])
        self.assertEqual(self.client.get("/api/titles").json(), second)
        removed = self.choose(None, 2).json()
        self.assertIsNone(removed["selected"])
        self.assertEqual(removed["revision"], 3)
        self.assertEqual(removed, self.choose(None, 2).json())
        self.assertEqual(self.choose("first_feed").status_code, 409)
        with self.sessions() as db:
            self.assertIsNone(titles.equipped_title(db, uid))
            self.assertEqual(len(db.scalars(select(Achievement)).all()), 2)
            self.assertEqual(len(db.scalars(select(PlayerTitle)).all()), 1)

    def test_other_saves_locked_achievements_and_tampered_requests_are_rejected(self):
        self.assertEqual(self.client.get("/api/titles").status_code, 401)
        self.assertEqual(self.choose("first_feed").status_code, 401)
        owner, scope = self.login("owner", "first_feed")
        self.assertEqual(self.choose("first_feed").status_code, 200)
        guest, _ = self.login("guest")
        self.assertEqual(self.client.get("/api/titles", headers={"X-Hutao-Player": scope}).status_code, 401)
        self.assertIsNone(self.client.get("/api/titles").json()["selected"])
        for lang, text in (("en", "achievement"), ("zh", "解锁")):
            locked = self.choose("first_feed", lang=lang)
            self.assertEqual(locked.status_code, 403)
            self.assertIn(text, locked.json()["detail"])
            self.assertEqual(self.choose("missing", lang=lang).status_code, 400)
        for response in (self.choose("first_feed", user_id=owner), self.choose(""), self.choose(1),
                         self.choose(None, -1), self.choose(None, True), self.choose(None, "0")):
            self.assertEqual(response.status_code, 422)
        with self.assertRaises(IntegrityError):
            with self.sessions.begin() as db:
                db.add(PlayerTitle(user_id=guest, code="first_feed", revision=1))
        with self.sessions.begin() as db:
            self.assertEqual(titles.equipped_title(db, owner)["code"], "first_feed")
            db.execute(delete(Achievement).where(Achievement.user_id == owner))
            self.assertIsNone(db.get(PlayerTitle, owner))

    def test_local_mode_uses_the_same_catalog_and_lock(self):
        with patch.dict("os.environ", HUTAO_MODE="local"):
            self.assertEqual(self.client.get("/api/titles").status_code, 200)
            self.assertEqual(self.choose("bond100").status_code, 403)
            with self.sessions.begin() as db:
                uid = db.scalar(select(User.id).where(User.username == auth.LOCAL_USERNAME))
                db.add(Achievement(user_id=uid, code="bond100", name="心有灵犀"))
            self.assertEqual(self.choose("bond100").json()["selected"], "bond100")
