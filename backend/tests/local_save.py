"""Handler tests with one in-memory save. Never resolve an external database."""

import os
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game
from app.db import Base
from app.main import app  # noqa: F401 - register the complete schema
from app.models import Character


class LocalSave(TestCase):
    handlers = ()

    def setUp(self):
        photos = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, HUTAO_MODE="local", HUTAO_PHOTO_DIR=photos))
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, *self.handlers):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        with self.sessions.begin() as db:
            character = game.load_game(db)
            self.uid = character.user_id

    def character(self, **changes):
        with self.sessions.begin() as db:
            player = db.scalar(select(Character).where(Character.user_id == self.uid))
            for key, value in changes.items():
                setattr(player, key, value)
            return player

    def rejected(self, status, handler, *args):
        with self.assertRaises(HTTPException) as failure:
            handler(*args)
        self.assertEqual(failure.exception.status_code, status)
        return failure.exception
