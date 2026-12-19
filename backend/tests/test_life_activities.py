"""Exercise the life-activity endpoints with isolated transactions and accelerated timers."""

import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

from app import almanac, game, quests, shop
from app import gardenwork as life
from app.db import Base
from app.main import app
from app.models import Character, User
from app.v2data import bundle
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


class LifeActivityTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, life, quests, shop, almanac):
            replacement = patch.object(module, "SessionLocal", self.sessions)
            replacement.start()
            self.addCleanup(replacement.stop)
        with self.sessions.begin() as session:
            user = User(username=game.LOCAL_USERNAME)
            session.add(user)
            session.flush()
            self.uid = user.id
            now = datetime.now(UTC)
            session.add(
                Character(
                    user_id=self.uid,
                    coins=800,
                    last_decay_at=now,
                    last_intimacy_decay_at=now,
                )
            )

    def reject(self, endpoint, *args):
        with self.assertRaises(HTTPException) as caught:
            endpoint(*args)
        self.assertEqual(caught.exception.status_code, 409)

    def buy(self, *codes):
        for code in codes:
            shop.buy_item(shop.ShopRequest(code=code), "en")

    def test_routes_quest_pool_and_utc_decay(self):
        paths = app.openapi()["paths"]
        for name in (
            "garden/plant",
            "garden/water",
            "garden/harvest",
            "garden/status",
            "kitchen/cook",
            "work/start",
            "work/claim",
            "work/today",
        ):
            self.assertIn("/api/" + name, paths)
        self.assertEqual(len(quests.QUESTS), 18)
        self.assertEqual(len(quests.get_today("en").quests), 3)
        for activity, reward in {
            "plant": 20,
            "harvest": 25,
            "cook": 30,
            "homemade": 35,
            "work": 40,
        }.items():
            spec = quests.QUESTS[activity + "_once"]
            self.assertEqual(
                (spec.activity, spec.goal, spec.reward), (activity, 1, reward)
            )
        with self.sessions.begin() as s:
            c = s.scalar(select(Character))
            before = c.last_decay_at.replace(tzinfo=UTC)
            game.apply_decay(c, before + timedelta(hours=6))
            self.assertEqual((c.hunger, c.energy, c.intimacy), (47, 69, 19))
            game.apply_decay(c, before + timedelta(hours=6))
            self.assertEqual((c.hunger, c.energy, c.intimacy), (47, 69, 19))

    def plant_and_age(self, plot, hours):
        body = life.PlotRequest(plot=plot)
        life.plant(body, "en")
        self.reject(life.plant, body, "en")
        self.reject(life.harvest, body, "en")
        with self.sessions.begin() as session:
            life.growing(session, self.uid)[plot].planted_at -= timedelta(hours=hours)
        return body

    def test_garden_maturity_wilting_and_no_double_harvest(self):
        self.buy("seed", "seed", "seed")
        first = self.plant_and_age(1, 4)
        ripe = self.plant_and_age(2, 12)
        wilted = self.plant_and_age(3, 24)
        result = life.garden_status("en")
        self.assertEqual(
            [p["stage"] for p in result["plots"]], ["sprout", "ripe", "dry"]
        )
        self.reject(life.harvest, first, "zh")
        self.assertEqual(life.harvest(ripe, "zh")["quantity"], 3)
        self.assertEqual(life.harvest(wilted, "en")["quantity"], 1)
        self.reject(life.harvest, ripe, "en")
        self.assertEqual(life.garden_status("en")["bag"]["plum"], 4)

    def test_water_once_per_stage_across_wilting_and_replant(self):
        self.buy("seed", "seed")
        planted = self.plant_and_age(1, 0)
        first = life.garden_status("zh")["plots"][0]
        now = datetime.now(UTC)
        with self.sessions.begin() as session:
            life.growing(session, self.uid)[1].planted_at = now
        with patch.object(life, "datetime") as clock:
            for step in range(3):
                clock.now.return_value = now + timedelta(hours=step * 3)
                body = life.WaterRequest(plot=1, plant_id=first["plant_id"], step=step)
                state = life.water(body, "zh")
                self.assertEqual(state["seconds_saved"], 3600)
                self.assertEqual(state["plot"]["seconds"], 3 * 3600)
                self.assertTrue(state["plot"]["watered"])
                self.assertEqual(state["character"].message, bundle("zh")["gardenUI"]["watered"])
                self.reject(life.water, body, "en")
                clock.now.return_value += timedelta(hours=3)
                self.reject(life.water, body, "zh")
            ripe = life.garden_status("en")["plots"][0]
            self.assertEqual((ripe["stage"], ripe["seconds"]), ("ripe", 15 * 3600))
            clock.now.return_value = now + timedelta(hours=24)
            self.assertEqual(life.harvest(planted, "en")["quantity"], 1)
            self.reject(life.water, body, "en")
            life.plant(planted, "en")
            self.reject(life.water, body.model_copy(update={"step": 0}), "en")
            self.assertFalse(life.garden_status("zh")["plots"][0]["watered"])
        for locale in ("zh", "en"):
            self.assertIn(bundle(locale)["gardenUI"]["waterNote"], game.get_diary(locale)[0].content)

    def test_late_watering_does_not_borrow_from_next_stage(self):
        self.buy("seed")
        self.plant_and_age(2, 0)
        now = datetime.now(UTC)
        with self.sessions.begin() as session:
            row = life.growing(session, self.uid)[2]
            row.planted_at = now - timedelta(hours=3, minutes=50)
            body = life.WaterRequest(plot=2, plant_id=row.id, step=0)
        with patch.object(life, "datetime") as clock:
            clock.now.return_value = now
            state = life.water(body, "en")
            self.assertEqual(state["seconds_saved"], 600)
            self.assertEqual(state["plot"]["seconds"], 14400)
            self.assertEqual(state["plot"]["stage"], "sprout")
            self.assertFalse(state["plot"]["watered"])
            for locale in ("en", "zh"):
                with self.assertRaises(HTTPException) as failure:
                    life.water(body, locale)
                self.assertEqual(failure.exception.detail, bundle(locale)["gardenUI"]["stalePlot"])

    def test_recipes_settle_once_and_use_the_homemade_lines(self):
        with patch(
            "app.quest_rules.sample",
            return_value=["harvest_once", "cook_once", "homemade_once"],
        ):
            self.buy("seed", "sugar", "sugar", "hawthorn", "hawthorn")
            life.harvest(self.plant_and_age(1, 12), "en")
        self.reject(life.cook, life.CookRequest(recipe="plum_tea"), "en")
        self.assertEqual(life.garden_status("en")["bag"]["plum"], 3)
        self.buy("water", "seed", "sugar", "hawthorn")
        life.harvest(self.plant_and_age(2, 12), "zh")
        for recipe in life.RECIPES:
            body = life.CookRequest(recipe=recipe)
            life.cook(body, "en")
            self.reject(life.cook, body, "en")
            remaining = life.garden_status("en")["cooking"]["seconds"]
            self.assertTrue(0 < remaining <= 10)
            with self.sessions.begin() as s:
                life.active_cooking(s, self.uid).ends_at -= timedelta(seconds=11)
                s.scalar(select(Character)).cooldown_until = {}
            code = "homemade_" + recipe
            for locale in ("en", "zh"):
                self.assertEqual(life.garden_status(locale)["bag"][code], 1)
            self.reject(shop.buy_item, shop.ShopRequest(code=code), "en")
            state = shop.use_item(shop.ShopRequest(code=code), "en").character
            self.assertIn(state.message, bundle("en")["homemade"][recipe])
            self.assertEqual(life.garden_status("zh")["bag"][code], 0)
        self.assertTrue(all(q.completed for q in quests.get_today("en").quests))
        self.assertIn("Homemade plum tea", game.get_diary("en")[0].content)

    def test_signature_recipe_and_story_follow_save_not_language(self):
        self.buy("seed", "sugar")
        life.harvest(self.plant_and_age(1, 12), "en")
        body = life.CookRequest(recipe="snow_plum", after_id=0)
        self.reject(life.cook, body, "zh")
        self.assertEqual(life.garden_status("zh")["bag"]["plum"], 3)
        self.buy("hawthorn")
        life.cook(body, "en")
        code = "homemade_snow_plum"
        with self.sessions.begin() as session:
            life.active_cooking(session, self.uid).ends_at -= timedelta(seconds=11)
        bag = life.garden_status("zh")["bag"]
        self.assertEqual([bag[k] for k in ("sugar", "plum", "hawthorn", code)], [0, 0, 0, 1])
        self.reject(life.cook, body, "en")
        for locale in ("en", "zh"):
            catalog = almanac.collection_status(locale)["groups"]["food"]
            item = next(row for row in catalog if row["key"] == code)
            self.assertTrue(item["unlocked_at"])
            self.assertEqual(item["name"], bundle(locale)["gardenUI"]["snow_plum"])
        with self.sessions.begin() as session:
            life.receive(session, self.uid, code, 2)
        feed = shop.ShopRequest(code=code)
        for episode, locale in enumerate(("en", "zh", "en")):
            with self.sessions.begin() as session:
                c = session.scalar(select(Character))
                c.cooldown_until, c.hunger, c.mood = {}, 31, 44
            state = shop.use_item(feed, locale).character
            self.assertEqual((state.hunger, state.mood), (49, 54))
            self.assertEqual(state.message, bundle(locale)["homemade"]["snow_plum"][episode])
        for locale in ("en", "zh"):
            diary = game.get_diary(locale)[0].content
            for line in bundle(locale)["homemade"]["snow_plum"]:
                self.assertIn(line, diary)

    def test_orders_persist_and_pay_three_day_bonus_once(self):
        first_day = game.local_date() - timedelta(days=2)
        for index, kind in enumerate(("welcome", "books", "patrol")):
            body = life.StartRequest(type=kind)
            order = life.start(body, "en")
            self.reject(life.start, body, "zh")
            self.reject(life.claim, "en")
            status = life.today("en")["order"]
            self.assertEqual(status["id"], order["id"])
            self.assertEqual(
                status["ends_at"] - status["started_at"],
                timedelta(minutes=(30, 15, 45)[index]),
            )
            with self.sessions.begin() as s:
                active = life.work_order(s, self.uid)
                active.day = first_day + timedelta(days=index)
                active.ends_at -= timedelta(hours=1)
            result = life.claim("en", life.ClaimRequest(id=order["id"]))
            self.assertEqual(result["reward_coins"], (40, 25, 60)[index])
            self.assertIn(result["character"].message, game.get_diary("en")[0].content)
            self.reject(life.claim, "en")
        self.reject(life.start, body, "zh")
        c = result["character"]
        self.assertEqual(c.coins, 800 + 40 + 25 + 60 + 80)
        self.assertEqual((c.intimacy, c.exp, c.energy), (23, 10, 65))
        self.assertIn("work3", [a.code for a in c.achievements])
        self.assertTrue(life.today("zh")["order"]["claimed"])
