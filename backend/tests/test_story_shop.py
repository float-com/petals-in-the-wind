import unittest
from datetime import datetime
from uuid import uuid4
from unittest.mock import patch

from app import game, shop, story  # Register all feature tables.
from app.db import Base
from app.game_text import english_diary_note
from app.main import app  # noqa: F401 - register feature tables before creating the fixture
from app.models import Character, SpendReceipt, User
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

    def test_spend_receipts_retry_rate_and_rollback(self):
        gift = shop.ShopRequest(code="plum_hairpin", request_id=uuid4())
        with self.assertRaises(HTTPException):
            shop.use_item(gift, "zh")
        first = shop.buy_item(gift, "en").character
        self.assertEqual(shop.buy_item(gift, "zh").character.coins, first.coins)
        with self.sessions.begin() as db:
            now = datetime.now().astimezone()
            for _ in range(59):
                db.add(SpendReceipt(user_id=1, request_id=uuid4().hex, item="seed",
                                    operation="buy", created_at=now))
        with self.assertRaises(HTTPException) as busy:
            shop.buy_item(shop.ShopRequest(code="seed", request_id=uuid4()), "zh")
        self.assertEqual(busy.exception.status_code, 429)
        self.assertEqual(shop.buy_item(gift, "zh").character.coins, first.coins)
        with self.sessions() as db:
            self.assertEqual(shop.inventory_item(db, 1, gift.code).owned, 1)

    def test_shop_consumes_one_snack_and_equips_only_owned_furniture(self):
        snack = shop.ShopRequest(request_id=uuid4(), code="plum_cake")
        shop.buy_item(shop.ShopRequest(code=snack.code, request_id=uuid4()), "en")
        shop.buy_item(shop.ShopRequest(code=snack.code, request_id=uuid4()), "en")
        fed = shop.use_item(snack, "en").character
        self.assertEqual((fed.coins, fed.hunger), (360, 75))
        self.assertGreater(fed.cooldowns["feed"], 0)
        stock = {item.code: item.owned for item in shop.get_shop("en").items}
        self.assertEqual(stock["plum_cake"], 1)

        table = shop.LayoutRequest(code="wooden_table", placed=True)
        with self.assertRaises(HTTPException) as missing:
            shop.save_room_layout(table, "en")
        self.assertEqual(missing.exception.status_code, 409)
        shop.buy_item(shop.ShopRequest(request_id=uuid4(), code="wooden_table"), "zh")
        shop.save_room_layout(table, "zh")
        current = shop.get_room_layout("en").furniture
        self.assertEqual(
            [(item.code, item.position, item.placed) for item in current if item.code == "wooden_table"],
            [("wooden_table", "left_floor", True)],
        )
        shop.save_room_layout(
            shop.LayoutRequest(code="wooden_table", placed=False), "en"
        )
        self.assertFalse(shop.get_room_layout("en").furniture[0].placed)

    def test_furniture_keeps_location_and_facing_across_storage_and_locale(self):
        shop.buy_item(shop.ShopRequest(request_id=uuid4(), code="wooden_table"), "en")
        legacy = shop.LayoutRequest(code="wooden_table", placed=True)
        original = shop.save_room_layout(legacy, "en").furniture[0]
        self.assertFalse(original.flipped)
        move = shop.LayoutRequest(code="wooden_table", placed=True, x=74, y=82, flipped=True)
        shop.save_room_layout(move, "en")
        shop.save_room_layout(shop.LayoutRequest(code="wooden_table", placed=False), "zh")
        restored = shop.save_room_layout(legacy, "zh").furniture[0]
        self.assertEqual((restored.name, restored.x, restored.y, restored.flipped), ("木桌", 74, 82, True))
        with self.assertRaises(ValidationError):
            shop.LayoutRequest(code="wooden_table", placed=True, x=-1, y=87)
        with self.assertRaises(HTTPException):
            shop.save_room_layout(shop.LayoutRequest(code="wooden_table", placed=True, x=20, y=10), "en")
        self.assertEqual(shop.get_room_layout("zh").furniture[0], restored)

    def test_starter_furniture_preserves_existing_layout_and_stays_stored(self):
        with self.sessions.begin() as session:
            user_id = session.scalar(select(User.id))
            session.add(shop.ShopItem(user_id=user_id, item_code="wooden_table", item_type="furniture", owned=1))
            session.add(shop.RoomLayout(
                user_id=user_id, furniture_code="wooden_table", position="left_floor",
                placed=True, x=29, y=76, flipped=True,
            ))

        furniture = {item.code: item for item in shop.get_room_layout("en").furniture}
        table = furniture["wooden_table"]
        self.assertEqual((table.x, table.y, table.flipped), (29, 76, True))
        bed = furniture["bed"]
        self.assertTrue(bed.placed)
        self.assertNotEqual((bed.x, bed.y), (29, 76))
        with self.sessions.begin() as session:
            rows = shop.room_rows(session, session.scalar(select(User.id)))
            self.assertFalse(shop.placement_conflicts("bed", bed.x, bed.y, rows))
        self.assertTrue(furniture["chair"].placed)
        self.assertTrue(furniture["tea_table"].placed)
        shop.save_room_layout(shop.LayoutRequest(code="chair", placed=False), "en")
        catalog = {item.code: item for item in shop.get_shop("en").items}
        self.assertTrue(all(catalog[code].owned == 1 for code in shop.STARTER_FURNITURE))
        self.assertTrue(all(catalog[code].price == 0 for code in shop.STARTER_FURNITURE))
        furniture = {item.code: item for item in shop.get_room_layout("zh").furniture}
        self.assertFalse(furniture["chair"].placed)
        with self.sessions.begin() as session:
            self.assertEqual(session.scalar(select(Character.coins)), 400)

    def test_stored_piece_finds_free_space_when_its_old_spot_was_taken(self):
        shop.save_room_layout(shop.LayoutRequest(code="chair", placed=False), "en")
        shop.save_room_layout(shop.LayoutRequest(code="tea_table", placed=True, x=58, y=78), "en")
        layout = shop.save_room_layout(shop.LayoutRequest(code="chair", placed=True), "zh")
        pieces = {item.code: item for item in layout.furniture}
        self.assertTrue(pieces["chair"].placed)
        self.assertNotEqual((pieces["chair"].x, pieces["chair"].y), (58, 78))
        self.assertEqual((pieces["tea_table"].x, pieces["tea_table"].y), (58, 78))

    def test_layout_rejects_overlapping_move_and_allows_rug_below_furniture(self):
        original = {item.code: item for item in shop.get_room_layout("en").furniture}
        with self.assertRaises(HTTPException) as overlap:
            shop.save_room_layout(shop.LayoutRequest(code="chair", placed=True, x=29, y=76), "en")
        self.assertEqual(overlap.exception.status_code, 409)
        self.assertIn("overlaps", overlap.exception.detail)
        unchanged = {item.code: item for item in shop.get_room_layout("en").furniture}
        self.assertEqual(unchanged["chair"], original["chair"])
        shop.buy_item(shop.ShopRequest(request_id=uuid4(), code="rug"), "en")
        layout = shop.save_room_layout(shop.LayoutRequest(code="rug", placed=True, x=73, y=92), "en")
        self.assertTrue(next(item for item in layout.furniture if item.code == "rug").placed)

    def test_gift_grants_intimacy_once_and_is_unavailable_after_use(self):
        gift = shop.ShopRequest(request_id=uuid4(), code="plum_hairpin")
        shop.buy_item(gift, "en")
        character = shop.use_item(shop.ShopRequest(code=gift.code, request_id=uuid4()), "zh").character
        self.assertEqual(character.intimacy, 59)
        self.assertIn("发卡", character.message)
        with self.assertRaises(HTTPException) as empty:
            shop.use_item(shop.ShopRequest(code=gift.code, request_id=uuid4()), "zh")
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
