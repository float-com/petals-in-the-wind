import unittest
from datetime import datetime, timedelta
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game, seasons, shop, v2progress as calendar
from app.db import Base
from app.models import Character


class SeasonalTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (seasons, game, shop):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.now = datetime(2030, 7, 15, 19, tzinfo=calendar.ZONE)
        self.enterContext(patch.object(calendar, "clock", side_effect=lambda: self.now))
        self.enterContext(patch.object(calendar, "choice", return_value="cloud"))
        self.initial = game.get_character("zh")

    def today(self):
        return seasons.Today(day=self.now.date())

    def test_forecast_only_applies_weather_on_arrival(self):
        with patch.object(seasons, "choice", return_value="rain") as roll:
            for language in ("en", "zh"):
                c = seasons.forecast(self.today(), language)
                self.assertEqual(c.atmosphere["keepsakes"]["forecast"], "rain")
                self.assertEqual(c.mood, self.initial.mood)
            roll.assert_called_once()
        with self.sessions() as db:
            self.assertEqual(len(db.scalars(select(calendar.CalendarDay)).all()), 1)
        self.now += timedelta(days=1)
        for language in ("zh", "en"):
            c = game.get_character(language)
            self.assertEqual(c.atmosphere["weather"], "rain")
            self.assertEqual(c.mood, self.initial.mood - 2)
            self.assertIsNone(c.atmosphere["keepsakes"]["forecast"])

    def test_red_lantern_time_placement_and_daily_draw(self):
        for language in ("en", "zh"):
            with self.assertRaises(HTTPException) as failure:
                seasons.fortune(self.today(), language)
            self.assertIn("灯笼" if language == "zh" else "lantern", failure.exception.detail)
        with self.sessions.begin() as db:
            uid = db.scalar(select(Character.user_id))
            db.add(shop.RoomLayout(user_id=uid, furniture_code="red_lantern",
                                   position="right_upper", placed=True))
        self.now = self.now.replace(hour=17)
        with self.assertRaises(HTTPException):
            seasons.fortune(self.today(), "en")
        self.now = self.now.replace(hour=18)
        with patch.object(seasons, "randrange", side_effect=[0, 4]) as roll:
            for language in ("en", "zh"):
                c = seasons.fortune(self.today(), language)
                self.assertEqual(c.atmosphere["keepsakes"]["fortune"], 0)
            self.now += timedelta(hours=6)
            self.assertEqual(seasons.fortune(self.today(), "en").atmosphere["keepsakes"]["fortune"], 4)
            self.assertEqual(roll.call_count, 2)

    def test_once_only_gifts_and_stale_submission(self):
        birthday = self.today()
        for language in ("zh", "en"):
            c = seasons.gift(birthday, language)
            self.assertTrue(c.atmosphere["keepsakes"]["claimed"])
            self.assertEqual(c.coins, self.initial.coins + 77)
        self.now += timedelta(days=1)
        for body in (birthday, self.today()):
            with self.assertRaises(HTTPException):
                seasons.gift(body, "zh")
        self.now = self.now.replace(day=23)
        for _ in range(2):
            self.assertEqual(seasons.gift(self.today(), "en").coins, self.initial.coins + 107)
        self.assertEqual(len(calendar.SEASON_DATES), 25)

    def test_season_unlocks_and_hidden_scenes(self):
        def set_item(key):
            body = seasons.Display(day=self.now.date(), ornament=key)
            return seasons.ornament(body, "en").atmosphere["keepsakes"]
        self.assertEqual(self.initial.atmosphere["keepsakes"]["unlocked"], ["summer"])
        with self.assertRaises(HTTPException):
            set_item("winter")
        set_item("")
        self.now = self.now.replace(month=12)
        self.assertEqual(game.get_character("en").atmosphere["keepsakes"]["ornament"], "")
        self.assertEqual(set_item("winter")["unlocked"], ["summer", "winter"])
        self.assertEqual(set_item("summer")["ornament"], "summer")
        with self.sessions.begin() as db:
            c = db.scalar(select(Character))
            c.outfit, c.background = "jade", "greenhouse"
            day = calendar.calendar_day(db, c)
            day.weather = "rain"
            self.assertEqual(calendar.observe(db, c, "en")["keepsakes"]["scene"], "lotus")
            c.background = "hall"
            self.assertIsNone(calendar.observe(db, c, "zh")["keepsakes"]["scene"])
            c.outfit, c.background = "neon", "cyber"
            self.assertEqual(calendar.observe(db, c, "zh")["keepsakes"]["scene"], "neon_rain")
            self.now = self.now.replace(hour=12)
            self.assertIsNone(calendar.observe(db, c, "zh")["keepsakes"]["scene"])
