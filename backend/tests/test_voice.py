"""All audio and credentials are synthetic. No provider connections."""
import asyncio
import io
import json
import math
import os
import secrets
import struct
import tempfile
import unittest
import wave
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import httpx2

from app import provider_http, voice, voice_cache as cache
from app.main import app
from app.models import Chat, User, VoiceBudget
from tests.test_concurrent_actions import IsolatedPostgres


def tone(n=1600, rate=16000):
    stream = io.BytesIO()
    with wave.open(stream, "wb") as audio:
        audio.setparams((1, 2, rate, n, "NONE", ""))
        audio.writeframes(b"".join(struct.pack("<h", round(5000 * math.sin(t * .1))) for t in range(n)))
    return stream.getvalue()


def setup_audio(test, handler):
    root = test.enterContext(tempfile.TemporaryDirectory())
    key = secrets.token_urlsafe(30)
    test.enterContext(patch.dict(os.environ, TTS_ENDPOINT="https://test.invalid/speech",
                                 TTS_VOICE="test", TTS_MODEL="fixture", HUTAO_TTS_CACHE_DIR=root,
                                 TTS_API_KEY=key, TTS_CACHE_MB="2", TTS_DAILY_LIMIT="3"))
    test.enterContext(patch.object(provider_http, "transport", side_effect=lambda: httpx2.MockTransport(handler)))
    return Path(root), key


def mock_audio(request):
    return httpx2.Response(200, headers={"content-type": "audio/wav"}, content=tone())


class CacheChecks(unittest.TestCase):
    def test_malformed_content_and_limits(self):
        data = tone()
        self.assertEqual(cache.canonical(data), data)
        for invalid in (data[:12], data[:-1], b"RIFF" + bytes(80), b"<html>", tone(500, 5000),
                        tone(5), tone(8_000 * 41, 8000), data + bytes(cache.MAX_AUDIO)):
            with self.assertRaises(cache.Unavailable):
                cache.canonical(invalid)
        self.assertEqual(len({cache.digest(*x) for x in (
            ("en", "a", "hi"), ("zh", "a", "hi"), ("en", "b", "hi"), ("en", "a", "bye")
        )}), 4)
        with patch.dict(os.environ, HUTAO_TTS_CACHE_DIR="../cache"):
            with self.assertRaises(cache.Unavailable):
                cache.directory()

    def test_private_directory_eviction_and_links(self):
        root, _ = setup_audio(self, mock_audio)
        key = cache.digest("en", "a", "hello")
        for invalid in ("", "../outside", "F" * 64, key + "/../", "a" * 65, "A:\\x"):
            with self.assertRaises(cache.Unavailable):
                cache.read(root, invalid)
        other = root / "untouched.wav"
        other.write_bytes(b"private")
        target = cache.target(root, key)
        target.hardlink_to(other)
        with self.assertRaises(cache.Unavailable):
            cache.read(root, key)
        with self.assertRaises(cache.Unavailable):
            cache.commit(root, key, tone())
        target.unlink()
        target.write_bytes(b"invalid")
        self.assertIsNone(cache.read(root, key))
        data = tone()
        with patch.object(cache, "capacity", return_value=len(data)):
            cache.commit(root, key, data)
            self.assertEqual(cache.read(root, key), data)
            cache.commit(root, "b" * 64, data)
            self.assertIsNone(cache.read(root, key))
            self.assertEqual(cache.read(root, "b" * 64), data)
            self.assertEqual(other.read_bytes(), b"private")
            self.assertFalse(list(root.glob("*.part")))

    def test_service_requires_trusted_settings(self):
        setup_audio(self, mock_audio)
        self.assertIsNotNone(voice.configuration())
        for name, raw in (("TTS_VOICE", "../../other"), ("TTS_ENDPOINT", "http://external.invalid"),
                          ("TTS_API_KEY", ""), ("TTS_DAILY_LIMIT", "-1"), ("TTS_VOICE", "a:../../b")):
            with patch.dict(os.environ, {name: raw}):
                self.assertIsNone(voice.configuration())


