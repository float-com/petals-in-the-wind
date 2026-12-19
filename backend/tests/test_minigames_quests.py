import unittest
from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from app import game, minigames, quests  # Register all feature tables.
from app.db import Base
from app.main import app  # noqa: F401 - register feature tables before creating the fixture
from app.arcade_rules import (
    ROUND_DURATION_SECONDS,
    resolve_rps,
    resolve_targets,
    target_schedule,
)
from app.minigames import today_limits
from app.models import Character, GameRecord, User
from app.quests import QUESTS, DailyQuest, quest_rows, track_quest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker


class GameRewardsTests(unittest.TestCase):
    def test_rock_paper_scissors_awards_depend_on_actual_moves(self):
        for move, other, expected in (
            ("paper", "rock", ("win", 10, 3)),
            ("rock", "paper", ("loss", 0, 1)),
            ("scissors", "scissors", ("draw", 5, 0)),
        ):
            with self.subTest(move=move, other=other):
                reward = resolve_rps(move, other)
                self.assertEqual((reward.outcome, reward.coins, reward.exp), expected)

    def test_target_round_deduplicates_same_target_and_caps_actual_hunger_gain(self):
        targets = target_schedule("blossom", "test-round")
        hits = [targets[0].id, targets[0].id, targets[1].id]
        reward = resolve_targets("blossom", targets, hits, hunger=99)
        self.assertEqual(
            (reward.score, reward.coins, reward.exp, reward.hunger), (2, 6, 0, 1)
        )

    def test_timed_targets_stay_inside_the_round_and_reward_only_valid_hits(self):
        targets = target_schedule("ghost", "test-round")
        self.assertEqual(targets, target_schedule("ghost", "test-round"))
        self.assertTrue(
            all(
                target.offset_ms + target.duration_ms <= ROUND_DURATION_SECONDS * 1000
                for target in targets
            )
        )
        reward = resolve_targets("ghost", targets, [targets[0].id], hunger=65)
        self.assertEqual(
            (reward.score, reward.coins, reward.exp, reward.hunger), (1, 5, 2, 0)
        )
        with self.assertRaises(ValueError):
            resolve_targets("ghost", targets, ["not-in-round"], hunger=65)


class DailyProgressTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        for model in (User, Character, GameRecord, DailyQuest):
            model.__table__.create(self.engine)
        self.addCleanup(self.engine.dispose)

    def test_quest_selection_is_persisted_before_visiting_quest_page(self):
        day = date(2026, 12, 10)
        with Session(self.engine) as session, session.begin():
            track_quest(session, 1, "feed", day=day)
            rows = quest_rows(session, 1, day)
            codes = [row.quest_code for row in rows]
            self.assertEqual(len(set(codes)), 3)
            self.assertGreaterEqual(len(QUESTS), 12)

        with Session(self.engine) as session, session.begin():
            rows = quest_rows(session, 1, day)
            self.assertEqual([row.quest_code for row in rows], codes)
            for row in rows:
                activity = QUESTS[row.quest_code].activity
                for _ in range(QUESTS[row.quest_code].goal + 1):
                    track_quest(session, 1, activity, day=day)
            self.assertTrue(all(row.completed for row in rows))
            self.assertTrue(
                all(row.progress == QUESTS[row.quest_code].goal for row in rows)
            )
            tomorrow = quest_rows(session, 1, day + timedelta(days=1))
            self.assertEqual(len(tomorrow), 3)
            self.assertTrue(
                all(row.progress == 0 and not row.claimed for row in tomorrow)
            )

    def test_game_limits_exclude_other_profiles_and_reset_at_local_midnight(self):
        now = datetime(2026, 12, 11, 0, 10, tzinfo=game.LOCAL_ZONE).astimezone(UTC)
        with Session(self.engine) as session, session.begin():
            session.add_all(
                [
                    GameRecord(
                        user_id=1,
                        game_type="rps",
                        played_at=now - timedelta(minutes=20),
                    ),
                    GameRecord(user_id=2, game_type="rps", played_at=now),
                    GameRecord(
                        user_id=1,
                        game_type="ghost",
                        played_at=now - timedelta(minutes=20),
                    ),
                    GameRecord(user_id=1, game_type="blossom", started_at=now),
                    *[
                        GameRecord(user_id=1, game_type="rps", played_at=now)
                        for _ in range(10)
                    ],
                ]
            )
            limits = today_limits(session, 1, now)
            self.assertEqual(limits["rps"].remaining, 0)
            self.assertEqual(limits["blossom"].remaining, 5)
            self.assertEqual(limits["ghost"].remaining, 5)
            self.assertEqual(limits["ghost"].cooldown_seconds, 2400)

    def test_first_daily_draw_counts_a_legacy_check_in_already_saved_today(self):
        now = datetime(2026, 12, 10, 8, tzinfo=UTC)
        day = game.local_date(now)
        draw = ["stamp_today", "one_minigame", "rest_once"]
        with Session(self.engine) as session, session.begin():
            session.add(User(id=1, username=game.LOCAL_USERNAME))
            session.add(
                Character(
                    user_id=1,
                    last_sign_in=day,
                    last_decay_at=now,
                    last_intimacy_decay_at=now,
                )
            )
            with patch("app.quest_rules.sample", return_value=draw):
                rows = quest_rows(session, 1, day)
            self.assertEqual(
                [(row.progress, row.completed) for row in rows],
                [
                    (1, True),
                    (0, False),
                    (0, False),
                ],
            )


class RewardTransactionsTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        for module in (game, minigames, quests):
            replacement = patch.object(module, "SessionLocal", self.sessions)
            replacement.start()
            self.addCleanup(replacement.stop)
        self.now = datetime.now(UTC)
        with self.sessions.begin() as session:
            user = User(username=game.LOCAL_USERNAME)
            session.add(user)
            session.flush()
            session.add(
                Character(
                    user_id=user.id,
                    coins=80,
                    exp=99,
                    last_decay_at=self.now,
                    last_intimacy_decay_at=self.now,
                )
            )
            self.user_id = user.id

    def test_timed_round_can_only_settle_after_timer_and_only_awards_once(self):
        with patch.object(minigames, "now_utc", return_value=self.now):
            started = minigames.start_round(
                minigames.StartRound(game_type="ghost"), "en"
            )
            submission = minigames.PlayRound(
                game_type="ghost",
                round_id=started.round_id,
                hits=[started.targets[0].id],
            )
            with self.assertRaises(HTTPException) as early:
                minigames.play_round(submission, "en")
            self.assertEqual(early.exception.status_code, 409)

        after_end = self.now + timedelta(seconds=30)
        with patch.object(minigames, "now_utc", return_value=after_end):
            first = minigames.play_round(submission, "en")
            retry = minigames.play_round(submission, "zh")
            self.assertEqual(first.character.coins, 85)
            self.assertEqual(retry.character.coins, 85)
            self.assertEqual((first.character.level, first.character.exp), (2, 1))
            self.assertEqual(retry.message, first.message_translations.zh)
            with self.assertRaises(HTTPException) as cooldown:
                minigames.start_round(minigames.StartRound(game_type="ghost"), "en")
            self.assertEqual(cooldown.exception.status_code, 429)
        self.assertIn("完成了一局抓小幽灵", game.get_diary("zh")[0].content)

    def test_quest_claim_rejects_incomplete_duplicate_and_previous_day(self):
        today = game.local_date()
        quest = quests.get_today("en").quests[0]
        claim = quests.ClaimQuest(code=quest.code, date=today)
        with self.assertRaises(HTTPException) as incomplete:
            quests.claim_quest(claim, "en")
        self.assertEqual(incomplete.exception.status_code, 409)
        with self.sessions.begin() as session:
            for _ in range(quest.goal):
                track_quest(
                    session, self.user_id, QUESTS[quest.code].activity, day=today
                )

        self.assertEqual(
            quests.claim_quest(claim, "en").character.coins, 80 + quest.reward
        )
        for request in (
            claim,
            claim.model_copy(update={"date": today - timedelta(days=1)}),
        ):
            with self.assertRaises(HTTPException) as duplicate:
                quests.claim_quest(request, "en")
            self.assertEqual(duplicate.exception.status_code, 409)
        self.assertEqual(game.get_character("en").coins, 80 + quest.reward)
        self.assertTrue(quests.get_today("zh").quests[0].claimed)
        self.assertIn(
            f"领了 {quest.reward} 枚每日任务金币", game.get_diary("zh")[0].content
        )

    def test_retried_rps_submission_keeps_original_move_and_awards(self):
        request = minigames.PlayRound(game_type="rps", move="paper", request_id=uuid4())
        with patch.object(minigames, "choice", return_value="rock"):
            result = minigames.play_round(request, "en")
        with patch.object(minigames, "choice", return_value="scissors"):
            retry = minigames.play_round(request, "zh")
        self.assertEqual((result.hutao_move, retry.hutao_move), ("rock", "rock"))
        self.assertEqual((result.character.coins, retry.character.coins), (90, 90))
        self.assertEqual(minigames.get_today("en").games[1].remaining, 9)
        with self.assertRaises(HTTPException) as changed_move:
            minigames.play_round(request.model_copy(update={"move": "scissors"}), "en")
        self.assertEqual(changed_move.exception.status_code, 409)
