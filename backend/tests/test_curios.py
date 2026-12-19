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
        self.character(coins=500)
        for n, code in enumerate(curios.PRICES):
            req = order(code, revision=n)
            player = curios.change(req, "zh")["character"]
            again = curios.change(req, "en")["character"]
            self.assertEqual(again.curios, player.curios)
            self.assertEqual(again.coins, player.coins)
            self.assertFalse(again.achievements)
        self.assertEqual(player.achievements[0].code, "seven_curios")
        self.assertEqual(player.coins, 500 - sum(curios.PRICES.values()) + 35)
        self.rejected(409, curios.change, order(revision=7), "en")
        self.rejected(409, curios.change, req.model_copy(update={"action": "display"}), "en")
        for n, (slot, code) in enumerate((("carry", "fan"), ("display", "homa"), ("carry", None)), 7):
            rack = curios.change(order(code, slot, n), "en")["character"].curios
            self.assertEqual(rack[slot], code)
        self.assertEqual(rack["display"], "homa")
        self.assertEqual(len(rack["owned"]), 7)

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
    def test_competing_distinct_receipts(self):
        results = self.race(lambda _: curios.change(order(), "en"))
        self.assertEqual(results.count(409), 7)
        with self.sessions() as db:
            self.assertEqual(db.get(Cabinet, self.uid).revision, 1)
            self.assertEqual(db.query(SpendReceipt).count(), 1)
