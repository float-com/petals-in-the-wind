import os
import unittest
from datetime import timedelta
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import albumstory, auth, photo_store
from app.db import Base
from app.v2data import bundle


def webp(color="red", size=(2, 2)):
    buffer = BytesIO()
    Image.new("RGB", size, color).save(buffer, "WEBP")
    return buffer.getvalue()


class PhotoStorageTests(unittest.TestCase):
    def setUp(self):
        self.directory = Path(self.enterContext(TemporaryDirectory()))
        self.enterContext(patch.dict(os.environ, HUTAO_MODE="invite",
                                     HUTAO_PHOTO_DIR=str(self.directory)))
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (albumstory, auth):
            self.enterContext(patch.object(module, "SessionLocal", sessions))
        app = FastAPI()
        app.middleware("http")(auth.authenticate)
        app.include_router(auth.router)
        app.include_router(albumstory.router)
        self.client = self.enterContext(TestClient(app, base_url="https://game.test"))
        self.code = auth.manage_invite("issue", "album-owner")
        self.client.post("/api/auth/login", json={"code": self.code})
        self.shot = "/api/photos/capture/" + str(uuid4())

    def upload(self, url, image, language="en"):
        return self.client.put(url, content=image, headers={
            "Content-Type": "image/webp", "Accept-Language": language,
        })

    def test_capture_retry_conflict_and_authenticated_access(self):
        data = webp()
        first = self.upload(self.shot, data).json()["photo"]
        image = f"/api/photos/{first['id']}/image"
        self.assertTrue(first["has_image"])
        self.assertEqual(self.upload(self.shot, data).json()["photo"], first)
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 1)
        self.assertEqual(self.upload(image, webp("blue"), "zh").json()["detail"],
                         bundle("zh")["albumUI"]["conflict"])
        response = self.client.get(image)
        self.assertEqual(response.content, data)
        self.assertEqual(response.headers["content-type"], "image/webp")
        self.assertIn("no-store", response.headers["cache-control"])
        self.assertEqual(response.headers["x-content-type-options"], "nosniff")

        other = auth.manage_invite("issue", "another-save")
        self.client.post("/api/auth/login", json={"code": other})
        self.assertEqual(self.client.get(image).status_code, 404)
        self.assertEqual(self.upload(image, data).status_code, 404)
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 0)
        self.client.post("/api/auth/logout")
        self.assertEqual(self.client.get(image).status_code, 401)
        self.assertEqual(self.upload(image, data).status_code, 401)

    def test_two_frames_legacy_restore_stale_revision_and_owner(self):
        first = self.upload(self.shot, webp()).json()["photo"]
        second = self.client.post("/api/photos/save", json={"token": str(uuid4())}).json()["photo"]
        url = "/api/room/wall"
        request = {"left": first["id"], "right": second["id"], "rail": "beam", "revision": 0}
        wall = self.client.post(url, json=request).json()
        self.assertEqual(wall, {"left": first, "right": second, "rail": "beam", "revision": 1})
        self.assertEqual(self.client.post(url, json=request).json(), wall)
        for patch_, status in (({"rail": "sides"}, 409), ({"right": first["id"]}, 409),
                               ({"left": True}, 422), ({"right": 2**31}, 422), ({"owner": 4}, 422)):
            self.assertEqual(self.client.post(url, json=request | patch_).status_code, status)
        self.assertTrue(self.upload(f"/api/photos/{second['id']}/image", webp()).json()["has_image"])
        self.assertTrue(self.client.get("/api/photos/list").json()["wall"]["right"]["has_image"])
        self.assertEqual(self.client.delete(f"/api/photos/{first['id']}").status_code, 200)
        wall = self.client.get("/api/photos/list").json()["wall"]
        self.assertEqual((wall["left"], wall["right"]["id"], wall["revision"]), (None, second["id"], 2))
        self.assertEqual(self.client.post(url, json=request).status_code, 404)
        other = auth.manage_invite("issue", "another-save")
        self.client.post("/api/auth/login", json={"code": other})
        self.assertEqual(self.client.post(url, json=request | {"left": None}).status_code, 404)
        self.assertEqual(self.client.get("/api/photos/list").json()["wall"]["revision"], 0)

    def test_wall_daily_limit_still_allows_removal(self):
        photo = self.upload(self.shot, webp()).json()["photo"]
        url = "/api/room/wall"
        for i in range(24):
            body = {"left": photo["id"], "right": None, "rail": "beam" if i % 2 else "sides", "revision": i}
            self.assertEqual(self.client.post(url, json=body).json()["revision"], i + 1)
        self.assertEqual(self.client.post(url, json=body | {"rail": "sides", "revision": 24}).status_code, 409)
        self.assertEqual(self.client.post(url, json=body | {"left": None, "revision": 24}).json()["revision"], 25)
        with patch.object(albumstory, "local_date", return_value=albumstory.local_date() + timedelta(days=1)):
            self.assertEqual(self.client.post(url, json=body | {"revision": 25}).json()["revision"], 26)

    def test_extended_webp_requires_one_consistent_canvas_before_decode(self):
        for lossless in (False, True):
            buffer = BytesIO()
            Image.new("RGBA", (8, 6), (40, 12, 75, 80)).save(buffer, "WEBP", lossless=lossless)
            photo_store.validate_webp(buffer.getvalue(), "zh")
        frame = webp()[12:]
        for chunks in (frame[:5], frame[:-2], frame * 2, b"NONE" + bytes(4),
                       b"VP8X" + (10).to_bytes(4, "little") + bytes(10) + frame):
            data = b"RIFF" + (len(chunks) + 4).to_bytes(4, "little") + b"WEBP" + chunks
            with patch.object(photo_store.Image, "open") as decoder:
                self.assertEqual(self.upload(self.shot, data).status_code, 422)
                decoder.assert_not_called()
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 0)

    def test_right_frame_is_cleared_when_its_photo_is_deleted(self):
        photo = self.upload(self.shot, webp()).json()["photo"]
        body = {"left": None, "right": photo["id"], "rail": "sides", "revision": 0}
        self.assertEqual(self.client.post("/api/room/wall", json=body).status_code, 200)
        self.assertEqual(self.client.delete(f"/api/photos/{photo['id']}").status_code, 200)
        wall = self.client.get("/api/photos/list").json()["wall"]
        self.assertEqual((wall["right"], wall["revision"]), (None, 2))

    def test_unexpected_storage_links_and_decoder_failure_keep_the_slot_free(self):
        data = webp()
        with patch.object(Path, "is_symlink", return_value=True):
            self.assertFalse(photo_store.has_image(SimpleNamespace(id=3, user_id=1)))
        with patch.object(photo_store.Image, "open") as decoder:
            decoder.return_value.__enter__.return_value.size = (photo_store.MAX_SIDE + 1, 1)
            with self.assertRaises(HTTPException) as oversized:
                photo_store.validate_webp(data, "en")
            self.assertEqual(oversized.exception.status_code, 422)
            decoder.side_effect = OSError("decoder failed")
            self.assertEqual(self.upload(self.shot, data).status_code, 422)
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 0)

    def test_migrate_then_delete(self):
        card = self.client.post("/api/photos/save", json={"token": str(uuid4())}).json()["photo"]
        self.assertFalse(card["has_image"])
        path = f"/api/photos/{card['id']}"
        image = path + "/image"
        self.assertEqual(self.client.get(image).status_code, 404)
        data = webp()
        for _ in range(2):
            self.assertTrue(self.upload(image, data).json()["has_image"])
        self.assertEqual(self.client.get(image).content, data)
        self.assertEqual(len(list(self.directory.rglob("*.webp"))), 1)
        self.assertEqual(self.client.delete(path).status_code, 200)
        self.assertEqual(self.client.get(image).status_code, 404)
        self.assertEqual(self.upload(image, data).status_code, 404)
        self.assertEqual(list(self.directory.rglob("*.webp")), [])
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 1)

    def test_reject_oversized_malformed_and_unsafe_uploads_without_spending_limit(self):
        self.assertEqual(self.client.put(self.shot, content=webp()).status_code, 415)
        animation = BytesIO()
        Image.new("RGB", (8, 8), "red").save(
            animation, "WEBP", save_all=True, append_images=[Image.new("RGB", (8, 8), "blue")]
        )
        for language in ("zh", "en"):
            ui = bundle(language)["albumUI"]
            for body in (b"RIFF\x04\0\0\0WEBP", webp() + b"junk", webp(size=(2049, 1)),
                         animation.getvalue()):
                response = self.upload(self.shot, body, language)
                self.assertEqual((response.status_code, response.json()["detail"]),
                                 (422, ui["invalidImage"]))
            with patch.object(photo_store, "IMAGE_LIMIT", 16):
                response = self.upload(self.shot, iter([b"a" * 10, b"b" * 10]), language)
                self.assertEqual((response.status_code, response.json()["detail"]),
                                 (413, ui["tooLarge"]))
            with patch.object(photo_store, "PLAYER_LIMIT", 1):
                response = self.upload(self.shot, webp(), language)
                self.assertEqual((response.status_code, response.json()["detail"]),
                                 (413, ui["quota"]))
        self.assertIn(self.upload("/api/photos/..%2Fsecret/image", webp()).status_code,
                      (404, 422))
        self.assertEqual(self.client.get("/api/photos/999999999999/image").status_code, 404)
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 0)
        self.assertFalse(list(self.directory.rglob("*.webp")))

    def test_write_failure_and_quota_recovery(self):
        data = webp()
        with patch.object(photo_store.os, "replace", side_effect=OSError):
            response = self.upload(self.shot, data)
            self.assertEqual(response.status_code, 503)
        self.assertEqual(self.client.get("/api/photos/list").json()["taken"], 0)
        self.assertFalse(list(self.directory.rglob("*.tmp")))
        with patch.object(photo_store, "PLAYER_LIMIT", len(data)):
            card = self.upload(self.shot, data).json()["photo"]
            second = "/api/photos/capture/" + str(uuid4())
            self.assertEqual(self.upload(second, data).status_code, 413)
            self.assertEqual(self.upload(self.shot, data).status_code, 200)
            self.client.delete(f"/api/photos/{card['id']}")
            self.assertEqual(self.upload(second, data).status_code, 200)
