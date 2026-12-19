"""Exercise game writes in process only, using one disposable PostgreSQL schema."""

import asyncio
from io import BytesIO
import os
from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

import httpx2
from sqlalchemy import func, select

from app import save_archive, auth, game, gardenwork, merge_game, minigames, quest_rules, shop, trips, v2progress
from app.focus import Study
from app.main import app
from app.models import (
    Character, Chat, GardenPlot, PlayerFeedback, SpendReceipt, User, WorkOrder,
)
from tests.test_concurrent_actions import IsolatedPostgres
from tests.test_photo_storage import webp
from tests.test_voice import mock_audio, setup_audio


def token():
    return str(uuid4())


class WriteContract(IsolatedPostgres):
    def test_parallel_player_actions(self):
        self.enterContext(patch.dict(os.environ, HUTAO_MODE="invite", HUTAO_COOKIE_SECURE="true"))
        self.enterContext(patch.object(auth, "login_window", auth.LoginWindow()))
        self.paths = set()
        asyncio.run(self.visit())
        expected = {(method.upper(), path) for path, methods in app.openapi()["paths"].items()
                    for method in methods if method in ("post", "put", "delete", "patch")}
        self.assertEqual(self.paths, expected)

    async def concurrent(self, path, data=None, method="POST", *, route=None, once=False, allowed=(200,)):
        self.paths.add((method, "/api/" + (route or path)))
        args = {"json": data}
        if isinstance(data, bytes):
            args = {"content": data, "headers": {"content-type": "image/webp"}}
        responses = await asyncio.gather(*(self.client.request(method, "/api/" + path, **args)
                                           for _ in range(8)))
        codes = [r.status_code for r in responses]
        for result in responses:
            self.assertIn(result.status_code, allowed, (route or path, codes, result.text[:140]))
        ok = [r.content if r.headers.get("content-type") == "audio/wav" else r.json()
              for r in responses if r.is_success]
        self.assertGreater(len(ok), 0, (route or path, codes, responses[0].text[:140]))
        if once:
            self.assertEqual(len(ok), 1, path)
        return ok

    def balance(self):
        with self.sessions() as db:
            return db.scalar(select(Character.coins).where(Character.user_id == self.uid))

    async def visit(self):
        code = auth.manage_invite("issue", "player")
        origin = "https://game.test"
        async with httpx2.AsyncClient(transport=httpx2.ASGITransport(app=app), base_url=origin,
                                     headers={"origin": origin}) as self.client:
            await self.concurrent("auth/login", {"code": code})
            await self.concurrent("preferences", {"language": "zh"})
            with self.sessions.begin() as db:
                self.uid = db.scalar(select(User.id).where(User.username == "player"))
                player = db.scalar(select(Character).where(Character.user_id == self.uid))
                player.coins, player.level, player.intimacy = 5000, 15, 100
            await self.inputs()
            await self.care()
            await self.purchases()
            await self.garden()
            await self.album()
            await self.books_and_games()
            await self.rewards()
            initial = self.balance()
            req = {"action": "buy", "code": "bell", "revision": 0, "request_id": token()}
            await self.concurrent("curios", req)
            self.assertEqual(self.balance(), initial - 18)
            await self.concurrent("curios", req | {"action": "display", "revision": 1, "request_id": token()})
            self.assertEqual((await self.client.get("/api/character")).json()["curios"]["revision"], 2)
            before = self.balance()
            revision = (await self.client.get("/api/character")).json()["style"]["revision"]
            deco = {"slot": "accessory", "code": "scarf", "action": "buy", "revision": revision, "request_id": token()}
            await self.concurrent("outfits/adorn", deco)
            self.assertEqual(self.balance(), before - 38)
            await self.concurrent("outfits/adorn", dict(slot="accessory", code="scarf", action="equip", revision=revision + 1),
                                  once=True, allowed=(200, 409))
            await self.concurrent("outfits/wear", dict(
                outfit="default", background="harbor", accessory="scarf", aura=None, carry="bell",
                rack_revision=2, revision=revision + 2,
            ), once=True, allowed=(200, 409))
            await self.concurrent("outfits/plans", dict(action="save", slot=6, revision=0, name="冬"),
                                  once=True, allowed=(200, 409))
            for endpoint in ("save/preview", "save/restore"):
                path = "/api/" + endpoint
                self.paths.add(("POST", path))
                results = await asyncio.gather(*(self.client.post(path, content=b"bad") for _ in range(8)))
                self.assertEqual([r.status_code for r in results], [403] * 8)
            # Run the serializer on the busy fixture, bypassing HTTP only here.
            # The real invite routes above must never export or replace saves.
            with self.sessions.begin() as db, BytesIO() as stream:
                save_archive.pack(db, self.uid, stream, "en")
            await self.concurrent("auth/logout", allowed=(200, 401))
            self.assertEqual((await self.client.get("/api/character")).status_code, 401)

    async def inputs(self):
        private = "private-field"
        for query in ("limit=81", "limit=-1", "before_id=0", "after_id=2147483648", "after_id=2&before_id=7"):
            self.assertEqual((await self.client.get("/api/chat/history?" + query)).status_code, 422)
        for path, data in (
            ("chat/send", {"message": private + "\0"}),
            ("chat/send", {"message": private * 50}),
            ("shop/buy", {"code": "seed", private: "unknown"}),
            ("photos/favorite", {"id": True, "favorite": True}),
            ("photos/favorite", {"id": 2**31, "favorite": True}),
            ("calendar/gift", {"day": 0}),
            ("kitchen/cook", {"recipe": "plum_tea"}),
            ("work/claim", {}),
            ("photos/save", {}),
            ("games/play", {"game_type": "rps", "move": "rock"}),
            ("focus/control", {"action": "stop", "revision": False, "token": token()}),
            ("garden/water", {"plot": 4, "plant_id": 2**32, "step": -1}),
            ("games/merge", {"revision": True, "direction": "down", "cells": [2048]}),
            ("games/rhythm/tap", {"index": -1, "round_id": -1, "offset_ms": -1, "lane": 9}),
        ):
            result = await self.client.post("/api/" + path, json=data)
            self.assertEqual(result.status_code, 422, path)
            self.assertNotIn(private, result.text)
            for issue in result.json()["detail"]:
                self.assertEqual(set(issue), {"loc", "type", "msg"})
        self.assertEqual(self.balance(), 5000)

    async def care(self):
        act = self.concurrent
        await act("life/first-tea/finish")
        visit = token()
        await act("life/visit", {"visit_id": visit, "phase": "enter"})
        await act("life/respond", {"visit_id": visit, "choice": "home"}, allowed=(200, 409))
        label = "<em>梅&茶</em>"
        await act("life/preferences", {"nickname": label}, "PUT")
        await act("life/promise", {"kind": "rain", "request_id": token()})
        for action in ("feed", "pet", "play", "rest", "signin"):
            await act("character/" + action, once=True, allowed=(200, 409, 429))
        await act("titles", {"code": "first_feed", "revision": 0})
        await act("outfits/unlock", {"outfit": "reindeer"})
        await act("outfits/equip", {"outfit": "reindeer"})
        event = (await act("events/trigger"))[0]
        await act("events/choose", {"choice": event["choices"][0]["id"]})
        turn = await act("chat/send", {"message": label}, once=True, allowed=(200, 429))
        setup_audio(self, mock_audio)
        audio = await act(f"voice/{turn[0]['id']}", {"consent": True}, route="voice/{message_id}")
        self.assertEqual(len(set(audio)), 1)
        self.assertEqual(audio[0][:4], b"RIFF")
        await act("feedback", {"message": label, "request_id": uuid4().hex,
                               "category": "idea", "page": "/", "version": app.version})
        await act("blessings", {"request_id": uuid4().hex, "motif": "plum", "wish": "peace"})
        with self.sessions() as db:
            self.assertEqual(db.scalars(select(Chat.content).where(
                Chat.user_id == self.uid, Chat.role == "user")).all(), [label])
            self.assertEqual(db.scalar(select(func.count()).select_from(PlayerFeedback)), 1)
        await act("outing/go", once=True, allowed=(200, 409))

    async def purchases(self):
        act = self.concurrent
        purchase = {"code": "plum_hairpin", "request_id": token()}
        await act("shop/buy", purchase)
        with self.sessions() as db:
            self.assertEqual(shop.inventory_item(db, self.uid, "plum_hairpin").owned, 1)
        self.assertEqual((await self.client.post("/api/shop/use", json=purchase)).status_code, 409)
        await act("shop/use", {**purchase, "request_id": token()})
        await act("ghost/rename", {"name": "<em>梅&茶</em>"})
        before = self.balance()
        await act("ghost/feed", {"food": "cookie", "request_id": token()})
        self.assertEqual(self.balance(), before - 5)
        with self.sessions.begin() as db:
            pet = db.get(trips.GhostPet, self.uid)
            self.assertEqual(pet.feed_count, 1)
            pet.level = 5
            self.assertEqual(db.scalar(select(func.count()).select_from(SpendReceipt)), 3)
        target = (await act("ghost/play", {}, once=True, allowed=(200, 409)))[0]
        for _ in range(5):
            target = (await act("ghost/play", {"target": target["target"]}, once=True, allowed=(200, 409)))[0]
        self.assertEqual(target["hits"], 5)
        for item in ("red_lantern", "seed", "water"):
            await act("shop/buy", {"code": item, "request_id": token()})
        await act("room/layout", {"code": "red_lantern", "placed": True})
        await act("room/presets", {"action": "save", "slot": 1, "revision": 0, "name": "花影"},
                  once=True, allowed=(200, 409))

    async def garden(self):
        async def one(path, data):
            return (await self.concurrent(path, data, once=True, allowed=(200, 409)))[0]

        await one("garden/plant", {"plot": 1})
        with self.sessions() as db:
            plant = db.scalar(select(GardenPlot))
        crop = {"plot": 1, "plant_id": plant.id}
        await one("garden/water", {**crop, "step": 0})
        with self.sessions.begin() as db:
            db.get(GardenPlot, plant.id).planted_at = datetime.now(UTC) - timedelta(hours=13)
        with patch.object(gardenwork, "randrange", side_effect=[0, 1]):
            await one("garden/harvest", crop)
        await one("garden/bouquet", {"revision": 1, "action": "tie", "pair": "red_snow"})
        await one("garden/bouquet", {"revision": 2, "action": "gift"})
        await one("kitchen/cook", {"recipe": "plum_tea", "after_id": 0})
        work = await one("work/start", {"type": "books"})
        with self.sessions.begin() as db:
            db.get(WorkOrder, work["id"]).ends_at = datetime.now(UTC) - timedelta(seconds=2)
        before = self.balance()
        await one("work/claim", {"id": work["id"]})
        self.assertEqual(self.balance(), before + 25)

    async def album(self):
        act = self.concurrent
        image = webp()
        cards = await act("photos/save", {"token": token()})
        self.assertEqual(len({c["photo"]["id"] for c in cards}), 1)
        card = cards[0]["photo"]["id"]
        await act(f"photos/{card}/image", image, "PUT", route="photos/{photo_id}/image")
        shots = await act(f"photos/capture/{token()}", image, "PUT", route="photos/capture/{token}")
        self.assertEqual(len({c["photo"]["id"] for c in shots}), 1)
        await act("photos/favorite", {"id": card, "favorite": True})
        await act("room/wall", {"left": card, "right": shots[0]["photo"]["id"], "rail": "beam", "revision": 0})
        await act(f"photos/{card}", method="DELETE", route="photos/{photo_id}", once=True, allowed=(200, 404))
        data = (await self.client.get("/api/photos/list")).json()
        self.assertEqual((data["taken"], len(data["photos"]), data["wall"]["revision"]), (2, 1, 2))

    async def books_and_games(self):
        act = self.concurrent
        await act("story/finish", {"chapter": 1})
        await act("story/read", {"chapter": 4, "branch": "a"})
        await act("story/letters", {"chapter": 6, "action": "b"})
        await act("story/books/fireflies", {"chapter": 10, "action": "b", "revision": 0},
                  route="story/books/{book}")
        for i, branch in enumerate("aba"):
            for j, option in enumerate(("secret", branch)):
                r = await self.client.post("/api/story/books/lanterns", json={
                    "chapter": 14 + i, "action": option, "revision": 2 * i + j,
                })
                self.assertEqual(r.status_code, 200)
        initial = self.balance()
        lit = await act("story/books/lanterns", {"chapter": 17, "action": "finish", "revision": 6},
                        route="story/books/{book}")
        self.assertTrue(all(result["true_ending"] for result in lit))
        self.assertEqual(sum(bool(result["character"]) for result in lit), 1)
        self.assertEqual(self.balance(), initial + 60)
        answers = await act("poetry/answer", {"kind": "verse", "turn": 0, "choice": 0})
        self.assertEqual({answer["verse"]["turn"] for answer in answers}, {1})
        await act("games/play", {"game_type": "rps", "move": "rock", "request_id": token()})
        with patch.object(minigames, "now_utc", return_value=datetime.now(UTC)) as now:
            songs = await act("games/start", {"game_type": "rhythm", "difficulty": "flurry", "request_id": token()})
            self.assertEqual(len({r["round_id"] for r in songs}), 1)
            song = songs[0]
            note = song["chart"]["notes"][0]
            now.return_value += timedelta(milliseconds=note["at"])
            grades = await act("games/rhythm/tap", {"round_id": song["round_id"], "index": 0,
                                                    "lane": note["lane"], "offset_ms": note["at"]})
            self.assertEqual({r["grade"] for r in grades}, {"perfect"})
            now.return_value += timedelta(seconds=song["duration_seconds"])
            await act("games/play", {"game_type": "rhythm", "round_id": song["round_id"]})
        opening = merge_game.deal() | {"cells": [4, 4] + [0] * 14}
        with patch.object(merge_game, "deal", return_value=opening):
            puzzles = await act("games/start", {"game_type": "merge", "request_id": token()})
        self.assertEqual(len({r["round_id"] for r in puzzles}), 1)
        puzzle = puzzles[0]["round_id"]
        boards = await act("games/merge", {"round_id": puzzle, "revision": 0, "direction": "left"})
        self.assertTrue(all(b == boards[0] for b in boards))
        self.assertEqual((boards[0]["revision"], boards[0]["score"]), (1, 8))
        before = self.balance()
        await act("games/play", {"game_type": "merge", "round_id": puzzle, "revision": 1})
        self.assertEqual(self.balance(), before + 1)
        memory = (await act("games/start", {"game_type": "memory"}))[0]
        await act("games/flip", {"round_id": memory["round_id"], "turn": 0, "index": 0}, allowed=(200, 409))

    async def rewards(self):
        act = self.concurrent
        with self.sessions.begin() as db:
            row = quest_rules.quest_rows(db, self.uid, game.local_date())[0]
            row.completed = True
            row.progress = quest_rules.QUESTS[row.quest_code].goal
        await act("quests/claim", {"code": row.quest_code}, once=True, allowed=(200, 409))
        study = (await act("focus/start"))[0]
        with self.sessions.begin() as db:
            db.get(Study, self.uid).deadline = datetime.now(UTC) - timedelta(seconds=2)
        await act("focus/control", {"action": "finish", "token": study["token"], "revision": 0})
        with self.sessions.begin() as db:
            self.assertEqual(db.get(Study, self.uid).rewards, 1)
            for key in v2progress.COLLECTION["food"][:2]:
                v2progress.mark(db, db.scalar(select(Character).where(Character.user_id == self.uid)),
                                "food", key, "en")
        stamps = await act("collection/claim", {"group": "food", "target": 2})
        self.assertEqual(sum(r["granted"] for r in stamps), 10)
        moment = datetime(2030, 7, 15, 19, tzinfo=v2progress.ZONE)
        today = {"day": moment.date().isoformat()}
        with patch.object(v2progress, "clock", return_value=moment):
            await act("calendar/season")
            await act("calendar/forecast", today)
            await act("calendar/fortune", today)
            await act("calendar/ornament", {**today, "ornament": "summer"})
            before = self.balance()
            await act("calendar/gift", today)
            self.assertEqual(self.balance(), before + 77)
        with patch.object(v2progress, "clock", return_value=moment + timedelta(hours=5)):
            response = await self.client.post("/api/calendar/gift", json=today)
            self.assertEqual(response.status_code, 409)
            self.assertEqual(self.balance(), before + 77)
