from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from sqlalchemy import func, select

from app import events, game, gardenwork as garden, quests, shop, trips, wardrobe
from app.catalog import OUTFITS
from app.inventory import PRODUCTS, ShopItem
from app.models import Diary, Event, FlowerBox, Item, Outing, SpendReceipt
from app.schemas import EquipRequest, EventChoiceRequest, UnlockRequest
from app.v2progress import Collection
from tests.local_save import LocalSave


def purchase(code):
    return shop.ShopRequest(code=code, request_id=uuid4())


class EconomyEdges(LocalSave):
    handlers = (shop, garden, trips, events, wardrobe, quests)

    def test_insufficient_balance_rolls_back_receipt_cooldown_and_energy(self):
        self.character(coins=0, energy=10)
        buy = purchase("seed")
        self.rejected(409, game.feed, "zh")
        self.rejected(409, game.play, "en")
        self.rejected(409, shop.buy_item, buy, "zh")
        self.rejected(409, trips.feed, "en", trips.Feed(food="cookie", request_id=uuid4()))
        with self.sessions() as db:
            self.assertIsNone(db.scalar(select(SpendReceipt)))
        price = PRODUCTS["seed"].price
        self.character(coins=price + 10, energy=15, exp=75)
        for lang in ("zh", "en"):
            self.assertEqual(shop.buy_item(buy, lang).character.coins, 10)
        self.assertEqual(game.feed("zh").coins, 20)
        played = game.play("en")
        self.assertEqual((played.level, played.exp, played.energy, played.coins), (2, 0, 0, 35))
        self.assertIn("Level 2", played.message)
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(func.count()).select_from(SpendReceipt)), 1)

    def test_outfit_can_be_reactivated_but_never_purchased_twice(self):
        self.rejected(404, wardrobe.unlock_outfit, UnlockRequest(outfit="unknown"), "zh")
        self.rejected(404, wardrobe.equip, EquipRequest(background="unknown"), "en")
        key = "pajamas"
        self.character(coins=OUTFITS[key].price, level=10)
        with self.sessions.begin() as db:
            db.add(Item(user_id=self.uid, item_type="outfit", name=key, owned=False))
        get = UnlockRequest(outfit=key)
        for lang in ("en", "zh"):
            self.assertEqual(wardrobe.unlock_outfit(get, lang).coins, 0)
        self.assertEqual(wardrobe.equip(EquipRequest(outfit=key), "zh").outfit, key)

    def test_no_unknown_product_or_fake_quest_and_duplicate_furniture_spending(self):
        self.rejected(404, shop.buy_item, purchase("absent"), "en")
        self.rejected(404, shop.save_room_layout, shop.LayoutRequest(code="absent", placed=True), "zh")
        self.rejected(409, shop.use_item, purchase("seed"), "en")
        self.rejected(409, shop.use_item, purchase("bookshelf"), "zh")
        self.rejected(404, quests.claim_quest, quests.ClaimQuest(code="absent", date=game.local_date()), "en")
        self.assertIsNone(garden.today("en")["order"])
        self.rejected(409, garden.cook, garden.CookRequest(recipe="missing", after_id=0), "en")
        self.rejected(409, garden.start, garden.StartRequest(type="missing"), "en")
        self.character(coins=500)
        paid = shop.buy_item(purchase("bookshelf"), "zh").character
        self.rejected(409, shop.buy_item, purchase("bookshelf"), "en")
        self.assertEqual(self.character().coins, 500 - PRODUCTS["bookshelf"].price)
        self.assertEqual(self.character().coins, paid.coins)

    def test_restoring_inventory_preserves_placed_items_and_does_not_overfill(self):
        with self.sessions.begin() as db:
            db.add(shop.RoomLayout(user_id=self.uid, furniture_code="bed", position=shop.PLACEMENTS["bed"].position,
                                   x=21, y=74, placed=True))
        with patch.object(shop, "MAX_PLACED_FURNITURE", 1):
            with self.sessions.begin() as db:
                shop.ensure_starter_furniture(db, self.uid)
                rows = shop.room_rows(db, self.uid)
                self.assertEqual((rows["bed"].x, rows["bed"].y), (21, 74))
                self.assertEqual(sum(row.placed for row in rows.values()), 1)
            self.rejected(409, shop.save_room_layout, shop.LayoutRequest(code="chair", placed=True), "en")

    def test_store_and_regift_a_pair_on_another_day_only_pays_the_badge_once(self):
        tie = garden.Tie(action="tie", pair="snow_ink", revision=0)
        self.rejected(409, garden.bouquet, tie, "zh")
        self.rejected(409, garden.bouquet, garden.UseBouquet(action="gift", revision=0), "en")
        with self.sessions.begin() as db:
            shop.ensure_starter_furniture(db, self.uid)
            db.add(FlowerBox(user_id=self.uid, snow=2, ink=2))
        garden.bouquet(tie, "zh")
        garden.bouquet(garden.Place(action="place", table="tea_table", revision=1), "zh")
        garden.bouquet(garden.UseBouquet(action="store", revision=2), "en")
        with self.sessions() as db:
            self.assertIsNone(db.get(FlowerBox, self.uid).displayed_on)
        before = self.character()
        garden.bouquet(garden.UseBouquet(action="gift", revision=3), "en")
        garden.bouquet(tie.model_copy(update={"revision": 4}), "zh")
        with self.sessions.begin() as db:
            db.get(FlowerBox, self.uid).gift_day = game.local_date() - timedelta(days=1)
        garden.bouquet(garden.UseBouquet(action="gift", revision=5), "en")
        self.assertEqual(self.character().coins, before.coins + 45)
        with self.sessions() as db:
            self.assertEqual(len(db.scalars(select(Collection).where(Collection.type == "bouquet")).all()), 1)

    def test_outing_excludes_unaffordable_trades_and_can_top_up_existing_inventory(self):
        self.character(coins=19)
        options = []
        def choose(values):
            options.append(list(values))
            return values[0]
        with patch.object(trips, "random", return_value=0), patch.object(trips, "choice", choose):
            trips.go("en")
        self.assertNotIn("granny", options[1])
        with self.sessions.begin() as db:
            past = db.scalar(select(Outing))
            past.date -= timedelta(days=1)
            past.created_at = datetime.now(UTC) - timedelta(days=1)
            db.add(ShopItem(user_id=self.uid, item_type="food", item_code="tanghulu", owned=2))
        self.character(coins=20)
        with patch.object(trips, "random", return_value=0), patch.object(trips, "choice", side_effect=["gate", "granny"]):
            trips.go("zh")
        self.assertEqual(self.character().coins, 0)
        with self.sessions() as db:
            self.assertEqual(shop.inventory_item(db, self.uid, "tanghulu").owned, 3)

    def test_event_is_daily_and_only_the_first_choice_can_change_the_balance(self):
        bad = EventChoiceRequest(choice="not-a-choice")
        self.rejected(404, events.choose_event, bad, "zh")
        with patch.object(events, "choice", side_effect=lambda choices: choices[-1]):
            event = events.trigger_event("zh")
        self.assertTrue(event.event_code.startswith("season_"))
        self.rejected(422, events.choose_event, bad, "en")
        first, second = [EventChoiceRequest(choice=choice.id) for choice in event.choices]
        settled = events.choose_event(first, "zh")
        replay = events.choose_event(first, "en")
        self.assertEqual((settled.coins, settled.intimacy), (replay.coins, replay.intimacy))
        self.rejected(409, events.choose_event, second, "en")
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(Event.choice)), first.choice)

    def test_opening_diary_after_absence_fills_skipped_calendar_days_only_once(self):
        with self.sessions.begin() as db:
            db.scalar(select(Diary)).date -= timedelta(days=3)
        for lang in ("en", "zh"):
            rows = game.get_diary(lang)
            self.assertEqual([d.date for d in rows],
                             [game.local_date() - timedelta(days=i) for i in range(4)])
