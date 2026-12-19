from datetime import UTC, date, datetime, timedelta
from itertools import product
from unittest.mock import patch
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import select

from app import game, game_clock, letters, merge_game, minigames as games, rhythm, side_stories, weekly
from app.arcade_rules import DAILY_LIMITS, music_rewards
from app.models import Achievement, GameRecord, StoryTrail
from tests.local_save import LocalSave


class RoundEdges(LocalSave):
    handlers = (games, weekly, side_stories, letters)

    def test_local_day_windows_cover_dst_month_end_and_fractional_offsets(self):
        for name, day, hours in (
            ("America/New_York", date(2026, 3, 8), 23),
            ("Europe/Berlin", date(2026, 10, 25), 25),
            ("Asia/Kathmandu", date(2028, 2, 29), 24),
            ("Pacific/Kiritimati", date(2026, 12, 31), 24),
            ("Australia/Lord_Howe", date(2026, 10, 4), 23.5),
        ):
            with self.subTest(zone=name), patch.object(game_clock, "ZONE", ZoneInfo(name)):
                start, end = game_clock.calendar_window(day, day)
                self.assertEqual(end - start, timedelta(hours=hours))
                self.assertEqual(game_clock.local_date(end), day + timedelta(days=1))
                moment = timedelta(microseconds=1)
                with self.sessions.begin() as db:
                    db.add_all(GameRecord(user_id=self.uid, game_type="rhythm", played_at=stamp)
                               for stamp in (start - moment, start, end - moment, end))
                    self.assertEqual(games.today_limits(db, self.uid, end - moment)["rhythm"].remaining, 1)
                    self.assertEqual(games.today_limits(db, self.uid, end)["rhythm"].remaining, 2)
                    self.assertEqual(weekly.digest(db, self.uid, day)["games"], 3)
                with patch.object(weekly, "local_date", return_value=day):
                    self.assertEqual(weekly.get_week()["games"], 3)

    def test_foreign_target_does_not_consume_a_timed_game_or_its_reward(self):
        now = datetime.now(UTC)
        before = self.character()
        with patch.object(games, "now_utc", return_value=now) as clock:
            started = games.start_round(games.StartRound(game_type="blossom"), "en")
            clock.return_value += timedelta(seconds=started.duration_seconds)
            fake = games.PlayRound(game_type="blossom", round_id=started.round_id, hits=["another-round"])
            self.rejected(422, games.play_round, fake, "zh")
            self.assertEqual(self.character().coins, before.coins)
            actual = fake.model_copy(update={"hits": [started.targets[0].id] * 2})
            first = games.play_round(actual, "en")
            self.assertEqual(first.coins_earned, 3)
            repeat = games.play_round(actual, "zh")
            self.assertEqual(repeat.character.coins, before.coins + 3)

    def test_request_ids_cannot_be_swapped_between_games_or_difficulties(self):
        key = uuid4()
        first = games.StartRound(game_type="rhythm", request_id=key, difficulty="calm")
        song = games.start_round(first, "zh")
        self.rejected(409, games.start_round, first.model_copy(update={"difficulty": "flurry"}), "en")
        self.rejected(409, games.start_round, games.StartRound(game_type="merge", request_id=key), "zh")
        self.rejected(409, games.play_round, games.PlayRound(game_type="rps", request_id=key, move="rock"), "en")
        self.assertEqual(games.start_round(first, "en").round_id, song.round_id)
        with self.sessions() as db:
            self.assertEqual(db.scalars(select(GameRecord.game_type)).all(), ["rhythm"])

    def test_all_merge_rows_preserve_mass_and_only_pair_equal_neighbors(self):
        for values in product((0, 2, 4, 8, 16), repeat=4):
            for direction in ("left", "right", "up", "down"):
                cells = [0] * 16
                line = next(merge_game.lines(direction))
                for index, value in zip(line, values):
                    cells[index] = value
                result, points, trace = merge_game.shift(cells, direction)
                self.assertEqual(sum(result), sum(values))
                total = 0
                for dest in line:
                    incoming = [cells[i] for i in line if trace[i] == dest]
                    self.assertEqual(sum(incoming), result[dest])
                    self.assertLessEqual(len(incoming), 2)
                    if len(incoming) == 2:
                        self.assertEqual(incoming[0], incoming[1])
                        total += sum(incoming)
                self.assertEqual(points, total)

    def test_every_note_has_inclusive_latency_edges_and_a_stable_grade(self):
        for mode in ("calm", "flurry"):
            chart = rhythm.compose(mode, uuid4().hex)
            half = len(chart["notes"]) // 2
            for index, note in enumerate(chart["notes"][:half]):
                offset = note["at"] + chart["good_ms"]
                tap = rhythm.Tap(round_id="a" * 32, index=index, lane=note["lane"], offset_ms=offset)
                for delta in (-rhythm.EARLY_MS - 1, rhythm.LAG_MS + 1):
                    self.rejected(409, rhythm.register, chart, tap, offset + delta, "en")
                boundary = rhythm.LAG_MS if index % 2 else -rhythm.EARLY_MS
                chart, grade = rhythm.register(chart, tap, offset + boundary, "en")
                self.assertEqual(grade, "good")
                self.assertEqual(rhythm.register(chart, tap, offset + 4500, "zh"), (chart, "good"))
            settled = music_rewards(chart)
            self.assertEqual((settled.outcome, settled.best_combo, settled.score, settled.coins, settled.exp),
                             ("draw", half, 60 * half, half, 0))

    def test_every_route_and_treasure_subset_has_exactly_one_true_path_per_book(self):
        for edition in side_stories.BOOKS.values():
            ready = []
            for route in product("ab", repeat=3):
                for flags in product((False, True), repeat=3):
                    found = {(n, "secret") for n, on in enumerate(flags, edition.first) if on}
                    trail = StoryTrail(choices="".join(route), revision=3)
                    state = side_stories.progress(edition, trail, found)
                    if state.ready:
                        ready.append((trail.choices, flags))
                    self.assertFalse(state.true_ending)
                    self.assertFalse(state.finished)
            self.assertEqual(ready, [(edition.solution, (True, True, True))])

    def test_last_lantern_pays_the_finale_and_collection_once(self):
        coins = self.character().coins
        for n in range(6, 9):
            for action in ("a", "secret"):
                letters.save_letter(letters.LetterRequest(chapter=n, action=action), "zh")
        letters.save_letter(letters.LetterRequest(chapter=9, action="finish"), "en")
        awarded = []
        for book, spec in side_stories.BOOKS.items():
            state = side_stories.get_book(book)
            for chapter, branch in enumerate(spec.solution, spec.first):
                for action in (branch, "secret"):
                    turn = side_stories.Turn(chapter=chapter, action=action, revision=state.revision)
                    state = side_stories.save_turn(book, turn, "en")
                    if state.character:
                        awarded.extend(a.code for a in state.character.achievements)
            finish = side_stories.Turn(chapter=spec.finale, action="finish", revision=state.revision)
            end = side_stories.save_turn(book, finish, "zh")
            if end.character:
                awarded.extend(a.code for a in end.character.achievements)
            self.assertTrue(end.true_ending)
            self.assertIsNone(side_stories.save_turn(book, finish, "en").character)
        self.assertCountEqual(awarded, ["three_books", "nine_secrets", "harbor_lights"])
        self.assertEqual(self.character().coins, coins + 80 + 66 + 60)

    def test_legacy_lantern_award_is_not_paid_again(self):
        with self.sessions.begin() as db:
            db.add(Achievement(user_id=self.uid, code="harbor_lights", name="legacy"))
        coins = self.character().coins
        state = side_stories.get_book("lanterns")
        for chapter, branch in enumerate("aba", 14):
            for action in (branch, "secret"):
                state = side_stories.save_turn("lanterns", side_stories.Turn(
                    chapter=chapter, action=action, revision=state.revision), "zh")
        end = side_stories.save_turn("lanterns", side_stories.Turn(
            chapter=17, action="finish", revision=state.revision), "zh")
        self.assertTrue(end.true_ending)
        self.assertIsNone(end.character)
        self.assertEqual(self.character().coins, coins)

    def test_an_achievement_write_failure_rolls_back_the_sixth_settlement(self):
        now = datetime.now(UTC)
        with self.sessions.begin() as db:
            db.add_all(GameRecord(user_id=self.uid, game_type=kind, played_at=now)
                       for kind in DAILY_LIMITS if kind != "rps")
        coins = self.character().coins
        request = games.PlayRound(game_type="rps", request_id=uuid4(), move="rock")
        with patch.object(games, "choice", return_value="scissors"):
            with patch.object(games, "track_quest", side_effect=RuntimeError), self.assertRaises(RuntimeError):
                games.play_round(request, "zh")
            self.assertEqual(self.character().coins, coins)
            with self.sessions() as db:
                self.assertIsNone(db.scalar(select(Achievement)))
                self.assertIsNone(db.scalar(select(GameRecord).where(GameRecord.request_id == request.request_id.hex)))
            result = games.play_round(request, "en")
        self.assertEqual([a.code for a in result.character.achievements], ["six_games"])
        self.assertEqual(games.play_round(request, "zh").character.coins, coins + 10 + 36)
