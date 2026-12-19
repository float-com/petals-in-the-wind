"""All files, accounts and database rows here live only in disposable fixtures."""
import json
import os
import stat
import unittest
import warnings
from datetime import UTC, datetime, timedelta
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from fastapi.testclient import TestClient
from sqlalchemy import event, select
from sqlalchemy.exc import SQLAlchemyError

from app import albumstory, bootstrap, chat, game, save_archive as saves, save_format as fmt, save_schema
from app.db import Base
from app.game_clock import local_date
from app.main import app
from app.models import (
    Cabinet, Character, Chat, ChatBudget, PlayerFeedback, Photo, StoryTrail, User, VoiceBudget,
)
from tests.test_concurrent_actions import IsolatedPostgres
from tests.test_photo_storage import webp


def contents(blob):
    with ZipFile(BytesIO(blob)) as package:
        return {key: package.read(key) for key in package.namelist()}


def repack(files, extra=None, compression=0):
    buf = BytesIO()
    with ZipFile(buf, "w", compression=compression) as package:
        for key, data in files.items():
            package.writestr(key, data)
        if extra:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                package.writestr(extra, b"bad")
    return buf.getvalue()


def alter(blob, edit):
    files = contents(blob)
    data = json.loads(files["save.json"])
    edit(data)
    files["save.json"] = fmt.encode(data)
    manifest = json.loads(files["manifest.json"])
    manifest["files"]["save.json"] = fmt.digest(files["save.json"])
    files["manifest.json"] = fmt.encode(manifest)
    return repack(files)


class FormatTests(unittest.TestCase):
    def test_only_game_tables_are_opted_in(self):
        self.assertEqual(set(Base.metadata.tables) - set(save_schema.NAMES), {
            "users", "player_invites", "player_sessions", "plum_blessings",
            "player_feedback", "voice_budgets", "chat_budgets",
        })
        self.assertEqual(len(save_schema.NAMES), 37)
        self.assertEqual(fmt.VERSION, app.version)
        for table in save_schema.tables():
            self.assertNotIn("user_id", [col.name for col in save_schema.fields(table)])

    def test_invalid_json_before_database_work(self):
        for value in (b'{"x":1,"x":2}', b'{"x":NaN}', b'{"x":"\\u0000"}', b'{"x":{"__proto__":{}}}',
                      b'{"constructor":{}}', b'{"x":1e999}', b'{"x":"\\ud800"}',
                      b'{"d":' + b'[' * 30 + b'0' + b']' * 30 + b'}'):
            with self.assertRaises(ValueError):
                fmt.decode(value)


