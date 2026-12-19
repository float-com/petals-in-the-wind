import csv
import json
import os
import stat
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import UTC, datetime, timedelta
from io import BytesIO, StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from PIL import Image
from sqlalchemy import create_engine, event
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker

from app import diagnostics
from app.life_records import BondDay
from app.models import Character, Photo, PlayerFeedback, User
from app.photo_store import IMAGE_LIMIT

NOW = datetime(2026, 12, 19, 4, tzinfo=UTC)


class DiagnosticsTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        for model in (User, Character, BondDay, PlayerFeedback, Photo):
            model.__table__.create(engine)
        self.sessions = sessionmaker(engine)
        self.enterContext(patch.object(diagnostics, "SessionLocal", self.sessions))
        self.enterContext(patch.object(diagnostics, "local_date", return_value=NOW.date()))
        self.root = Path(self.enterContext(TemporaryDirectory())) / "private-album"
        self.enterContext(patch.dict(os.environ, HUTAO_PHOTO_DIR=str(self.root)))
        self.sql = []

        @event.listens_for(engine, "before_cursor_execute")
        def record_sql(conn, cursor, statement, *args):
            self.sql.append(statement)

    def run_cli(self, *args, expected=0):
        self.sql.clear()
        with redirect_stdout(StringIO()) as stdout, redirect_stderr(StringIO()) as stderr:
            self.assertEqual(diagnostics.main(list(args)), expected)
        self.assertEqual(stderr.getvalue(), "")
        for statement in self.sql:
            self.assertTrue(statement.startswith("SELECT"), statement)
            self.assertNotIn("message", statement)
        self.assertNotIn("private", stdout.getvalue())
        return stdout.getvalue()

    def add_cards(self, count=1, deleted=None):
        with self.sessions.begin() as session:
            session.add(User(id=1, username="private"))
            for index in range(1, count + 1):
                session.add(Photo(
                    id=index, user_id=1, token=f"private-{index}", date=NOW.date(),
                    outfit="default", background="hall", weather="sun", line_id=1,
                    created_at=NOW, deleted=index == deleted,
                ))

    def test_fresh_install_is_read_only_and_has_stable_keys(self):
        report = json.loads(self.run_cli())
        self.assertIn("检查通过", report["message"])
        self.assertEqual(report["activity"]["players"], 0)
        self.assertEqual(report["feedback"]["by_category"], {"bug": 0, "idea": 0, "other": 0})
        self.assertEqual(report["storage"]["photo_dir"], "missing")
        self.assertFalse(self.root.exists())
        self.assertIn("checks passed", self.run_cli("--lang", "en"))

    def test_activity_counts_days_once_and_uses_inclusive_calendar_windows(self):
        with self.sessions.begin() as session:
            for uid, (age, count) in enumerate(((0, 30), (6, 7), (7, 2), (29, 1), (30, 1), (0, 0)), 1):
                session.add(User(id=uid, username=f"private-{uid}"))
                session.add(Character(user_id=uid, last_decay_at=NOW, last_intimacy_decay_at=NOW))
                for day in range(count):
                    session.add(BondDay(user_id=uid, day=NOW.date() - timedelta(days=age + day),
                                        activities=["care", "chat"]))
            session.add(BondDay(user_id=6, day=NOW.date() + timedelta(days=1)))
            session.add(User(id=7, username="private-unused"))
        report = json.loads(self.run_cli())
        self.assertIn("41 人天", report["message"])
        self.assertIn("41 active player-days", self.run_cli("--lang", "en"))
        stats = report["activity"]
        self.assertEqual(stats["players"], 6)
        self.assertEqual(stats["player_days"], 41)
        self.assertEqual(stats["players_by_active_days"], {"0": 1, "1": 2, "2-6": 1, "7-29": 1, "30+": 1})
        self.assertEqual(stats["active_players"], {"today": 1, "last_7_days": 2, "last_30_days": 4})

    def test_feedback_exports_aggregate_whitelisted_categories_only(self):
        with self.sessions.begin() as session:
            session.add(User(id=1, username="private"))
            for i, category in enumerate(("bug", "bug", "idea", "other", "=1+1")):
                session.add(PlayerFeedback(user_id=1, category=category, message="private\n=1+1",
                                           page="/album", version="3.2.2", request_id=f"{i:032x}"))
        report = json.loads(self.run_cli())
        self.assertEqual(report["feedback"], {"total": 5, "by_category": {"bug": 2, "idea": 1, "other": 2}})
        with patch.object(diagnostics, "check_storage", side_effect=AssertionError):
            for lang, labels in (("zh", ["问题", "建议", "其他"]), ("en", ["Bug", "Suggestion", "Other"])):
                rows = list(csv.reader(StringIO(self.run_cli("--format", "csv", "--lang", lang))))
                self.assertEqual(rows, [
                    ["category", "label", "count"], ["bug", labels[0], "2"],
                    ["idea", labels[1], "1"], ["other", labels[2], "2"],
                ])

    def test_diagnostics_report_unreadable_folders_and_preserve_non_image_files(self):
        self.root.mkdir()
        (self.root / "notes").write_text("user data", encoding="utf-8")
        (self.root / "7").write_bytes(b"not a directory")
        (self.root / "old.webp").write_bytes(b"orphan")
        (self.root / "not-a-file.webp").mkdir()
        result = diagnostics.check_storage(self.root, set(), "zh")
        self.assertEqual((result.orphaned, result.unreadable), (1, 2))
        self.assertEqual((self.root / "notes").read_text(encoding="utf-8"), "user data")
        diagnostics.check_image(self.root / "missing.webp", True, result, "en")
        self.assertEqual(result.unreadable, 3)
        with patch.object(Path, "lstat", side_effect=PermissionError):
            blocked = diagnostics.check_storage(self.root, set(), "zh")
            self.assertEqual((blocked.photo_dir, blocked.unreadable), ("unreadable", 1))

    def test_single_private_folder_access_error_does_not_hide_the_rest(self):
        (self.root / "1").mkdir(parents=True)
        (self.root / "2").mkdir()
        (self.root / "2" / "3.webp").write_bytes(b"orphan")
        original = Path.iterdir

        def listing(path):
            if path.name == "1":
                raise PermissionError
            return original(path)

        with patch.object(Path, "iterdir", listing):
            result = diagnostics.check_storage(self.root, set(), "en")
        self.assertEqual((result.unreadable, result.orphaned), (1, 1))

    def test_missing_legacy_image_does_not_create_a_directory(self):
        self.add_cards()
        report = json.loads(self.run_cli(expected=1))
        self.assertIn("补传", report["message"])
        self.assertEqual(report["storage"]["without_original"], 1)
        self.assertIn("await uploads", self.run_cli("--lang", "en", expected=1))
        self.assertFalse(self.root.exists())
        owner = self.root / "1"
        owner.mkdir(parents=True)
        Image.new("RGB", (2, 2), "red").save(owner / "1.webp", "WEBP")
        healthy = json.loads(self.run_cli())
        self.assertEqual(healthy["status"], "ok")
        self.assertEqual(healthy["storage"]["verified"], 1)

    def test_verifies_ownership_bytes_and_deletions_without_repair(self):
        self.add_cards(count=5, deleted=5)
        owner = self.root / "1"
        owner.mkdir(parents=True)
        (self.root / "2").mkdir()
        buffer = BytesIO()
        Image.new("RGB", (2, 2), "red").save(buffer, "WEBP")
        valid = buffer.getvalue()
        (owner / "1.webp").write_bytes(valid)
        (owner / "2.webp").write_bytes(valid[:-2])
        (owner / "3.webp").write_bytes(b"x" * (IMAGE_LIMIT + 1))
        (self.root / "2" / "4.webp").write_bytes(valid)
        (owner / "5.webp").write_bytes(valid)
        (owner / ".pending.tmp").write_bytes(b"pending")
        report = json.loads(self.run_cli(expected=1))
        self.assertEqual(report["status"], "review")
        storage = report["storage"]
        self.assertEqual(storage["cards"], 4)
        self.assertEqual(storage["verified"], 1)
        self.assertEqual(storage["invalid"], 2)
        self.assertEqual(storage["without_original"], 1)
        self.assertEqual(storage["orphaned"], 2)
        self.assertEqual(storage["image_bytes"], 4 * len(valid) + IMAGE_LIMIT - 1)
        self.assertEqual((owner / "5.webp").read_bytes(), valid)
        self.assertEqual((owner / ".pending.tmp").read_bytes(), b"pending")

    def test_unreadable_storage_and_low_disk_space(self):
        self.root.write_text("private")
        result = json.loads(self.run_cli(expected=1))
        self.assertEqual(result["storage"]["photo_dir"], "unreadable")
        self.root.unlink()
        self.root.mkdir()
        with patch.object(diagnostics.shutil, "disk_usage", return_value=SimpleNamespace(free=1)):
            self.assertEqual(json.loads(self.run_cli(expected=1))["storage"]["free_bytes"], 1)
        with patch.object(Path, "lstat", return_value=SimpleNamespace(st_mode=stat.S_IFLNK)):
            self.assertEqual(json.loads(self.run_cli(expected=1))["storage"]["unreadable"], 1)

    def test_database_errors_do_not_disclose_driver_details_or_pollute_csv(self):
        with patch.object(diagnostics, "SessionLocal", side_effect=SQLAlchemyError("private")):
            for lang, word in (("en", "Database"), ("zh", "数据库")):
                with redirect_stdout(StringIO()) as out, redirect_stderr(StringIO()) as err:
                    self.assertEqual(diagnostics.main(["--lang", lang, "--format", "csv"]), 2)
                self.assertIn(word, err.getvalue())
                self.assertNotIn("private", err.getvalue())
                self.assertFalse(out.getvalue())
