import json
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import bootstrap, events, game, life, shop, trips
from app.db import Base
from app.main import app


class RoomBootstrapTests(unittest.TestCase):
    def test_single_snapshot_matches_legacy_views_in_both_languages(self):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (bootstrap, events, game, life, shop, trips):
            self.enterContext(patch.object(module, "SessionLocal", sessions))
        client = self.enterContext(TestClient(app))
        titles = set()
        for locale in ("zh", "en"):
            client.headers["Accept-Language"] = locale
            with self.assertLogs("uvicorn.error") as logs:
                response = client.get("/api/room/bootstrap?code=secret")
            self.assertEqual(response.status_code, 200)
            record = json.loads(logs.records[-1].getMessage())
            self.assertEqual(record["route"], "/api/room/bootstrap")
            self.assertNotIn("secret", str(record))
            data = response.json()
            titles.add(data["event"]["title"])
            for key, path in (("character", "character"), ("layout", "room/layout"),
                              ("life", "life/status"), ("ghost", "ghost/status")):
                self.assertEqual(data[key], client.get("/api/" + path).json())
            self.assertEqual(data["event"], client.post("/api/events/trigger").json())
        self.assertEqual(len(titles), 2)