class VoiceRequests(IsolatedPostgres):
    def setUp(self):
        super().setUp()
        with self.sessions.begin() as db:
            guest = User(username="another")
            db.add(guest)
            db.flush()
            records = [Chat(user_id=uid, role=role, content=words) for uid, role, words in [
                (self.uid, "assistant", "A peach?"), (self.uid, "assistant", "More tea?"),
                (self.uid, "user", "private"), (guest.id, "assistant", "guest only"),
                (self.uid, "assistant", "A peach?")]]
            db.add_all(records)
            db.flush()
            self.paths = [f"/api/voice/{row.id}" for row in records]

    def client(self):
        return httpx2.AsyncClient(transport=httpx2.ASGITransport(app=app), base_url="http://game.test",
                                  headers={"origin": "http://game.test"})

    def test_single_flight_scope_quota_and_cache_hit(self):
        calls = []
        async def answer(request):
            calls.append((request.url.path, json.loads(request.content)))
            await asyncio.sleep(.05)
            return mock_audio(request)
        root, key = setup_audio(self, answer)
        os.environ["TTS_DAILY_LIMIT"] = "1"

        async def run():
            async with self.client() as client:
                async def send(i):
                    return await client.post(self.paths[i], json={"consent": True})
                for i in (2, 3):
                    self.assertEqual((await send(i)).status_code, 404)
                for body, status in (({"consent": False}, 403), ({"consent": 1}, 422),
                                     ({"consent": True, "text": "other"}, 422)):
                    self.assertEqual((await client.post(self.paths[0], json=body)).status_code, status)
                results = await asyncio.gather(*(send(i % 2 * 4) for i in range(8)))
                self.assertEqual([r.status_code for r in results], [200] * 8)
                for r in results:
                    self.assertEqual(r.content, tone())
                    self.assertEqual(r.headers["content-type"], "audio/wav")
                    self.assertIn("no-store", r.headers["cache-control"])
                self.assertEqual((await send(1)).status_code, 429)
                self.assertEqual((await send(0)).status_code, 200)
                self.assertEqual((await client.get("/api/voice")).json()["remaining"], 0)
                with self.sessions.begin() as db:
                    quota = db.get(VoiceBudget, self.uid)
                    self.assertEqual(quota.used, 1)
                    quota.requests = voice.MAX_REQUESTS
                self.assertEqual((await send(0)).status_code, 429)
        asyncio.run(run())
        self.assertEqual(calls, [("/speech", {"input": "A peach?", "voice": "test", "model": "fixture",
                                             "response_format": "wav"})])
        self.assertEqual(len(list(root.glob("*.wav"))), 1)
        self.assertNotIn(key, repr(calls))

    def test_unavailable_secret_handling_and_retry_window(self):
        count = 0
        def bad(request):
            nonlocal count
            count += 1
            if count == 1:
                raise RuntimeError(key)
            if count == 2:
                return httpx2.Response(200, headers={"content-type": "audio/wav"}, content=b"corrupt")
            return httpx2.Response(200, headers={"content-type": "text/html"}, content=key.encode())
        root, key = setup_audio(self, bad)

        async def run():
            async with self.client() as client:
                async def speak(code):
                    result = await client.post(self.paths[0], json={"consent": True})
                    self.assertEqual(result.status_code, code)
                    self.assertNotIn(key, result.text)
                with patch.dict(os.environ, TTS_API_KEY=""):
                    self.assertFalse((await client.get("/api/voice")).json()["available"])
                    await speak(503)
                for _ in range(3):
                    await speak(503)
                    await speak(429)
                    with self.sessions.begin() as db:
                        db.get(VoiceBudget, self.uid).attempted = datetime.now(UTC) - timedelta(seconds=10)
                await speak(429)
        with self.assertLogs(level="INFO") as logs:
            asyncio.run(run())
        self.assertNotIn(key, str(logs.output))
        self.assertNotIn("authorization", str(logs.output).lower())
        self.assertEqual(count, 3)
        self.assertFalse(list(root.glob("*.wav")))
