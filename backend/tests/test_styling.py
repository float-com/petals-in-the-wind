from uuid import uuid4

from pydantic import ValidationError

from app import curios, game, rewards, styling, wardrobe
from app.models import Cabinet, Item, SpendReceipt
from app.schemas import EquipRequest, UnlockRequest
from tests.local_save import LocalSave
from tests.test_concurrent_actions import IsolatedPostgres


def change(code, revision, slot="accessory", action="buy"):
    return styling.Change(code=code, slot=slot, action=action, revision=revision, request_id=uuid4())


def plan(action, slot=1, revision=0, name=None):
    return wardrobe.LookAction(slot=slot, revision=revision, action=action, name=name)


class Looks(LocalSave):
    handlers = (wardrobe, curios)

    def test_all_unlocks_exact_price_and_gifts(self):
        self.character(coins=2500)
        start = game.get_character("en")
        self.assertEqual(start.style["owned"], [])
        self.assertEqual(set(styling.PRICES) | set(styling.GIFTS), set(styling.ACCESSORIES + styling.AURAS))
        for i, code in enumerate(styling.PRICES):
            command = change(code, i, "aura" if code in styling.AURAS else "accessory")
            current = wardrobe.adorn(command, "zh")
            again = wardrobe.adorn(command, "en")
            self.assertEqual(current.style, again.style)
            self.assertEqual(current.coins, again.coins)
            self.assertIn(code, current.style["owned"])
            self.assertIsNone(current.style["accessory"])
        self.assertEqual(current.coins, start.coins - sum(styling.PRICES.values()))
        self.rejected(403, wardrobe.adorn, change("crown", 10, action="equip"), "en")
        with self.sessions.begin() as db:
            player = game.load_game(db)
            for code in styling.GIFTS.values():
                rewards.unlock_achievement(db, player, code, "zh")
        self.assertEqual(len(game.get_character("zh").style["owned"]), 12)
        self.assertEqual(wardrobe.adorn(change("crown", 10, action="equip"), "en").style["accessory"], "crown")
        result = wardrobe.adorn(change("moon", 11, "aura", "equip"), "en")
        self.assertEqual((result.style["accessory"], result.style["aura"]), ("crown", "moon"))

    def test_unowned_wrong_slot_debit_and_stale_tab(self):
        for code, slot in (("moon", "aura"), ("scarf", "aura"), ("petals", "accessory"), ("bad", "aura")):
            with self.assertRaises(ValidationError):
                change(code, 0, slot)
        self.rejected(403, wardrobe.adorn, change("scarf", 0, action="equip"), "en")
        order = change("scarf", 0)
        self.character(coins=1)
        self.rejected(409, wardrobe.adorn, order, "en")
        self.character(coins=90)
        wardrobe.adorn(order, "zh")
        self.rejected(409, wardrobe.adorn, change("tassel", 0), "zh")
        self.rejected(409, wardrobe.adorn, order.model_copy(update={"code": "blossom"}), "en")
        self.rejected(409, wardrobe.adorn, change("scarf", 1), "zh")
        self.assertEqual(self.character().coins, 52)

    def test_save_preview_does_not_equip_or_spend_and_stale_wear_is_atomic(self):
        self.character(coins=200)
        choice = dict(background="snow_lodge", outfit="default", carry=None, accessory="scarf", aura=None)
        save = wardrobe.LookAction(action="save", selection=choice, name="Snow", revision=0, slot=2)
        self.rejected(409, wardrobe.change_look, save, "en")
        wardrobe.adorn(change("scarf", 0), "en")
        original = wardrobe.change_look(save, "en")
        self.assertEqual(original.coins, 162)
        self.assertIsNone(original.style["accessory"])
        self.assertNotEqual(original.background, choice["background"])
        self.assertEqual(original.style["plans"][0]["accessory"], "scarf")
        with self.assertRaises(ValidationError):
            wardrobe.LookAction(action="apply", selection=choice, revision=1, slot=2)
        command = styling.Wear(**choice, revision=1, rack_revision=0)
        for change_set in (dict(carry="bell"), dict(aura="scarf"), dict(revision=0),
                           dict(rack_revision=1), dict(outfit="jade"), dict(background="space")):
            self.rejected(409, wardrobe.wear, command.model_copy(update=change_set), "zh")
        self.assertEqual(self.character().background, original.background)
        current = wardrobe.wear(command, "en")
        self.assertEqual(current.style["accessory"], "scarf")
        self.assertEqual(current.background, choice["background"])
        self.assertEqual(current.coins, original.coins)
        self.rejected(409, wardrobe.wear, command, "zh")
        wardrobe.equip(EquipRequest(background="hall"), "en")
        self.rejected(409, wardrobe.wear, command.model_copy(update={"revision": 2}), "zh")

    def test_six_plans_are_named_replaced_and_applied_atomically(self):
        self.character(coins=900, level=8)
        wardrobe.unlock_outfit(UnlockRequest(outfit="jade"), "en")
        wardrobe.equip(EquipRequest(outfit="jade", background="bamboo"), "en")
        for slot, code, i in (("aura", "petals", 1), ("accessory", "blossom", 3)):
            wardrobe.adorn(change(code, i, slot), "en")
            wardrobe.adorn(change(code, i+1, slot, "equip"), "en")
        for i, action in enumerate(("buy", "carry")):
            curios.change(curios.Change(code="bell", revision=i, action=action, request_id=uuid4()), "en")
        for i in range(1, 7):
            saved = wardrobe.change_look(plan("save", i, name=f"花 {i}"), "en")
        self.assertEqual(len(saved.style["plans"]), 6)
        for slot in (0, 7, False):
            with self.assertRaises(ValidationError):
                plan("apply", slot)
        self.rejected(409, wardrobe.change_look, plan("save", name="旧窗口"), "zh")
        wardrobe.change_look(plan("rename", 6, 1, "  晴窗  "), "zh")
        self.rejected(409, wardrobe.change_look, plan("apply", 6, 1), "en")
        wardrobe.equip(EquipRequest(outfit="default", background="hall"), "en")
        wardrobe.adorn(change(None, 6, action="equip"), "en")
        wardrobe.adorn(change(None, 7, "aura", "equip"), "en")
        curios.change(curios.Change(code=None, revision=2, action="carry", request_id=uuid4()), "en")
        wardrobe.change_look(plan("save", 1, 1, "No extras"), "en")
        with self.sessions.begin() as db:
            db.get(Cabinet, self.uid).edits = 100
        self.rejected(429, wardrobe.change_look, plan("apply", 6, 2), "en")
        self.assertEqual(self.character().outfit, "default")
        self.assertIsNone(self.character().aura)
        with self.sessions.begin() as db:
            db.get(Cabinet, self.uid).edits = 99
        for _ in range(2):
            current = wardrobe.change_look(plan("apply", 6, 2), "en")
            self.assertEqual(current.style["plans"][-1]["name"], "晴窗")
            self.assertEqual((current.outfit, current.background, current.curios["carry"]), ("jade", "bamboo", "bell"))
            self.assertEqual((current.style["accessory"], current.style["aura"]), ("blossom", "petals"))
            self.assertEqual(current.curios["revision"], 4)


class StyleRaces(IsolatedPostgres):
    def test_only_one_distinct_receipt_can_win(self):
        result = self.race(lambda _: wardrobe.adorn(change("scarf", 0), "en"))
        self.assertEqual(result.count(409), 7)
        with self.sessions() as db:
            self.assertEqual(db.query(Item).filter_by(item_type="adornment").count(), 1)
            self.assertEqual(db.query(SpendReceipt).count(), 1)
