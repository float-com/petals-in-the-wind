from datetime import timedelta
from uuid import uuid4

from pydantic import ValidationError

from app import curios
from app.models import Cabinet, SpendReceipt
from tests.local_save import LocalSave
from tests.test_concurrent_actions import IsolatedPostgres


def order(code="bell", action="buy", revision=0):
    return curios.Change(code=code, action=action, revision=revision, request_id=uuid4())


class CabinetTests(LocalSave):
    handlers = (curios,)

    def test_unlock_replay_and_two_independent_slots(self):
        self.character(coins=1500)
        for n, code in enumerate(curios.PRICES):
            req = order(code, revision=n)
            player = curios.change(req, "zh")["character"]
            if n == 6:
                self.assertEqual(player.achievements[0].code, "seven_curios")
            again = curios.change(req, "en")["character"]
            self.assertEqual(again.curios, player.curios)
            self.assertEqual(again.coins, player.coins)
            self.assertFalse(again.achievements)
        self.assertEqual(player.achievements[0].code, "fourteen_curios")
        self.assertEqual(player.coins, 1500 - sum(curios.PRICES.values()) + 35 + 50)
        self.rejected(409, curios.change, order(revision=14), "en")
        self.rejected(409, curios.change, req.model_copy(update={"action": "display"}), "en")
        for n, (slot, code) in enumerate((("carry", "fan"), ("display", "homa"), ("carry", None)), 14):
            rack = curios.change(order(code, slot, n), "en")["character"].curios
            self.assertEqual(rack[slot], code)
        self.assertEqual(rack["display"], "homa")
        self.assertEqual(len(rack["owned"]), 14)
        self.rejected(409, curios.change, order("homa", "secondary", 17), "en")
        self.rejected(409, curios.change, order("watch", "polish", 17), "en")
        rack = curios.change(order("watch", "secondary", 17), "en")["character"].curios
        self.assertEqual((rack["display"], rack["secondary"]), ("homa", "watch"))
        for i in range(7):
            op = order("watch", "polish", 18 + i)
            current = curios.change(op, "en")["character"]
            self.assertEqual(curios.change(op, "en")["character"].curios, current.curios)
            self.assertTrue(current.curios["polished"])
            self.assertEqual(current.curios["care_days"], i + 1)
            self.rejected(409, curios.change, order("homa", "polish", 19 + i), "en")
            with self.sessions.begin() as db:
                db.get(Cabinet, self.uid).polished_on -= timedelta(days=1)
        self.assertEqual(current.achievements[0].code, "armory_master")
        self.assertEqual(current.coins, player.coins + 45)

    def test_unowned_stale_invalid_insufficient_and_cap(self):
        with self.assertRaises(ValidationError):
            order(None)
        with self.assertRaises(ValidationError):
            order("../lamp")
        self.character(coins=0)
        self.rejected(400, curios.change, order(), "zh")
        self.rejected(409, curios.change, order(revision=1), "zh")
        self.rejected(403, curios.change, order("paw", "carry"), "zh")
        with self.sessions.begin() as db:
            self.assertEqual(db.query(SpendReceipt).count(), 0)
            self.assertIsNone(db.get(Cabinet, self.uid))
        self.character(coins=18)
        curios.change(order(), "zh")
        with self.sessions.begin() as db:
            db.get(Cabinet, self.uid).edits = 100
        req = order("bell", "display", 1)
        self.rejected(429, curios.change, req, "zh")
        with self.sessions.begin() as db:
            db.get(Cabinet, self.uid).edited_on -= timedelta(days=1)
        self.assertEqual(curios.change(req, "zh")["character"].curios["revision"], 2)


class CabinetRaces(IsolatedPostgres):
    def test_polish_only_once_across_two_displays(self):
        curios.change(order(), "en")
        curios.change(order("bell", "display", 1), "en")
        curios.change(order("haw", "buy", 2), "en")
        before = curios.change(order("haw", "secondary", 3), "en")["character"]
        result = self.race(lambda i: curios.change(order("bell" if i % 2 else "haw", "polish", 4), "en"))
        self.assertEqual(result.count(409), 7)
        from app.game import load_game
        with self.sessions.begin() as db:
            person = load_game(db)
            cabinet = db.get(Cabinet, self.uid)
            self.assertEqual((cabinet.care_days, cabinet.revision), (1, 5))
            self.assertEqual(person.exp, before.exp + 4)
            self.assertEqual(person.mood, before.mood + 3)

    def test_competing_distinct_receipts(self):
        results = self.race(lambda _: curios.change(order(), "en"))
        self.assertEqual(results.count(409), 7)
        with self.sessions() as db:
            self.assertEqual(db.get(Cabinet, self.uid).revision, 1)
            self.assertEqual(db.query(SpendReceipt).count(), 1)
