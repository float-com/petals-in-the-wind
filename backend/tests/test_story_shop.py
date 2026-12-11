import unittest
from datetime import datetime
from unittest.mock import patch

from app import game, shop, story  # Register all feature tables.
from app.db import Base
from app.game_text import english_diary_note
from app.main import app  # noqa: F401 - register feature tables before creating the fixture
from app.models import Character, User
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


class StoryShopTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (shop, story):
            replacement = patch.object(module, "SessionLocal", self.sessions)
            replacement.start()
            self.addCleanup(replacement.stop)
        with self.sessions.begin() as session:
            user = User(username=game.LOCAL_USERNAME)
            session.add(user)
            session.flush()
            now = datetime.now().astimezone()
            session.add(
                Character(
                    user_id=user.id,
                    coins=400,
                    exp=97,
                    intimacy=49,
                    hunger=60,
                    last_decay_at=now,
                    last_intimacy_decay_at=now,
                )
            )

    def test_story_hides_locked_text_and_persists_unlock_after_intimacy_falls(self):
        chapters = story.get_story("en").chapters
        self.assertEqual([part.unlocked for part in chapters], [True, False, False])
        self.assertEqual(chapters[1].lines, [])
        self.assertEqual(chapters[2].lines, [])
        with self.sessions.begin() as session:
            character = session.scalar(select(Character))
            character.intimacy = 80
            story.unlock_chapters(session, character)
            character.intimacy = 20
        chapters = story.get_story("zh").chapters
        self.assertTrue(all(part.unlocked for part in chapters))
        self.assertEqual(chapters[1].title, "一起出门")
        self.assertTrue(all(5 <= len(part.lines) <= 8 for part in chapters))

    def test_story_reward_is_paid_once_and_levels_up(self):
        request = story.FinishStoryRequest(chapter=1)
        first = story.finish_story(request, "en")
        replay = story.finish_story(request, "en")
        self.assertEqual((first.coins_earned, first.exp_earned), (50, 5))
        self.assertEqual(
            (first.character.coins, first.character.level, first.character.exp),
            (450, 2, 2),
        )
        self.assertEqual((replay.coins_earned, replay.exp_earned), (0, 0))
        self.assertEqual(replay.character.coins, 450)
        self.assertIsNotNone(story.get_story("en").chapters[0].finished_at)
        with self.assertRaises(HTTPException) as locked:
            story.finish_story(story.FinishStoryRequest(chapter=2), "en")
        self.assertEqual(locked.exception.status_code, 409)

    def test_shop_consumes_one_snack_and_equips_only_owned_furniture(self):
        snack = shop.ShopRequest(code="plum_cake")
        shop.buy_item(snack, "en")
        shop.buy_item(snack, "en")
        fed = shop.use_item(snack, "en").character
        self.assertEqual((fed.coins, fed.hunger), (360, 75))
        self.assertGreater(fed.cooldowns["feed"], 0)
        stock = {item.code: item.owned for item in shop.get_shop("en").items}
        self.assertEqual(stock["plum_cake"], 1)

        table = shop.LayoutRequest(code="wooden_table", placed=True)
        with self.assertRaises(HTTPException) as missing:
            shop.save_room_layout(table, "en")
        self.assertEqual(missing.exception.status_code, 409)
        shop.buy_item(shop.ShopRequest(code="wooden_table"), "zh")
        shop.save_room_layout(table, "zh")
        current = shop.get_room_layout("en").furniture
        self.assertEqual(
            [(item.code, item.position, item.placed) for item in current],
            [("wooden_table", "left_floor", True)],
        )
        shop.save_room_layout(
            shop.LayoutRequest(code="wooden_table", placed=False), "en"
        )
        self.assertFalse(shop.get_room_layout("en").furniture[0].placed)

    def test_furniture_keeps_location_and_facing_across_storage_and_locale(self):
        shop.buy_item(shop.ShopRequest(code="wooden_table"), "en")
        legacy = shop.LayoutRequest(code="wooden_table", placed=True)
        original = shop.save_room_layout(legacy, "en").furniture[0]
        self.assertFalse(original.flipped)
        move = shop.LayoutRequest(code="wooden_table", placed=True, x=74, y=87, flipped=True)
        shop.save_room_layout(move, "en")
        shop.save_room_layout(shop.LayoutRequest(code="wooden_table", placed=False), "zh")
        restored = shop.save_room_layout(legacy, "zh").furniture[0]
        self.assertEqual((restored.name, restored.x, restored.y, restored.flipped), ("木桌", 74, 87, True))
        with self.assertRaises(ValidationError):
            shop.LayoutRequest(code="wooden_table", placed=True, x=-1, y=87)
        with self.assertRaises(HTTPException):
            shop.save_room_layout(shop.LayoutRequest(code="wooden_table", placed=True, x=20, y=10), "en")
        self.assertEqual(shop.get_room_layout("zh").furniture[0], restored)

    def test_gift_grants_intimacy_once_and_is_unavailable_after_use(self):
        gift = shop.ShopRequest(code="plum_hairpin")
        shop.buy_item(gift, "en")
        character = shop.use_item(gift, "zh").character
        self.assertEqual(character.intimacy, 59)
        self.assertIn("发卡", character.message)
        with self.assertRaises(HTTPException) as empty:
            shop.use_item(gift, "zh")
        self.assertEqual(empty.exception.status_code, 409)

    def test_new_story_shop_diary_notes_are_readable_in_english(self):
        self.assertEqual(
            english_diary_note("读完了剧情「第一次见面」"),
            "Finished the chapter “Our First Meeting”",
        )
        self.assertEqual(
            english_diary_note("给小胡桃喂了「梅花糕」"),
            "Fed Little Hu Tao Plum Blossom Cake",
        )
        self.assertEqual(
            english_diary_note("送给小胡桃「小幽灵玩偶」"),
            "Gave Little Hu Tao Little Ghost Plush",
        )
