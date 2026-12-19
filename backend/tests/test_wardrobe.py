import unittest
from unittest.mock import patch

from app import almanac, game, v2progress, wardrobe
from app.db import Base
from app.main import app  # noqa: F401 - register all feature tables
from app.models import Achievement, Character, User
from app.schemas import EquipRequest, UnlockRequest
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

ORIGINAL = ("default", "pajamas", "gothic", "techwear")
ADDITIONS = (
    "reindeer",
    "jade",
    "detective",
    "sailor",
    "patisserie",
    "witch",
    "neon",
    "bunny",
)


class WardrobeTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, almanac, wardrobe):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        with self.sessions.begin() as session:
            session.add(User(username=game.LOCAL_USERNAME))
            game.load_game(session)

    def fund(self, level=3):
        with self.sessions.begin() as session:
            character = session.scalar(select(Character))
            character.level = level
            character.coins = 3000

    def test_six_free_rooms_and_hidden_outfit_pairs(self):
        rooms = wardrobe.get_outfits("en").backgrounds
        self.assertEqual(len(rooms), 6)
        self.assertEqual(len(set(x.name for x in rooms)), 6)
        keys = []
        for room, pair in (("bamboo", ["jade", "bunny"]), ("harbor", ["sailor", "detective"]),
                           ("snow_lodge", ["pajamas", "reindeer"])):
            before = game.get_character("zh")
            result = wardrobe.equip(EquipRequest(background=room), "en")
            self.assertEqual((result.background, result.coins), (room, before.coins))
            for outfit in pair:
                result.outfit = outfit
                keys.append(v2progress.seasonal_scene(result, "rain", "morning"))
        self.assertEqual(len(set(keys)), 6)
        self.assertNotIn(None, keys)

    def test_catalog_and_collection_agree_in_both_languages(self):
        en = wardrobe.get_outfits("en").outfits
        zh = wardrobe.get_outfits("zh").outfits
        self.assertEqual(tuple(item.id for item in en), ORIGINAL + ADDITIONS)
        self.assertEqual([item.id for item in en if item.owned], ["default"])
        self.assertEqual([item.price for item in en[:4]], [0, 100, 180, 260])
        for locale, items in (("en", en), ("zh", zh)):
            status = almanac.collection_status(locale)
            self.assertEqual(status["total"], 36)
            self.assertEqual(
                [(row["key"], row["name"]) for row in status["groups"]["outfit"]],
                [(item.id, item.name) for item in items],
            )
        for a, b in zip(en, zh, strict=True):
            self.assertEqual((a.id, a.level, a.price), (b.id, b.level, b.price))
            self.assertNotEqual(a.name, b.name)
            self.assertNotEqual(a.description, b.description)

    def test_new_outfits_require_ownership_level_and_coins(self):
        for action, request in (
            (wardrobe.equip, EquipRequest(outfit="reindeer")),
            (wardrobe.unlock_outfit, UnlockRequest(outfit="reindeer")),
        ):
            with self.assertRaises(HTTPException) as failure:
                action(request, "en")
            self.assertEqual(failure.exception.status_code, 409)
        state = game.get_character("zh")
        self.assertEqual((state.coins, state.outfit), (80, "default"))
        self.fund(level=1)
        with self.assertRaises(HTTPException) as locked:
            wardrobe.unlock_outfit(UnlockRequest(outfit="witch"), "zh")
        self.assertEqual(locked.exception.status_code, 409)
        self.assertEqual(game.get_character("en").coins, 3000)

    def test_any_four_outfits_still_earn_the_original_reward_once(self):
        self.fund(level=1)
        for count, key in enumerate(("reindeer", "bunny", "sailor", "patisserie"), 2):
            state = wardrobe.unlock_outfit(UnlockRequest(outfit=key), "en")
            expected = ["wardrobe4"] if count == 4 else []
            self.assertEqual([a.code for a in state.achievements], expected)
        self.assertEqual(state.coins, 3000 - 100 - 100 - 120 - 120 + 120)

    def test_existing_save_keeps_its_reward_and_adds_eight_outfits(self):
        self.fund()
        for key in ORIGINAL[1:]:
            state = wardrobe.unlock_outfit(UnlockRequest(outfit=key), "en")
        self.assertEqual([a.code for a in state.achievements], ["wardrobe4"])
        state = wardrobe.equip(EquipRequest(outfit="techwear", background="cyber"), "zh")
        with self.sessions.begin() as session:
            character = session.scalar(select(Character))
            for group, keys in v2progress.COLLECTION.items():
                if group != "outfit":
                    for key in keys:
                        v2progress.collect(session, character, group, key)
        original = almanac.collection_status("en")
        self.assertEqual((original["collected"], original["total"]), (28, 36))
        balance = state.coins
        for item in wardrobe.get_outfits("en").outfits[4:]:
            request = UnlockRequest(outfit=item.id)
            balance -= item.price
            self.assertEqual(wardrobe.unlock_outfit(request, "zh").coins, balance)
            self.assertEqual(wardrobe.unlock_outfit(request, "en").coins, balance)
            wardrobe.equip(EquipRequest(outfit=item.id), "zh")
            state = game.get_character("en")
            self.assertEqual((state.outfit, state.background), (item.id, "cyber"))
            self.assertIn(item.name, game.get_diary("en")[0].content)
        final = almanac.collection_status("en")
        self.assertEqual((final["collected"], final["total"]), (36, 36))
        self.assertEqual(
            final["groups"]["outfit"][:4], original["groups"]["outfit"][:4]
        )
        self.assertTrue(all(item.owned for item in wardrobe.get_outfits("zh").outfits))
        with self.sessions() as session:
            self.assertEqual(
                session.scalars(select(Achievement.code)).all(), ["wardrobe4"]
            )
