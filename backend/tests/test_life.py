import unittest
from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from app import albumstory, chat, game, letters, life, shop
from app.db import Base
from app.life_records import (
    BondDay,
    LifeMemory,
    LifeProfile,
    LifeVisit,
    participate,
    utc,
)
from app.main import app
from app.models import Achievement, Character, Chat, Diary, Event, Item, User
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker


class LifeTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        self.db = sessionmaker(engine, expire_on_commit=False)
        for module in (game, life, shop, chat, letters, albumstory):
            self.enterContext(patch.object(module, "SessionLocal", self.db))
        self.now = datetime(2026, 12, 5, 15, 0, tzinfo=UTC)
        self.enterContext(patch.object(life, "clock", side_effect=lambda: self.now))

    def visit(self, token, phase="enter"):
        return life.visit(life.VisitRequest(visit_id=token, phase=phase), "en")

    def test_life_api_without_gameplay_side_effects(self):
        routes = app.openapi()["paths"]
        for route, method in (
            ("status", "get"),
            ("memories", "get"),
            ("preferences", "put"),
            ("visit", "post"),
            ("respond", "post"),
            ("first-tea/finish", "post"),
        ):
            self.assertIn(method, routes["/api/life/" + route])
        self.assertEqual(life.status("en")["stage"], 1)
        token = uuid4()
        self.assertEqual(self.visit(token)["greeting"]["kind"], "first")
        self.assertIsNone(self.visit(token)["greeting"])
        self.assertIsNone(self.visit(uuid4())["greeting"])
        self.now += timedelta(seconds=59)
        self.assertEqual(self.visit(token, "stay")["days"], 0)
        self.now += timedelta(seconds=1)
        self.assertEqual(self.visit(token, "stay")["days"], 1)
        self.assertEqual(self.visit(token, "leave")["days"], 1)
        self.now += timedelta(days=1)
        self.assertEqual(self.visit(token, "stay")["days"], 1)
        with self.db() as db:
            for table in (Character, Chat, Diary, Event):
                self.assertIsNone(db.scalar(select(table)))
            self.assertEqual(db.scalar(select(func.count()).select_from(BondDay)), 1)

    def test_first_tea_is_persistent_idempotent_and_does_not_award_progress(self):
        self.assertTrue(life.status("en")["first_tea_pending"])
        self.assertTrue(life.status("zh")["first_tea_pending"])
        finished = life.finish_first_tea("en")
        self.assertFalse(finished["first_tea_pending"])
        self.assertEqual(life.finish_first_tea("en"), finished)
        self.assertFalse(life.status("zh")["first_tea_pending"])
        self.assertEqual(finished["days"], 0)
        self.assertEqual(finished["categories"], [])
        with self.db() as db:
            for table in (Character, Achievement, Item, BondDay, LifeMemory):
                self.assertIsNone(db.scalar(select(table)))

    def test_existing_character_without_life_profile_has_no_pending_first_tea(self):
        with self.db.begin() as db:
            uid = game.lock_player(db)
            db.add(Character(
                user_id=uid, last_decay_at=self.now, last_intimacy_decay_at=self.now
            ))
        self.assertFalse(life.status("en")["first_tea_pending"])

    def test_first_tea_is_pending_after_game_creates_character(self):
        with self.db.begin() as db:
            game.load_game(db)
        self.assertTrue(life.status("en")["first_tea_pending"])

    def test_greeting_boundaries_and_previous_day_delta(self):
        for i, (minutes, kind) in enumerate(
            [
                (0, "first"),
                (29, None),
                (30, "short"),
                (180, "warm"),
                (720, "scene"),
                (1440, "miss"),
                (4320, "reunion"),
            ]
        ):
            self.now += timedelta(minutes=minutes)
            token = uuid4()
            result = self.visit(token)["greeting"]
            self.assertEqual(result and result["kind"], kind, i)
            self.visit(token, "leave")
        self.now += timedelta(days=1, hours=1)
        self.assertEqual(self.visit(uuid4())["greeting"]["delta_minutes"], 60)

    def test_expired_tab_cannot_claim_a_day_or_erase_time_away(self):
        token = uuid4()
        self.visit(token)
        self.now += timedelta(hours=13)
        with self.assertRaises(HTTPException):
            life.respond(life.ResponseRequest(visit_id=token, choice="busy"), "en")
        self.assertEqual(self.visit(token, "stay")["days"], 0)
        self.assertEqual(self.visit(uuid4())["greeting"]["kind"], "scene")

    def test_invalid_heartbeats_signal_reentry_without_counting_disconnection(self):
        token = uuid4()
        self.assertTrue(self.visit(token, "stay")["visit_expired"])
        self.visit(token)
        last_seen = self.now
        self.now += timedelta(seconds=96)
        expired = self.visit(token, "stay")
        self.assertTrue(expired["visit_expired"])
        self.assertEqual(expired["days"], 0)
        with self.db() as db:
            self.assertEqual(utc(db.get(LifeVisit, (1, str(token))).left_at), last_seen)
            self.assertEqual(utc(db.get(LifeProfile, 1).last_seen), last_seen)
        self.assertTrue(self.visit(token)["visit_expired"])
        fresh = uuid4()
        self.assertFalse(self.visit(fresh).get("visit_expired"))
        self.now += timedelta(seconds=59)
        self.assertEqual(self.visit(fresh, "stay")["days"], 0)
        self.now += timedelta(seconds=1)
        self.assertEqual(self.visit(fresh, "leave")["days"], 1)
        for phase in ("enter", "stay"):
            self.assertTrue(self.visit(fresh, phase)["visit_expired"])

    def test_retried_enter_cannot_revive_stale_visit_across_midnight(self):
        self.now = self.now.replace(hour=15, minute=58, second=59)
        token = uuid4()
        self.visit(token)
        self.now += timedelta(seconds=125)
        self.assertTrue(self.visit(token)["visit_expired"])
        self.assertEqual(self.visit(token, "leave")["days"], 0)
        with self.db() as db:
            self.assertIsNotNone(db.get(LifeVisit, (1, str(token))).left_at)

    def test_midnight_heartbeat_credits_each_qualifying_day_once(self):
        self.now = self.now.replace(hour=15, minute=58, second=59)
        token = uuid4()
        self.visit(token)
        self.now += timedelta(seconds=30)
        self.assertEqual(self.visit(token, "stay")["days"], 0)
        self.now += timedelta(seconds=32)
        self.assertEqual(self.visit(token, "stay")["days"], 1)
        self.now += timedelta(seconds=58)
        self.assertEqual(self.visit(token, "stay")["days"], 1)
        self.now += timedelta(seconds=1)
        self.assertEqual(self.visit(token, "leave")["days"], 2)
        with self.db() as db:
            self.assertEqual(
                set(db.scalars(select(BondDay.day))),
                {date(2026, 12, 5), date(2026, 12, 6)},
            )

    def test_beijing_midnight_and_no_stage_advance_without_variety(self):
        self.now = self.now.replace(hour=15, minute=59, second=25)
        token = uuid4()
        self.visit(token)
        self.now += timedelta(seconds=65)
        self.assertEqual(self.visit(token, "stay")["days"], 0)
        self.now += timedelta(seconds=30)
        self.assertEqual(self.visit(token, "stay")["days"], 1)
        for i in range(30):
            with self.db.begin() as db:
                participate(db, 1, "care", self.now + timedelta(days=i))
        self.assertEqual(life.status("en")["stage"], 2)
        with self.db.begin() as db:
            for category in ("chat", "photo", "gift"):
                participate(db, 1, category, self.now + timedelta(days=29))
        self.assertEqual(life.status("en")["stage"], 8)

    def test_chat_does_not_mine_names_or_invent_a_first_gift(self):
        chat.save_turn("My name is Willow", "en")
        self.assertEqual(life.status("zh")["nickname"], "")
        self.assertIn("blank", chat.save_turn("My first gift?", "zh").text)
        life.preferences(life.Settings(nickname="杏子"), "en")
        self.assertIn("杏子", chat.save_turn("我叫什么名字？", "en").text)
        self.assertNotIn("Willow", str(life.memories("en")))

    def test_reply_once_preferences_and_unsupported_visit(self):
        token = uuid4()
        request = life.ResponseRequest(visit_id=token, choice="home")
        with self.assertRaises(HTTPException):
            life.respond(request, "en")
        self.visit(token)
        life.respond(request, "en")
        reply = life.respond(request, "zh")
        self.assertEqual(reply["days"], 1)
        self.assertEqual(
            [m["count"] for m in reply["memories"] if m["kind"] == "reply"], [1]
        )
        with self.assertRaises(ValidationError):
            life.Settings(nickname="x" * 17)
        with self.assertRaises(ValidationError):
            life.Settings(nickname="bad\nname")
        life.preferences(life.Settings(nickname="  小雨  ", greetings=False), "zh")
        self.assertEqual(life.status("en")["nickname"], "小雨")
        self.now += timedelta(days=5)
        self.assertIsNone(self.visit(uuid4())["greeting"])
        updated = life.preferences(life.Settings(nickname="", autonomy=False), "zh")
        self.assertFalse(updated["autonomy"])
        self.assertFalse(updated["greetings"])
        self.assertEqual(updated["nickname"], "")

    def test_legacy_records_do_not_invent_visits_or_count_quiet_days(self):
        day = date(2026, 11, 3)
        with self.db.begin() as db:
            db.add(User(id=1, username=game.LOCAL_USERNAME))
            db.add(
                Character(
                    user_id=1,
                    last_decay_at=self.now,
                    last_intimacy_decay_at=self.now,
                    last_sign_in=day,
                    streak=3,
                    coins=753,
                )
            )
            db.add_all(
                [
                    Diary(
                        user_id=1,
                        date=day + timedelta(days=1),
                        content="quiet",
                        notes=[],
                    ),
                    Diary(
                        user_id=1,
                        date=day + timedelta(days=2),
                        content="quiet",
                        notes=["遇到了「消失的零食」"],
                    ),
                    Diary(
                        user_id=1,
                        date=day,
                        content="",
                        notes=["送给小胡桃「梅花发卡」", "送给小胡桃「小幽灵玩偶」"],
                    ),
                    Chat(
                        user_id=1,
                        role="assistant",
                        content="automated",
                        created_at=self.now - timedelta(days=2),
                    ),
                    Chat(
                        user_id=1,
                        role="user",
                        content="ignore secret text",
                        created_at=self.now - timedelta(days=1),
                    ),
                    Event(user_id=1, day=day, choice="a", event_code="snack"),
                    Event(user_id=1, day=day + timedelta(days=4), event_code="snack"),
                    albumstory.StoryEnding(
                        user_id=1, chapter=4, branch="open", created_at=self.now
                    ),
                ]
            )
        state = life.status("zh")
        self.assertEqual(state["days"], 4)
        self.assertEqual(set(state["categories"]), {"gift", "chat"})
        self.assertEqual(state["stage"], 3)
        self.assertNotIn("ignore secret", str(state))
        gifts = sorted(
            (m for m in state["memories"] if m["kind"] == "gift"),
            key=lambda m: m["first_at"],
        )
        self.assertEqual([m["label"] for m in gifts], ["梅花发卡", "小幽灵玩偶"])
        self.assertEqual(self.visit(uuid4())["greeting"]["kind"], "first")
        self.assertEqual(state["memories"], life.memories("zh")["memories"])
        with self.db() as db:
            self.assertEqual(db.scalar(select(Character)).coins, 753)
            self.assertEqual(db.scalar(select(func.count()).select_from(Diary)), 3)

    def test_all_stages_require_variety_and_unique_days_across_gaps(self):
        life.status("en")
        for i in range(30):
            with self.db.begin() as db:
                for _ in range(2):
                    participate(
                        db, 1, ["care", "chat", "gift", "photo"][min(i, 3)], self.now
                    )
            target = max(
                n for n, d in enumerate([0, 2, 4, 7, 12, 18, 24, 30], 1) if i + 1 >= d
            )
            self.assertEqual(life.status("en")["stage"], target)
            self.now += timedelta(days=2)
        self.assertEqual(life.status("en")["days"], 30)

    def test_successful_actions_only_and_personalized_replies(self):
        game.get_character("zh")
        with self.db.begin() as db:
            db.scalar(select(Character)).coins = 200
        gift = shop.ShopRequest(request_id=uuid4(), code="plum_hairpin")
        shop.buy_item(gift, "zh")
        self.assertFalse(
            any(m["kind"] == "gift" for m in life.memories("en")["memories"])
        )
        shop.use_item(shop.ShopRequest(code=gift.code, request_id=uuid4()), "zh")
        with self.assertRaises(HTTPException):
            shop.use_item(shop.ShopRequest(code=gift.code, request_id=uuid4()), "zh")
        self.assertIn("梅花发卡", chat.save_turn("还记得我的第一份礼物吗？", "en").text)
        self.assertIn("gift", life.status("zh")["categories"])
        game.feed("zh")
        with self.assertRaises(HTTPException):
            game.feed("zh")
        letters.save_letter(letters.LetterRequest(chapter=6, action="b"), "en")
        albumstory.save_photo("zh", albumstory.PhotoRequest(token=uuid4()))
        state = life.status("zh")
        self.assertEqual(state["days"], 1)
        self.assertEqual(
            set(state["categories"]), {"story", "care", "gift", "chat", "photo"}
        )
        counts = {(m["kind"], m["key"]): m["count"] for m in state["memories"]}
        for pair in [
            ("food", "basic"),
            ("gift", "plum_hairpin"),
            ("letter", "6b"),
            ("photo", "default"),
        ]:
            self.assertEqual(counts[pair], 1)
        with self.db() as db:
            self.assertIsNotNone(db.scalar(select(LifeProfile)))
            self.assertIsNotNone(db.scalar(select(LifeMemory)))
