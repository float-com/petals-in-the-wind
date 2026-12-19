from datetime import UTC, datetime, timedelta
from unittest import TestCase
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app import game, memory_game, minigames
from app.catalog import OUTFITS
from app.db import Base
from app.main import app  # noqa: F401 - include all model registrations
from app.models import GameRecord


class MemoryGameTests(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, minigames):
            self.enterContext(patch.object(module, "SessionLocal", self.sessions))
        self.now = datetime.now(game.LOCAL_ZONE).replace(hour=12, minute=0).astimezone(UTC)
        self.clock = self.enterContext(patch.object(minigames, "now_utc", return_value=self.now))
        self.start = minigames.StartRound(game_type="memory")
        self.round = minigames.start_round(self.start, "en")
        self.play = minigames.PlayRound(game_type="memory", round_id=self.round.round_id)
        with self.sessions.begin() as session:
            self.deck = session.scalar(select(GameRecord)).details["deck"]

    def flip(self, turn, index, language="en"):
        request = memory_game.Flip(round_id=self.round.round_id, turn=turn, index=index)
        return minigames.flip_card(request, language).memory

    def test_names_come_in_pairs_and_the_board_does_not_reveal_hidden_art(self):
        for code in [*OUTFITS, *memory_game.TREATS, "wisp"]:
            labels = memory_game.face(code).name
            self.assertTrue(labels.en and labels.zh and labels.zh != labels.en)
        self.assertEqual(len(OUTFITS), 12)
        self.assertEqual(len(set(self.deck).intersection(OUTFITS)), 4)
        self.assertEqual(self.deck.count("wisp"), 2)
        self.assertEqual(len(set(self.deck).intersection(memory_game.TREATS)), 1)
        self.assertEqual(self.round.memory.cards, [None] * 12)
        first = self.flip(0, 0)
        self.assertEqual(self.flip(0, 0, "zh"), first)
        self.assertEqual(minigames.start_round(self.start, "zh").memory, first)
        self.assertEqual(sum(card is not None for card in first.cards), 1)
        wrong = next(i for i, code in enumerate(self.deck) if code != self.deck[0])
        for turn, index in [(1, 0), (2, wrong), (0, wrong)]:
            for lang in ("zh", "en"):
                with self.assertRaises(HTTPException) as error:
                    self.flip(turn, index, lang)
                self.assertEqual(error.exception.status_code, 409)
                self.assertEqual(error.exception.detail.isascii(), lang == "en")
        self.assertEqual(self.flip(1, wrong).matched, [])
        self.assertIsNone(self.flip(2, 0).cards[wrong])
        with self.assertRaises(HTTPException):
            minigames.play_round(self.play, "en")
        with self.assertRaises(ValidationError):
            minigames.PlayRound(game_type="memory", round_id=self.round.round_id, hits=["fake"])
        with patch.object(game, "lock_player", return_value=101), self.assertRaises(HTTPException) as foreign:
            self.flip(3, wrong)
        self.assertEqual(foreign.exception.status_code, 404)

    def test_full_board_pays_once_and_localizes_the_diary(self):
        before = game.get_character("en")
        order = sorted(range(12), key=self.deck.__getitem__)
        for turn, index in enumerate(order):
            if turn == 2:
                with self.assertRaises(HTTPException):
                    self.flip(turn, order[0])
            state = self.flip(turn, index)
        self.assertTrue(state.finished)
        first = minigames.play_round(self.play, "en")
        replay = minigames.play_round(self.play, "zh")
        self.assertEqual((first.score, first.coins_earned, first.exp_earned), (6, 24, 6))
        self.assertEqual(first.outcome, "win")
        self.assertEqual(replay.message, first.message_translations.zh)
        self.assertEqual([(a.code, a.reward) for a in first.character.achievements], [("pair_sleuth", 35)])
        self.assertEqual(first.character.coins, before.coins + 24 + 35)
        self.assertEqual(replay.character.coins, first.character.coins)
        self.assertEqual(replay.character.achievements, [])
        remaining = {item.game_type: item.remaining for item in minigames.get_today("en").games}
        self.assertEqual(remaining["memory"], 4)
        self.assertIn("Played Plum Blossom Pairs", game.get_diary("en")[0].content)
        self.assertIn("梅花记忆翻翻乐", game.get_diary("zh")[0].content)
        with self.assertRaises(HTTPException):
            self.flip(11, order[-1])

    def test_deadline_freezes_progress_and_limits_daily_payouts(self):
        self.flip(0, 0)
        self.flip(1, self.deck.index(self.deck[0], 1))
        self.clock.return_value = self.now + timedelta(seconds=90)
        self.assertEqual(self.flip(2, 0).turn, 2)
        result = minigames.play_round(self.play, "zh")
        self.assertEqual((result.score, result.coins_earned, result.outcome), (1, 4, "loss"))
        self.assertEqual(minigames.play_round(self.play, "en").outcome, "loss")
        for _ in range(4):
            started = minigames.start_round(self.start, "en")
            self.clock.return_value += timedelta(seconds=90)
            minigames.play_round(minigames.PlayRound(game_type="memory", round_id=started.round_id), "en")
        with self.assertRaises(HTTPException) as full:
            minigames.start_round(self.start, "zh")
        self.assertEqual(full.exception.status_code, 429)

    def test_combo_uses_server_order_not_client_repeats_and_resets_on_missed_target(self):
        for kind, base in [("ghost", 5), ("blossom", 3)]:
            round_ = minigames.start_round(minigames.StartRound(game_type=kind), "en")
            hits = [round_.targets[i].id for i in (5, 1, 0, 1, 3, 4, 6)]
            self.clock.return_value += timedelta(seconds=30)
            submission = minigames.PlayRound(game_type=kind, round_id=round_.round_id, hits=hits)
            result = minigames.play_round(submission, "en")
            self.assertEqual((result.score, result.best_combo, result.coins_earned), (6, 4, 8 * base))
            self.assertEqual(result.exp_earned, 12 if kind == "ghost" else 0)
            self.assertEqual(result.hunger_earned, 0 if kind == "ghost" else 6)
            self.assertEqual(minigames.play_round(submission, "zh").best_combo, 4)
