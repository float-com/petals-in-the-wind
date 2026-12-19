from datetime import UTC, datetime, timedelta
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game, merge_game as puzzle, minigames as games
from app.db import Base
from app.models import Character, GameRecord


def position(cells, count=0):
    return {"cells": cells + [0] * (16 - len(cells)), "score": 0, "revision": count, "destinations": []}


class ShiftTests(TestCase):
    def test_lines_pack_once_and_keep_source_for_every_tile(self):
        cells = [2, 2, 2, 2, 2, 0, 2, 4, 4, 4, 8, 0, 4, 2, 2, 2]
        result, points, trace = puzzle.shift(cells, "left")
        self.assertEqual(result, [4, 4, 0, 0, 4, 4, 0, 0, 8, 8, 0, 0, 4, 4, 2, 0])
        self.assertEqual(points, 24)
        self.assertEqual(trace, [0, 0, 1, 1, 4, -1, 4, 5, 8, 8, 9, -1, 12, 13, 13, 14])
        self.assertEqual(puzzle.shift(cells, "right")[0][-4:], [0, 4, 2, 4])
        for direction, result in (("up", [4, 8, 0, 0]), ("down", [0, 0, 4, 8])):
            self.assertEqual(puzzle.shift(cells, direction)[0][::4], result)

    def test_completed_boards_and_rewards(self):
        blocked = [2, 4, 2, 4, 4, 2, 4, 2] * 2
        self.assertEqual(puzzle.board(position(blocked)).state, "full")
        self.assertEqual(puzzle.board(position(blocked[:-1] + [4])).state, "playing")
        self.assertEqual(puzzle.board(position([128], puzzle.MOVES)).state, "limit")
        for rank, coins in enumerate((0, 0, 1, 3, 5, 9, 15, 22, 32, 45, 64), 1):
            b = puzzle.board(position([2**rank]))
            self.assertEqual((b.coins, b.exp), (coins, max(0, rank - 3)))
        move = puzzle.Slide(round_id=uuid4().hex, revision=0, direction="left")
        win = puzzle.advance(position([1024, 1024]), move, "en")
        self.assertEqual(win["cells"], [2048] + [0] * 15)
        self.assertEqual(puzzle.board(win).state, "won")
        self.assertEqual(puzzle.advance(win, move, "en"), win)
        with self.assertRaises(HTTPException):
            puzzle.advance(win, move.model_copy(update={"revision": 1}), "zh")
        with patch.object(puzzle, "randrange", return_value=0):
            self.assertEqual(puzzle.deal()["cells"].count(4), 2)

    def test_input_cannot_claim_tiles_or_points(self):
        base = {"round_id": "a" * 32, "revision": 0, "direction": "left"}
        for bad in ({"direction": "north"}, {"round_id": "?" * 32}, {"tiles": [2048]},
                    {"revision": -1}, {"revision": puzzle.MOVES}, {"revision": True}):
            with self.assertRaises(ValidationError):
                puzzle.Slide.model_validate(base | bad)
        for bad in ({}, {"revision": 0}, {"revision": True}, {"revision": 1, "score": 90},
                    {"revision": 2, "hits": ["gold"]}, {"revision": puzzle.MOVES + 1}):
            with self.assertRaises(ValidationError):
                games.PlayRound(game_type="merge", round_id=base["round_id"], **bad)
        for args in ({}, {"difficulty": "calm", "request_id": uuid4()}):
            with self.assertRaises(ValidationError):
                games.StartRound(game_type="merge", **args)


class PuzzleTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(games, "SessionLocal", self.sessions))
        self.enterContext(patch.object(puzzle, "deal", side_effect=lambda: position([32, 32])))
        self.now = datetime.now(UTC)
        self.clock = self.enterContext(patch.object(games, "now_utc", return_value=self.now))
        self.start = games.StartRound(game_type="merge", request_id=uuid4())
        self.opening = games.start_round(self.start, "zh")

    def move(self, direction, revision=0, key=None):
        return games.slide(puzzle.Slide(direction=direction, revision=revision,
                                       round_id=key or self.opening.round_id), "en")

    def collect(self, revision=1):
        return games.play_round(games.PlayRound(game_type="merge", round_id=self.opening.round_id,
                                                revision=revision), "zh")

    def test_resumes_across_midnight_and_receipts_require_the_final_revision(self):
        self.assertEqual(games.start_round(self.start, "en"), self.opening)
        self.assertEqual(self.move("up"), self.opening.merge)
        with self.assertRaises(HTTPException):
            self.collect()
        with self.assertRaises(HTTPException) as error:
            self.move("left", key="f" * 32)
        self.assertEqual(error.exception.status_code, 404)
        first = self.move("left")
        self.assertEqual(first, self.move("left"))
        with self.assertRaises(HTTPException):
            self.move("right")
        self.clock.return_value += timedelta(days=1)
        again = games.start_round(games.StartRound(game_type="merge", request_id=uuid4()), "zh")
        self.assertEqual((again.round_id, again.merge), (self.opening.round_id, first))
        with self.assertRaises(HTTPException):
            self.collect(2)
        result = self.collect()
        self.assertEqual((result.score, result.coins_earned, result.exp_earned, result.outcome), (64, 9, 3, "win"))
        self.assertEqual(self.collect().character.coins, result.character.coins)
        with self.assertRaises(HTTPException):
            self.move("left", 1)
        with self.assertRaises(HTTPException):
            games.start_round(self.start, "en")
        with self.assertRaises(HTTPException):
            self.collect(2)
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(Character)).coins, result.character.coins)
            self.assertEqual(len(db.scalars(select(GameRecord)).all()), 1)

    def test_three_collections_count_on_settlement_day(self):
        for _ in range(3):
            self.opening = games.start_round(games.StartRound(game_type="merge", request_id=uuid4()), "en")
            self.move("right")
            self.collect()
        self.assertEqual(self.collect().coins_earned, 9)
        with self.assertRaises(HTTPException) as error:
            games.start_round(games.StartRound(game_type="merge", request_id=uuid4()), "zh")
        self.assertEqual(error.exception.status_code, 429)
        self.clock.return_value += timedelta(days=1)
        self.assertEqual(games.start_round(games.StartRound(game_type="merge", request_id=uuid4()), "en").merge.revision, 0)
