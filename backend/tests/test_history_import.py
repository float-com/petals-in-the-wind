from datetime import datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

from sqlalchemy import select

from app import almanac, game, game_clock, game_text, life, life_records as records, life_text, v2progress
from app.chapters import StoryProgress
from app.inventory import ShopItem
from app.models import (
    Achievement, Character, Cooking, Diary, GameRecord, GardenPlot, Outing, Photo,
    StoryEnding, User, WorkOrder,
)
from tests.local_save import LocalSave


class HistoryImport(LocalSave):
    handlers = (almanac,)

    def test_unrecognized_milestones_and_note_prefixes_from_another_version_are_safe(self):
        old_note = "路过「旧时的小店」"
        self.assertEqual(game_text.english_diary_note(old_note), old_note)
        with self.sessions.begin() as db:
            profile = db.get(v2progress.Progress, self.uid)
            profile.milestones = {**profile.milestones, "future": "no date"}
            keys = {row["key"] for row in life_text.memories_for(db, self.uid, "zh")}
            self.assertIn("meet", keys)
            self.assertNotIn("future", keys)

    def test_stale_season_notification_does_not_dismiss_the_current_one(self):
        token = game.get_character("en").atmosphere["season_token"]
        almanac.acknowledge("zh", almanac.SeasonNotice(token="old season"))
        with self.sessions() as db:
            self.assertNotEqual(db.get(v2progress.Progress, self.uid).last_season, token)
        almanac.acknowledge("en", almanac.SeasonNotice(token=token))
        with self.sessions() as db:
            self.assertEqual(db.get(v2progress.Progress, self.uid).last_season, token)

    def test_restore_only_dated_evidence_and_ignore_auto_diaries_or_duplicate_markers(self):
        day = game.local_date() - timedelta(days=10)
        then = datetime.combine(day, datetime.min.time(), game_clock.ZONE) + timedelta(hours=12)
        with self.sessions.begin() as db:
            visitor = User(username="returning")
            db.add(visitor)
            db.flush()
            uid = visitor.id
            player = Character(user_id=uid, last_sign_in=day, streak=2, created_at=then,
                               last_decay_at=then, last_intimacy_decay_at=then)
            db.add_all([
                player, GameRecord(user_id=uid, game_type="rps", played_at=then),
                Photo(user_id=uid, token=uuid4().hex, date=day, outfit="default", background="hall",
                      weather="rain", line_id=0, created_at=then),
                Outing(user_id=uid, date=day, location="river", line=0, encounter="petal",
                       coins_delta=15, intimacy_delta=0, created_at=then),
                Outing(user_id=uid, date=day, location="river", line=1, encounter=None,
                       coins_delta=0, intimacy_delta=0, created_at=then - timedelta(minutes=5)),
                Cooking(user_id=uid, recipe="plum_tea", ends_at=then, finished=True),
                Cooking(user_id=uid, recipe="plum_cake", ends_at=then, finished=False),
                GardenPlot(user_id=uid, plot=1, planted_at=then, harvested_at=then + timedelta(days=1)),
                GardenPlot(user_id=uid, plot=2, planted_at=then),
                WorkOrder(user_id=uid, day=day, type="books", started_at=then, ends_at=then, reward_coins=12),
                StoryProgress(user_id=uid, chapter=1, unlocked=True, finished_at=then),
                StoryEnding(user_id=uid, chapter=6, branch="a", created_at=then),
                StoryEnding(user_id=uid, chapter=6, branch="latest:a", created_at=then + timedelta(days=3)),
                StoryEnding(user_id=uid, chapter=4, branch="a", created_at=then),
                ShopItem(user_id=uid, item_type="food", item_code="tanghulu", owned=2),
                Achievement(user_id=uid, code="intimacy_50", name="early", unlocked_at=then + timedelta(days=2)),
                Diary(user_id=uid, date=day, content="亲密度 54 · 等级 Lv.1",
                      notes=["摸了摸小胡桃的头", "签到拿到了 30 枚金币", "给小胡桃准备了点心"]),
                Diary(user_id=uid, date=day + timedelta(days=1), content="亲密度 80 · 等级 Lv.2"),
                Diary(user_id=uid, date=day + timedelta(days=2), content="blank day"),
            ])
            db.flush()
            profile = records.profile_for(db, uid, player)
            self.assertFalse(profile.first_tea_pending)
            self.assertEqual(set(profile.categories), {"photo", "outing", "care", "cook", "story"})
            self.assertEqual(records.days_together(db, uid), 3)
            self.assertIsNone(db.get(records.BondDay, (uid, day + timedelta(days=2))))
            visits = db.scalar(select(records.LifeMemory).where(
                records.LifeMemory.user_id == uid, records.LifeMemory.kind == "outing"))
            self.assertEqual(visits.count, 2)
            self.assertEqual(visits.last_at - visits.first_at, timedelta(minutes=5))
            memories = db.scalars(select(records.LifeMemory).where(records.LifeMemory.user_id == uid)).all()
            self.assertEqual({(entry.kind, entry.key) for entry in memories}, {
                ("outing", "river"), ("encounter", "petal"), ("cook", "plum_tea"), ("letter", "6a"),
                ("story", "1"), ("story", "4a"), ("photo", "default"), ("food", "basic"),
            })
            self.assertIs(records.profile_for(db, uid, player), profile)
            imported = v2progress.profile(db, player)
            self.assertEqual(imported.milestones["bond50"], day.isoformat())
            self.assertEqual(imported.milestones["bond80"], (day + timedelta(days=1)).isoformat())
            self.assertEqual(db.scalar(select(v2progress.Collection.key).where(
                v2progress.Collection.user_id == uid, v2progress.Collection.type == "food")), "tanghulu")

    def test_memories_use_the_same_calendar_for_naive_and_aware_timestamps(self):
        self.assertIsNone(life.Settings(nickname=None).nickname)
        with self.sessions() as db:
            c = db.scalar(select(Character))
            for lang, term in (("zh", "哪天认识"), ("en", "when did we meet")):
                at = game_clock.utc(c.created_at)
                with patch.object(c, "created_at", at):
                    expected = life_text.memory_reply(db, c, term, lang, [])
                with patch.object(c, "created_at", at.replace(tzinfo=None)):
                    self.assertEqual(life_text.memory_reply(db, c, term, lang, []), expected)
                self.assertIn(str(game_clock.local_date(at).year), expected)

    def test_known_labels_render_in_both_languages_and_unknown_codes_remain_readable(self):
        for kind, key in (("story", "1"), ("story", "4b"), ("outing", "river"), ("cook", "plum_tea"),
                          ("gift", "snow_ink"), ("promise", "poem"), ("letter", "6a"), ("milestone", "meet")):
            self.assertNotEqual(life_text.label(kind, key, "en"), life_text.label(kind, key, "zh"))
        for kind in ("story", "letter", "gift", "promise", "unknown"):
            self.assertEqual(life_text.label(kind, "legacy", "zh"), "legacy")
        old = "亲密度 50 · 等级 Lv.2\n签到拿到了 30 枚金币；领了 50 枚每日任务金币。"
        self.assertEqual(game_text.localized_diary(old, [], "en"),
                         "Bond 50 · Level 2\nChecked in and earned 30 coins. Claimed 50 coins from a daily quest.")
