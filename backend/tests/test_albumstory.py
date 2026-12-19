import os
import unittest
from datetime import timedelta
from tempfile import TemporaryDirectory
from unittest.mock import patch
from uuid import uuid4

from app import albumstory, game, gardenwork, shop  # noqa: F401 - register inventory tables
from app.db import Base
from app.models import Character
from app.v2data import bundle
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


class AlbumStoryTests(unittest.TestCase):
    def setUp(self):
        photos = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, HUTAO_PHOTO_DIR=photos))
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (albumstory, game):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        with self.sessions.begin() as session:
            character = game.load_game(session)
            character.mood = 87

    def test_replay_limit_and_deleting_a_favorite(self):
        token = albumstory.PhotoRequest(token=uuid4())
        saved = albumstory.save_photo("en", token)
        self.assertEqual(saved["character"].message, bundle("en")["albumUI"]["saved"])
        self.assertEqual(saved["photo"]["line_id"], 2)
        self.assertEqual(
            albumstory.save_photo("zh", token)["photo"]["id"], saved["photo"]["id"]
        )
        for _ in range(4):
            albumstory.save_photo("en", albumstory.PhotoRequest(token=uuid4()))
        photos = albumstory.list_photos()["photos"]
        self.assertEqual(len(photos), 5)

        def star(photo):
            albumstory.favorite_photo(
                albumstory.FavoriteRequest(id=photo["id"], favorite=True), "en"
            )

        for photo in photos[2:]:
            star(photo)
        self.assertEqual(albumstory.list_photos()["photos"][0]["id"], photos[2]["id"])
        with self.assertRaises(HTTPException) as full:
            star(photos[0])
        self.assertEqual(full.exception.detail, bundle("en")["albumUI"]["stars"])
        albumstory.delete_photo(saved["photo"]["id"], "en")
        star(photos[0])
        self.assertEqual(len(albumstory.list_photos()["photos"]), 4)
        self.assertEqual(albumstory.list_photos()["taken"], 5)
        for request in (albumstory.PhotoRequest(token=uuid4()), token):
            with self.assertRaises(HTTPException) as rejected:
                albumstory.save_photo("en", request)
            self.assertEqual(rejected.exception.status_code, 404 if request == token else 409)

    def test_tenth_photo_award_counts_deleted_cards_and_cannot_repeat(self):
        for _ in range(5):
            albumstory.delete_photo(albumstory.save_photo("en", albumstory.PhotoRequest(token=uuid4()))["photo"]["id"], "en")
        with self.sessions.begin() as session:
            for row in session.scalars(select(albumstory.Photo)):
                row.date = game.local_date() - timedelta(days=1)
        for _ in range(4):
            albumstory.save_photo("en", albumstory.PhotoRequest(token=uuid4()))
        token = albumstory.PhotoRequest(token=uuid4())
        tenth = albumstory.save_photo("en", token)["character"]
        self.assertIn("photo10", [a.code for a in tenth.achievements])
        self.assertEqual(
            albumstory.save_photo("en", token)["character"].coins, tenth.coins
        )

    def test_story_pending_streak_and_replays(self):
        def read(n, branch):
            return albumstory.read_story(
                albumstory.StoryRequest(chapter=n, branch=branch), "en"
            )

        with self.assertRaises(HTTPException):
            read(4, "a")
        with self.sessions.begin() as session:
            character = session.scalar(select(Character))
            character.intimacy = 100
            character.streak = 6
            character.last_sign_in = game.local_date()
        read(4, "a")
        with self.assertRaises(HTTPException):
            read(5, "a")
        with self.sessions.begin() as session:
            character = session.scalar(select(Character))
            character.intimacy = 40
            character.streak = 7
        self.assertEqual(albumstory.story_endings()["unlocked"], [4, 5])
        with self.sessions.begin() as session:
            session.scalar(select(Character)).streak = 1
        first = read(5, "b")
        self.assertEqual(first["coins_earned"], 100)
        self.assertIn("story5", [a.code for a in first["character"].achievements])
        self.assertEqual(read(5, "a")["coins_earned"], 0)
        self.assertFalse(albumstory.story_endings()["true_ending"])
        self.assertEqual(read(4, "b")["coins_earned"], 100)
        self.assertEqual(read(4, "b")["coins_earned"], 0)
        self.assertEqual(read(5, "b")["coins_earned"], 0)
        wall = albumstory.story_endings()
        self.assertTrue(wall["true_ending"])
        self.assertEqual(wall["endings"], ["4a", "4b", "5a", "5b"])
        english = game.get_diary("en")[0].content
        self.assertNotRegex(english, r"[一-龥]|@v2/")
        self.assertIn(bundle("en")["albumUI"]["finished"][2], english)
        self.assertIn(
            bundle("zh")["albumUI"]["finished"][2], game.get_diary("zh")[0].content
        )
