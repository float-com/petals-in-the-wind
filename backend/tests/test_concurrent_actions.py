"""Replay real handlers on independent PostgreSQL connections in a disposable schema."""

import json
import os
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from io import StringIO
from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
from unittest.mock import patch
from uuid import uuid4

from alembic import command
from alembic.config import Config
from fastapi import HTTPException
from sqlalchemy import create_engine, schema, select
from sqlalchemy.orm import sessionmaker

from app import albumstory, diagnostics, game, gardenwork, minigames, rhythm, shop, side_stories
from app.gallery import WallRequest
from app.models import Character, FlowerBox, GameRecord, GardenPlot, SpendReceipt, WallGallery
from app.v2progress import Collection

ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.getenv("TEST_UPGRADE_URL"), "Requires an isolated TEST_UPGRADE_URL")
class IsolatedPostgres(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, HUTAO_MODE="local", HUTAO_PHOTO_DIR=directory))
        name = "qa_" + uuid4().hex
        engine = create_engine(os.environ["TEST_UPGRADE_URL"], connect_args={
            "options": f"-csearch_path={name} -clock_timeout=15000 -cstatement_timeout=20000",
        })
        self.addCleanup(engine.dispose)
        self.assertEqual(engine.dialect.name, "postgresql")
        config = Config(str(ROOT / "alembic.ini"))
        config.set_main_option("script_location", str(ROOT / "alembic"))
        with engine.begin() as db:
            db.execute(schema.CreateSchema(name))
            config.attributes["connection"] = db
            command.upgrade(config, "head")

        def drop():
            with engine.begin() as db:
                db.execute(schema.DropSchema(name, cascade=True))

        self.addCleanup(drop)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module_name, module in tuple(sys.modules.items()):
            if module_name.startswith("app.") and module and "SessionLocal" in vars(module):
                self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        with self.sessions.begin() as session:
            self.uid = game.load_game(session).user_id

    def race(self, fn, workers=8):
        barrier = Barrier(workers)

        def request(i):
            barrier.wait(timeout=20)
            try:
                return fn(i)
            except HTTPException as failure:
                return failure.status_code

        with ThreadPoolExecutor(max_workers=workers) as executor:
            return list(executor.map(request, range(workers)))