class SaveArchive(IsolatedPostgres):
    def setUp(self):
        super().setUp()
        self.folder = Path(os.environ["HUTAO_PHOTO_DIR"])
        self.enterContext(patch.dict(os.environ, HUTAO_ARCHIVE_DIR=str(self.folder / "snapshots")))
        self.enterContext(patch.object(saves, "pending", {}))
        self.client = self.enterContext(TestClient(app, base_url="http://localhost:5173",
                                                 headers={"X-Hutao-Archive": "local"}))

    def export(self):
        response = self.client.get("/api/save/export")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["content-type"], "application/zip")
        self.assertIn("no-store", response.headers["cache-control"])
        return response.content

    def send(self, blob, confirmation=None, **headers):
        path = "restore" if confirmation is not None else "preview"
        if confirmation is not None:
            headers["X-Hutao-Confirm"] = confirmation
        return self.client.post("/api/save/" + path, content=blob,
                                headers={"Content-Type": "application/zip", **headers})

    def review(self, blob):
        response = self.send(blob)
        self.assertEqual(response.status_code, 200)
        info = response.json()
        self.assertEqual(info["sha256"], fmt.digest(blob))
        self.assertIn("no-store", response.headers["cache-control"])
        return info["confirmation"]

    def test_round_trip_and_reverse_preserve_links_and_local_only_data(self):
        bootstrap.bootstrap("zh")
        chat.save_turn("梅花开了吗", "zh")
        now = datetime.now(UTC)
        image = webp("blue")
        first = albumstory._save_photo("en", uuid4(), image)["photo"]["id"]
        second = albumstory._save_photo("en", uuid4())["photo"]["id"]
        self.assertEqual(self.client.post("/api/room/wall", json={
            "left": first, "right": second, "revision": 0, "rail": "beam",
        }).status_code, 200)
        with self.sessions.begin() as db:
            db.get(Photo, first).favorite = True
            db.get(Photo, second).token = "legacy-photo"
            db.add(Cabinet(user_id=self.uid, owned={"fan": now.isoformat(), "jade": now.isoformat()}, display="fan", carry="fan",
                           secondary="jade", care_days=1, polished_on=local_date(),
                           edited_on=local_date(), edits=3, revision=3))
            db.add(StoryTrail(user_id=self.uid, book="fireflies", choices="bab",
                              revision=4, day=local_date(), changes=3))
            other = User(username="other")
            db.add(other)
            db.flush()
            db.add(Chat(user_id=other.id, role="user", content="another-player"))
            db.add(PlayerFeedback(user_id=self.uid, category="idea", message="private-feedback",
                                  page="/", version=app.version, request_id=uuid4().hex))
        self.assertEqual(self.client.post("/api/room/presets", json=dict(
            slot=1, name="书窗", revision=0, action="save")).status_code, 200)
        blob = self.export()
        for name in (b"another-player", b"private-feedback", b'"user_id"', b"player_sessions"):
            self.assertNotIn(name, blob)
        expected = json.loads(contents(blob)["save.json"])
        with self.sessions.begin() as db:
            db.scalar(select(Character)).coins = 5321
            db.get(Cabinet, self.uid).display = None
            db.add(ChatBudget(user_id=self.uid, day=local_date(), used=18))
            db.add(VoiceBudget(user_id=self.uid, day=local_date(), used=13, window=now, requests=2))
        self.assertEqual(self.client.get("/api/save/snapshot").status_code, 404)
        self.assertFalse(self.client.get("/api/save/status").json()["snapshot"])
        details = self.send(blob).json()
        self.assertEqual((details["photos"], details["originals"], details["chats"]), (2, 1, 2))
        self.assertEqual(self.send(blob, details["confirmation"]).status_code, 200)
        self.assertTrue(self.client.get("/api/save/status").json()["snapshot"])
        archive = self.export()
        files = contents(archive)
        restored = json.loads(files["save.json"])
        # Only internal photo numbers can differ, never content or ordering.
        for key in expected.keys() - {"photos", "wall_galleries"}:
            self.assertEqual(expected[key], restored[key], key)
        new = restored["photos"][0]["id"]
        self.assertNotEqual(new, first)
        self.assertTrue(restored["photos"][0]["favorite"])
        self.assertEqual(restored["wall_galleries"][0]["left_photo_id"], new)
        self.assertEqual(restored["wall_galleries"][0]["right_photo_id"], restored["photos"][1]["id"])
        self.assertEqual(files[f"photos/{new}.webp"], image)
        response = self.client.post("/api/room/presets", json=dict(slot=1, revision=1, action="apply"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["layout"]["wall"]["left"]["id"], new)
        self.assertEqual(response.json()["character"]["curios"]["secondary"], "jade")
        from app.gallery import take_down
        from app.models import RoomPreset
        with self.sessions.begin() as db:
            take_down(db, db.get(Photo, new))
            self.assertIsNone(db.get(RoomPreset, (self.uid, 1)).design["left"])
        self.assertEqual(self.client.get(f"/api/photos/{new}/image").content, image)
        self.assertFalse(saves.image_path(self.uid, first).exists())
        self.assertEqual(bootstrap.bootstrap("zh")["character"].curios["carry"], "fan")
        with self.sessions() as db:
            self.assertEqual(db.get(ChatBudget, self.uid).used, 18)
            self.assertEqual(db.get(VoiceBudget, self.uid).used, 13)
            self.assertEqual(db.scalar(select(Chat.content).where(Chat.user_id == other.id)), "another-player")
            self.assertEqual(db.scalar(select(PlayerFeedback.message)), "private-feedback")
        before = self.client.get("/api/save/snapshot").content
        self.assertEqual(self.send(before, self.review(before)).status_code, 200)
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(Character.coins)), 5321)
            self.assertIsNone(db.get(Cabinet, self.uid).display)
        self.assertEqual(self.client.get("/api/room/bootstrap").status_code, 200)

    def test_furniture_capacity_presets_and_validation(self):
        from app import shop
        bootstrap.bootstrap("zh")
        with self.sessions.begin() as db:
            db.scalar(select(Character)).coins = 3000
        initial = self.client.get("/api/room/layout").json()["furniture"]
        for item in initial:
            self.assertEqual(self.client.post("/api/room/layout", json=dict(code=item["code"], placed=False)).status_code, 200)
        self.assertEqual(len(shop.PLACEMENTS), 16)
        for i, code in enumerate(reversed(shop.PLACEMENTS)):
            if code not in shop.STARTER_FURNITURE:
                buy = self.client.post("/api/shop/buy", json=dict(code=code, request_id=str(uuid4())))
                self.assertEqual(buy.status_code, 200, code)
            put = self.client.post("/api/room/layout", json=dict(code=code, placed=True, flipped=True))
            self.assertEqual(put.status_code, 200 if i < 12 else 409, code)

        def plan(action="save", slot=1, revision=0, **extra):
            return self.client.post("/api/room/presets", json=dict(action=action, slot=slot, revision=revision, **extra))

        for slot in (1, 2, 3):
            self.assertEqual(plan(slot=slot, name="鱼戏").status_code, 200)
        self.assertEqual(plan(slot=4, name="四").status_code, 422)
        self.assertEqual(plan("rename", name=" ").status_code, 422)
        self.assertEqual(plan("rename", name="old").status_code, 409)
        self.assertEqual(plan("rename", name="入画", revision=1).status_code, 200)
        blob = self.export()
        for key, val in (("display", "fan"), ("left", "bad-token"), ("pieces", {"wind_chime": {"x": 90}})):
            self.assertEqual(self.send(alter(blob, lambda s: s["room_presets"][0]["design"].update({key: val}))).status_code, 422)
        self.client.post("/api/room/layout", json=dict(code="goldfish_bowl", placed=False))
        restored = plan("apply", revision=2).json()["layout"]
        self.assertEqual(sum(f["placed"] and f["flipped"] for f in restored["furniture"]), 12)
        self.assertEqual(restored["presets"][0]["name"], "入画")

    def post(self, path, **data):
        response = self.client.post("/api/" + path, json=data)
        self.assertEqual(response.status_code, 200, path)
        return response.json()

    def test_six_looks_photo_styling_and_malformed_combinations(self):
        with self.sessions.begin() as db:
            player = game.load_game(db)
            player.coins = 1800
        for i, (slot, code) in enumerate((("accessory", "monocle"), ("aura", "cranes"))):
            for j, action in enumerate(("buy", "equip")):
                self.post("outfits/adorn", action=action, slot=slot, code=code, revision=2*i+j, request_id=str(uuid4()))
        for i, action in enumerate(("buy", "carry")):
            self.post("curios", code="spyglass", action=action, revision=i, request_id=str(uuid4()))
        dressed = self.post("outfits/equip", background="harbor")
        for index in range(1, 7):
            self.post("outfits/plans", action="save", slot=index, revision=0, name=f"海风 {index}")
        photo = albumstory._save_photo("zh", uuid4(), webp())["photo"]
        self.assertEqual((photo["accessory"], photo["aura"]), ("monocle", "cranes"))
        blob = self.export()
        self.assertEqual(json.loads(contents(blob)["manifest.json"])["format"], "petals-local-2")
        for key, val in (("slot", 7), ("carry", "bell"), ("name", " "), ("outfit", "bunny"),
                         ("aura", "monocle"), ("accessory", "crown"), ("background", "unknown")):
            self.assertEqual(self.send(alter(blob, lambda s: s["look_presets"][0].update({key: val}))).status_code, 422)
        self.assertEqual(self.send(alter(blob, lambda s: s["photos"][0].update(aura="moon"))).status_code, 422)
        self.assertEqual(self.send(alter(blob, lambda s: s["character"][0].update(accessory="tassel"))).status_code, 422)
        self.post("outfits/adorn", action="equip", slot="accessory", code=None, revision=dressed["style"]["revision"])
        self.post("outfits/equip", background="hall")
        self.assertEqual(self.send(blob, self.review(blob)).status_code, 200)
        current = self.post("outfits/plans", action="apply", slot=6, revision=1)
        self.assertEqual((len(current["style"]["plans"]), current["background"], current["curios"]["carry"]),
                         (6, "harbor", "spyglass"))
        self.assertEqual((current["style"]["accessory"], current["style"]["aura"]), ("monocle", "cranes"))
        state = json.loads(contents(self.export())["save.json"])
        self.assertEqual(state["photos"][0]["aura"], "cranes")
        self.assertEqual(len(state["look_presets"]), 6)

    def test_all_six_distinct_looks_and_both_gifts_survive_a_clean_restore(self):
        from app import styling
        from app.catalog import BACKGROUNDS

        bootstrap.bootstrap("en")
        clean = self.export()
        with self.sessions.begin() as db:
            player = game.load_game(db)
            player.coins, player.level = 4000, 8
        outfits = ["default", "sailor", "jade", "detective", "witch", "reindeer"]
        curios = ["dragon", "crimson", "jade", "bamboo", "frost", "watch"]
        for outfit in outfits[1:]:
            self.post("outfits/unlock", outfit=outfit)
        for i, code in enumerate(curios):
            self.post("curios", action="buy", code=code, revision=i, request_id=str(uuid4()))

        # Earn both gifts via gameplay. The shutter allows five photos per game day.
        now = datetime.now(UTC)
        with patch.object(albumstory, "datetime", wraps=datetime) as clock:
            for day in (now - timedelta(days=1), now):
                clock.now.return_value = day
                for _ in range(5):
                    albumstory._save_photo("zh", uuid4(), webp())
        state = self.client.get("/api/character").json()
        self.assertCountEqual(state["style"]["owned"], styling.GIFTS)
        for code in styling.PRICES:
            slot = "accessory" if code in styling.ACCESSORIES else "aura"
            state = self.post("outfits/adorn", action="buy", slot=slot, code=code,
                              revision=state["style"]["revision"], request_id=str(uuid4()))

        choices = list(zip(outfits, BACKGROUNDS, styling.ACCESSORIES, styling.AURAS, curios, strict=True))
        for i, choice in enumerate(choices, 1):
            self.post("outfits/plans", action="save", slot=i, name=f"Look {i}", revision=0,
                      selection=dict(zip(styling.LOOK_KEYS, choice, strict=True)))
        complete = self.export()
        self.assertEqual(self.send(clean, self.review(clean)).status_code, 200)
        self.assertEqual(self.client.get("/api/character").json()["style"]["owned"], [])
        self.assertEqual(self.send(complete, self.review(complete)).status_code, 200)

        for i, choice in enumerate(choices, 1):
            actual = self.post("outfits/plans", action="apply", slot=i, revision=1)
            style = actual["style"]
            self.assertEqual((actual["outfit"], actual["background"], style["accessory"],
                              style["aura"], actual["curios"]["carry"]), choice)
            self.assertEqual(len(style["owned"]), 12)
            self.assertEqual(actual["coins"], state["coins"])
        self.assertEqual(len(self.client.get("/api/photos/list").json()["photos"]), 10)

    def test_original_archive_without_presets(self):
        bootstrap.bootstrap("zh")
        files = contents(self.export())
        manifest = json.loads(files["manifest.json"])
        manifest.update(version="5.5.0", schema="0021", format="petals-local-1")
        data = json.loads(files["save.json"])
        data.pop("room_presets")
        data.pop("look_presets")
        for key in ("accessory", "aura", "style_revision"):
            data["character"][0].pop(key)
        files["save.json"] = fmt.encode(data)
        manifest["files"]["save.json"] = fmt.digest(files["save.json"])
        files["manifest.json"] = fmt.encode(manifest)
        old = repack(files)
        self.assertEqual(self.send(old, self.review(old)).status_code, 200)
        self.assertEqual(json.loads(contents(self.export())["save.json"])["room_presets"], [])

    def test_bad_zip_limits_hash_and_no_path_escape(self):
        albumstory._save_photo("en", uuid4(), webp())
        blob = self.export()
        files = contents(blob)
        for path in ("../escaped.webp", "/absolute", "C:\\escape", "photos/../save.json",
                     "photos\\1.webp", "photos/01.webp", "photos/0.webp", "save.json", "manifest.json"):
            self.assertEqual(self.send(repack(files, path)).status_code, 422, path)
        self.assertFalse((self.folder / "escaped.webp").exists())
        link = ZipInfo("photos/2.webp")
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        self.assertEqual(self.send(repack(files, link)).status_code, 422)
        self.assertEqual(self.send(repack(files, compression=ZIP_DEFLATED)).status_code, 422)
        for bad in (b"", b"broken", blob[:-22], b"padding" + blob, blob + b"\0",
                    repack(files | {"save.json": b"{}"})):
            self.assertEqual(self.send(bad).status_code, 422)
        manifest = json.loads(files["manifest.json"])
        for key in ("schema", "version", "format"):
            data = files | {"manifest.json": fmt.encode(manifest | {key: "future"})}
            self.assertEqual(self.send(repack(data)).status_code, 422)
        name = next(k for k in files if k.endswith(".webp"))
        files[name] = b"RIFFinvalid"
        manifest["files"][name] = fmt.digest(files[name])
        files["manifest.json"] = fmt.encode(manifest)
        self.assertEqual(self.send(repack(files)).status_code, 422)
        with patch.object(saves, "PACKAGE_LIMIT", len(blob) - 1):
            self.assertEqual(self.send(blob).status_code, 413)
            self.assertEqual(self.send(blob, **{"Content-Length": "1"}).status_code, 413)
        with patch.object(fmt, "PLAYER_LIMIT", 1):
            self.assertEqual(self.send(blob).status_code, 422)
        self.assertEqual(self.send(blob, **{"Content-Type": "text/plain"}).status_code, 415)
        self.assertEqual(saves.snapshots(self.uid), [])

    def test_recomputed_hash_cannot_inject_fields_or_broken_state(self):
        albumstory._save_photo("en", uuid4(), webp())
        blob = self.export()
        for edit in (
            lambda d: d.update(users=[]),
            lambda d: d.update(chat_budgets=[]),
            lambda d: d.pop("diary"),
            lambda d: d["character"][0].update(user_id=2),
            lambda d: d["character"][0].update(coins=True),
            lambda d: d["character"][0].update(energy=-1),
            lambda d: d["character"][0].update(outfit="../invalid"),
            lambda d: d["character"][0].update(cooldown_until={"chat": "invalid"}),
            lambda d: d["character"].append(d["character"][0]),
            lambda d: d["diary"][0].update(notes=[{}]),
            lambda d: d["diary"][0].update(notes=["@v2/not.a.real.key/0"]),
            lambda d: d["life_profiles"][0].update(categories=["invalid"]),
            lambda d: d["photos"][0].update(id="../x"),
            lambda d: d["photos"][0].update(deleted=True),
            lambda d: d["photos"][0].update(token="../private-marker"),
            lambda d: d["life_profiles"][0].update(stage=999),
        ):
            rejected = self.send(alter(blob, edit))
            self.assertEqual(rejected.status_code, 422)
            self.assertNotIn("private-marker", rejected.text)
        self.assertEqual(saves.snapshots(self.uid), [])
        # User-authored content is data. It must round-trip literally.
        message = "引号 '); DROP TABLE users; -- <script>走走</script>"
        changed = alter(blob, lambda d: d["diary"][0].update(content=message))
        self.assertEqual(self.send(changed, self.review(changed)).status_code, 200)
        self.assertEqual(json.loads(contents(self.export())["save.json"])["diary"][0]["content"], message)

    def test_preview_validates_related_game_states_before_confirmation(self):
        from app import focus
        from app.models import FlowerBox, Outing, WallGallery
        from app.quest_rules import DailyQuest
        from app.v2progress import Collection

        now = datetime.now(UTC)
        with self.sessions.begin() as db:
            db.merge(Cabinet(user_id=self.uid, owned={}, edited_on=local_date(), revision=0, edits=0))
            db.merge(FlowerBox(user_id=self.uid, snow=1, ink=1))
            for pair in ("red_snow", "red_ink", "snow_ink"):
                db.add(Collection(user_id=self.uid, type="bouquet", key=pair, unlocked_at=now))
            db.merge(WallGallery(user_id=self.uid))
            db.add(Outing(user_id=self.uid, date=local_date(), location="inn", line=0,
                          encounter="windbell", encounter_line=0, created_at=now,
                          coins_delta=0, intimacy_delta=0))
            if db.scalar(select(DailyQuest.id).where(DailyQuest.user_id == self.uid)) is None:
                db.add(DailyQuest(user_id=self.uid, date=local_date(), quest_code="feed_three"))
        self.assertEqual(self.client.post("/api/focus/start").status_code, 200)
        blob = self.export()
        ticket = self.review(blob)
        for table, change in (
            ("character", {"streak": -1}),
            ("collections", {"type": "bouquet", "key": "unlisted"}),
            ("curio_cabinets", {"edits": 101}),
            ("wall_galleries", {"revision": -1}),
            ("flower_boxes", {"displayed_on": "tea_table", "pair": None}),
            ("daily_quests", {"claimed": True, "completed": False}),
            ("outings", {"encounter": "spring"}),
            ("outings", {"encounter": None, "encounter_line": 0}),
            ("study_sessions", {"remaining": -1}),
            ("study_sessions", {"rewards": focus.LIMIT + 1}),
        ):
            with self.subTest(table=table, change=change):
                edited = alter(blob, lambda d: d[table][0].update(change))
                self.assertEqual(self.send(edited).status_code, 422)
        self.assertFalse(saves.snapshots(self.uid))
        self.assertEqual(self.send(blob, ticket).status_code, 200)
        with self.sessions() as db:
            gifts = db.scalars(select(Collection.key).where(
                Collection.user_id == self.uid, Collection.type == "bouquet"
            ))
            self.assertEqual(set(gifts), {"red_snow", "red_ink", "snow_ink"})

    def test_origin_mode_and_private_routes(self):
        for path in ("status", "export", "snapshot", "preview", "restore"):
            send = self.client.post if path in ("preview", "restore") else self.client.get
            for headers in ({"origin": "https://elsewhere.test"}, {"sec-fetch-site": "cross-site"},
                            {"host": "elsewhere.test"}, {"X-Hutao-Archive": ""}):
                self.assertEqual(send("/api/save/" + path, headers=headers).status_code, 403)
            with patch.dict(os.environ, HUTAO_MODE="invite"):
                self.assertEqual(send("/api/save/" + path).status_code, 401)
        self.assertEqual(saves.snapshots(self.uid), [])

    def test_confirmation_expiry_binding_concurrent_use_and_retention(self):
        blob = self.export()
        ticket = self.review(blob)
        different = alter(blob, lambda d: d["character"][0].update(coins=222))
        self.assertEqual(self.send(different, ticket).status_code, 409)
        with patch.object(saves, "monotonic", return_value=float("inf")):
            self.assertEqual(self.send(blob, ticket).status_code, 409)
        ticket = self.review(blob)
        results = self.race(lambda _: self.send(blob, ticket).status_code)
        self.assertEqual(results.count(200), 1, results)
        self.assertLessEqual(set(results), {200, 409, 429})
        self.assertEqual(self.send(blob, ticket).status_code, 409)
        self.assertEqual(len(saves.snapshots(self.uid)), 1)
        for _ in range(4):
            self.assertEqual(self.send(blob, self.review(blob)).status_code, 200)
        self.assertEqual(len(saves.snapshots(self.uid)), saves.KEEP)

    def test_lost_commit_acknowledgement_keeps_both_images_and_backup(self):
        image = webp("orange")
        before = albumstory._save_photo("zh", uuid4(), image)["photo"]["id"]
        blob = self.export()
        with self.sessions.begin() as db:
            db.scalar(select(Character)).coins = 927
        ticket = self.review(blob)

        def lost_ack(_):
            raise SQLAlchemyError("private-commit-detail")

        event.listen(self.sessions, "after_commit", lost_ack, once=True)
        response = self.send(blob, ticket)
        self.assertEqual(response.status_code, 409)
        self.assertNotIn("private-commit-detail", response.text)
        with self.sessions() as db:
            after = db.scalar(select(Photo.id))
        self.assertNotEqual(before, after)
        for number in (before, after):
            self.assertEqual(saves.image_path(self.uid, number).read_bytes(), image)
        backup = contents(self.client.get("/api/save/snapshot").content)
        self.assertEqual(json.loads(backup["save.json"])["character"][0]["coins"], 927)
        self.assertEqual(backup[f"photos/{before}.webp"], image)

    def test_failed_write_and_busy_chat_preserve_current_game_and_photos(self):
        image = webp()
        original = albumstory._save_photo("en", uuid4(), image)["photo"]["id"]
        blob = self.export()
        with self.sessions.begin() as db:
            db.scalar(select(Character)).coins = 333
            db.add(ChatBudget(user_id=self.uid, day=local_date(), used=1, reservation=uuid4().hex,
                              expires=datetime.now(UTC) + timedelta(minutes=1)))
        self.assertEqual(self.send(blob, self.review(blob)).status_code, 409)
        with self.sessions.begin() as db:
            db.get(ChatBudget, self.uid).expires = None
        for failures in ([OSError("disk")], [None, OSError("disk")]):
            ticket = self.review(blob)
            with patch.object(saves.os, "fsync", side_effect=failures):
                result = self.send(blob, ticket)
            self.assertEqual(result.status_code, 503)
            self.assertEqual(saves.snapshots(self.uid), [])
            self.assertEqual([p.name for p in self.folder.rglob("*.webp")], [f"{original}.webp"])
            self.assertEqual(saves.image_path(self.uid, original).read_bytes(), image)
            with self.sessions() as db:
                self.assertEqual(db.scalar(select(Character.coins)), 333)
                self.assertEqual(db.scalar(select(Photo.id)), original)