class ConcurrentActions(IsolatedPostgres):
    def test_harvest_tie_and_gift(self):
        with self.sessions.begin() as s:
            crop = GardenPlot(user_id=self.uid, plot=1, watered_steps=7,
                              planted_at=datetime.now(UTC) - timedelta(hours=13))
            s.add(crop)
        request = gardenwork.HarvestRequest(plot=1, plant_id=crop.id)
        with patch.object(gardenwork, "randrange", side_effect=[0, 1]):
            results = self.race(lambda _: gardenwork.harvest(request, "en"))
        self.assertEqual(results.count(409), 7)
        tie = gardenwork.Tie(action="tie", revision=1, pair="red_snow")
        self.assertEqual(self.race(lambda _: gardenwork.bouquet(tie, "zh")).count(409), 7)
        before = gardenwork.garden_status("en")["character"]
        gift = gardenwork.UseBouquet(action="gift", revision=2)
        self.assertEqual(self.race(lambda _: gardenwork.bouquet(gift, "en")).count(409), 7)
        with self.sessions.begin() as s:
            box = s.get(FlowerBox, self.uid)
            self.assertEqual((box.snow, box.rare_count, box.revision, box.pair), (0, 1, 3, None))
            self.assertEqual(shop.inventory_item(s, self.uid, "plum").owned, 2)
            self.assertEqual(s.scalar(select(Character.intimacy)), before.intimacy + 3)
            self.assertEqual(s.scalars(select(Collection.key).where(Collection.type == "bouquet")).all(),
                             ["red_snow"])

    def test_competing_firefly_bookmarks_and_true_ending(self):
        def turn(n, action, revision):
            return side_stories.save_turn("fireflies", side_stories.Turn(
                chapter=n, action=action, revision=revision), "en")

        results = self.race(lambda i: turn(10, "ab"[i % 2], 0))
        self.assertEqual(results.count(409), 4)
        state = side_stories.get_book("fireflies")
        self.assertEqual(state.revision, 1)
        for n, action in enumerate("bab", 10):
            state = turn(n, action, state.revision)
            state = turn(n, "secret", state.revision)
        results = self.race(lambda _: turn(13, "finish", state.revision))
        self.assertTrue(all(r.true_ending and r.revision == state.revision + 1 for r in results))

    def test_rhythm_start_tap_and_settle_once(self):
        start = minigames.StartRound(game_type="rhythm", difficulty="flurry", request_id=uuid4())
        now = datetime.now(UTC)
        with patch.object(minigames, "now_utc", return_value=now) as clock:
            rounds = self.race(lambda _: minigames.start_round(start, "en"))
            self.assertEqual(len({r.round_id for r in rounds}), 1)
            song = rounds[0]
            note = song.chart.notes[0]
            clock.return_value += timedelta(milliseconds=note.at)
            tap = rhythm.Tap(round_id=song.round_id, index=0, lane=note.lane, offset_ms=note.at)
            results = self.race(lambda _: minigames.tap_note(tap, "zh"))
            self.assertTrue(all(r["grade"] == "perfect" for r in results))
            clock.return_value = now + timedelta(seconds=song.duration_seconds)
            finish = minigames.PlayRound(round_id=song.round_id, game_type="rhythm")
            with self.sessions() as db:
                coins = db.scalar(select(Character.coins))
            results = self.race(lambda _: minigames.play_round(finish, "en"))
            self.assertEqual({r.score for r in results}, {100})
            self.assertEqual({r.character.coins for r in results}, {coins + 1})

    def test_secret_merge_prizes_paid_once_across_competing_collectors(self):
        from app import merge_game

        cells = [1024, 1024] + [0] * 14
        with patch.object(merge_game, "deal", return_value={
            "cells": cells, "score": 8192, "revision": 400, "destinations": [],
        }):
            start = minigames.StartRound(game_type="merge", request_id=uuid4())
            puzzle = minigames.start_round(start, "en")
        slide = merge_game.Slide(round_id=puzzle.round_id, direction="left", revision=400)
        self.assertEqual(minigames.slide(slide, "zh").state, "won")
        before = game.get_character("en").coins
        finish = minigames.PlayRound(round_id=puzzle.round_id, game_type="merge", revision=401)
        results = self.race(lambda _: minigames.play_round(finish, "en"))
        self.assertEqual({r.character.coins for r in results}, {before + 64 + 50 + 88})
        self.assertCountEqual([a.code for r in results for a in r.character.achievements],
                              ["wisp_stack", "golden_wisp"])

    def test_only_one_move_can_use_the_last_daily_turn(self):
        now = datetime.now(UTC)
        with self.sessions.begin() as db:
            db.add_all(GameRecord(user_id=self.uid, game_type="rps", played_at=now) for _ in range(9))
        before = game.get_character("zh").coins
        attempts = [minigames.PlayRound(game_type="rps", move="rock", request_id=uuid4()) for _ in range(8)]
        with patch.object(minigames, "now_utc", return_value=now), patch.object(minigames, "choice", return_value="scissors"):
            grants = self.race(lambda i: minigames.play_round(attempts[i], "zh"))
            self.assertEqual(grants.count(429), 7)
            winning = attempts[next(i for i, reply in enumerate(grants) if reply != 429)]
            replays = self.race(lambda _: minigames.play_round(winning, "en"))
        self.assertEqual({x.character.coins for x in replays}, {before + 10})
        with self.sessions() as db:
            self.assertEqual(len(db.scalars(select(GameRecord)).all()), 10)

    def test_one_receipt_cannot_pay_for_two_different_items(self):
        key = uuid4()
        before = game.get_character("en").coins
        orders = [shop.ShopRequest(request_id=key, code=code) for code in ("seed", "sugar")]
        purchases = self.race(lambda i: shop.buy_item(orders[i % 2], "en"))
        self.assertEqual(purchases.count(409), 4)
        with self.sessions() as db:
            receipt = db.scalars(select(SpendReceipt)).one()
            self.assertEqual(receipt.request_id, key.hex)
            self.assertEqual(db.scalar(select(Character.coins)), before - shop.PRODUCTS[receipt.item].price)
            self.assertEqual(shop.inventory_item(db, self.uid, receipt.item).owned, 1)
            other = "seed" if receipt.item == "sugar" else "sugar"
            self.assertIsNone(shop.inventory_item(db, self.uid, other))

    def test_diagnostics_read_a_consistent_postgres_snapshot(self):
        with redirect_stdout(StringIO()) as output:
            self.assertEqual(diagnostics.main(["--lang", "en"]), 0)
        data = json.loads(output.getvalue())
        self.assertEqual(data["activity"]["players"], 1)
        self.assertEqual(data["storage"]["cards"], 0)

    def test_competing_frames(self):
        photo = albumstory.save_photo("en", albumstory.PhotoRequest(token=uuid4()))["photo"]["id"]
        requests = [WallRequest(left=photo, right=None, rail="sides", revision=0),
                    WallRequest(left=None, right=photo, rail="beam", revision=0)]
        results = self.race(lambda i: albumstory.arrange_wall(requests[i % 2], "en"))
        self.assertEqual(results.count(409), 4)
        with self.sessions.begin() as s:
            wall = s.get(WallGallery, self.uid)
            self.assertEqual((wall.edits, wall.revision), (1, 1))
            self.assertEqual({wall.left_photo_id, wall.right_photo_id}, {None, photo})
