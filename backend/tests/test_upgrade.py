"""Optional PostgreSQL integration check. Uses an explicit test URL and a rollback-only schema."""

import os
import unittest
from pathlib import Path
from uuid import uuid4

import sqlalchemy as sa
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from app.db import Base

ROOT = Path(__file__).resolve().parents[1]


class UpgradeTests(unittest.TestCase):
    def setUp(self):
        self.config = Config(str(ROOT / "alembic.ini"))
        self.config.set_main_option("script_location", str(ROOT / "alembic"))

    def test_no_gaps_or_branches(self):
        scripts = ScriptDirectory.from_config(self.config)
        head = int(scripts.get_current_head())
        self.assertGreaterEqual(head, 17)
        self.assertEqual(
            [r.revision for r in scripts.walk_revisions()],
            [f"{n:04}" for n in range(head, 0, -1)],
        )

    @unittest.skipUnless(os.getenv("TEST_UPGRADE_URL"), "Requires an isolated TEST_UPGRADE_URL")
    def test_upgrade_from_0008(self):
        engine = sa.create_engine(os.environ["TEST_UPGRADE_URL"])
        self.addCleanup(engine.dispose)
        self.assertEqual(engine.dialect.name, "postgresql")
        schema = "qa_" + uuid4().hex
        with engine.connect() as db:
            # Alembic shares this transaction. The outer connection rolls back on close.
            db.execute(sa.schema.CreateSchema(schema))
            db.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
            self.config.attributes["connection"] = db
            command.upgrade(self.config, "0008")
            db.exec_driver_sql("INSERT INTO users (username) VALUES ('old-save')")
            db.exec_driver_sql("""
                INSERT INTO player_feedback (user_id, category, message, page, version, request_id)
                VALUES (1, 'bug', '灯下旧档', '/', '3.2.2', '12345678901234567890123456789012')
            """)
            command.upgrade(self.config, "head")
            self.assertTrue(db.in_transaction())
            self.assertEqual(
                db.exec_driver_sql("SELECT message, version FROM player_feedback").one(),
                ("灯下旧档", "3.2.2"),
            )
            inspector = sa.inspect(db)
            for name, table in Base.metadata.tables.items():
                self.assertEqual({c["name"] for c in inspector.get_columns(name)}, set(table.c.keys()), name)
            db.exec_driver_sql("INSERT INTO season_keepsakes (user_id) VALUES (1)")
            db.exec_driver_sql("INSERT INTO poetry_books VALUES (1, '{}')")
            promise = "INSERT INTO return_promises VALUES (1, '{}', 'cake', now(), NULL)"
            db.exec_driver_sql(promise.format(uuid4()))
            with self.assertRaises(sa.exc.IntegrityError), db.begin_nested():
                db.exec_driver_sql(promise.format(uuid4()))
            db.exec_driver_sql("DELETE FROM users WHERE id = 1")
            for table in ("season_keepsakes", "return_promises", "poetry_books", "player_feedback"):
                self.assertEqual(db.exec_driver_sql(f"SELECT count(*) FROM {table}").scalar(), 0)

    @unittest.skipUnless(os.getenv("TEST_UPGRADE_URL"), "Requires an isolated TEST_UPGRADE_URL")
    def test_upgrade_from_0013(self):
        engine = sa.create_engine(os.environ["TEST_UPGRADE_URL"])
        self.addCleanup(engine.dispose)
        self.assertEqual(engine.dialect.name, "postgresql")
        schema = "qa_" + uuid4().hex
        with engine.connect() as db:
            db.execute(sa.schema.CreateSchema(schema))
            db.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
            self.config.attributes["connection"] = db
            command.upgrade(self.config, "0013")
            db.exec_driver_sql("INSERT INTO users (username) VALUES ('old-3-8')")
            db.exec_driver_sql("INSERT INTO achievements (user_id, code, name) VALUES (1, 'first_feed', '第一次投喂')")
            db.exec_driver_sql("INSERT INTO player_titles VALUES (1, 'first_feed', 8)")
            db.exec_driver_sql("INSERT INTO season_keepsakes (user_id, unlocked, ornament) VALUES (1, 5, 'spring')")
            db.exec_driver_sql("INSERT INTO return_promises VALUES (1, '12345678-1234-1234-1234-123456789012', 'rain', now(), NULL)")
            db.exec_driver_sql("INSERT INTO collections (user_id, type, key, unlocked_at) VALUES (1, 'food', 'plum_cake', now())")
            db.exec_driver_sql(
                "INSERT INTO photos (user_id, token, date, outfit, background, weather, line_id, favorite, deleted, created_at) "
                "VALUES (1, 'legacy-photo', '2024-02-29', 'jade', 'cyber', 'rain', 2, true, false, now())"
            )
            command.upgrade(self.config, "head")
            self.assertTrue(db.in_transaction())
            self.assertEqual(
                db.exec_driver_sql(
                    "SELECT code, revision, unlocked, ornament, kind, key, token, favorite "
                    "FROM player_titles JOIN season_keepsakes USING(user_id) JOIN return_promises USING(user_id) "
                    "JOIN collections USING(user_id) JOIN photos USING(user_id)"
                ).one(),
                ("first_feed", 8, 5, "spring", "rain", "plum_cake", "legacy-photo", True),
            )
            self.assertEqual(db.exec_driver_sql("SELECT version_num FROM alembic_version").scalar(),
                             ScriptDirectory.from_config(self.config).get_current_head())
            self.assertTrue(set(Base.metadata.tables).issubset(sa.inspect(db).get_table_names()))
            db.exec_driver_sql("INSERT INTO users (username) VALUES ('neighbor')")
            hang = "INSERT INTO wall_galleries (user_id, left_photo_id, rail, revision, edits) VALUES ({}, 1, 'beam', 1, 1)"
            with self.assertRaises(sa.exc.IntegrityError), db.begin_nested():
                db.exec_driver_sql(hang.format(2))
            db.exec_driver_sql(hang.format(1))
            db.exec_driver_sql("INSERT INTO flower_boxes (user_id, snow, ink, revision, rare_count) VALUES (1, 1, 0, 0, 1)")
            db.exec_driver_sql("DELETE FROM users WHERE id = 1")
            for table in ("player_titles", "season_keepsakes", "return_promises", "collections", "photos",
                          "wall_galleries", "flower_boxes"):
                self.assertEqual(db.exec_driver_sql(f"SELECT count(*) FROM {table}").scalar(), 0)

    @unittest.skipUnless(os.getenv("TEST_UPGRADE_URL"), "Requires an isolated TEST_UPGRADE_URL")
    def test_upgrade_from_0018(self):
        engine = sa.create_engine(os.environ["TEST_UPGRADE_URL"])
        self.addCleanup(engine.dispose)
        self.assertEqual(engine.dialect.name, "postgresql")
        with engine.connect() as db:
            schema = "qa_" + uuid4().hex
            db.execute(sa.schema.CreateSchema(schema))
            db.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
            self.config.attributes["connection"] = db
            command.upgrade(self.config, "0018")
            db.exec_driver_sql("INSERT INTO users (username) VALUES ('old-5-0')")
            db.exec_driver_sql(
                "INSERT INTO chats (user_id, role, content) VALUES (1,'assistant','A moonlit room')"
            )
            db.exec_driver_sql("INSERT INTO wall_galleries (user_id, rail, revision, edits) VALUES (1,'beam',9,2)")
            db.exec_driver_sql(
                "INSERT INTO spend_receipts VALUES (1, '01234567890123456789012345678901', 'buy', 'tea', now())"
            )
            command.upgrade(self.config, "head")
            self.assertEqual(db.exec_driver_sql(
                "SELECT content, rail, revision, item FROM chats JOIN wall_galleries USING(user_id) "
                "JOIN spend_receipts USING(user_id)"
            ).one(), ("A moonlit room", "beam", 9, "tea"))
            self.assertEqual(db.exec_driver_sql("SELECT count(*) FROM curio_cabinets").scalar(), 0)
            self.assertEqual(db.exec_driver_sql("SELECT version_num FROM alembic_version").scalar(),
                             ScriptDirectory.from_config(self.config).get_current_head())
            inspector = sa.inspect(db)
            for name, table in Base.metadata.tables.items():
                self.assertEqual({c["name"] for c in inspector.get_columns(name)}, set(table.c.keys()), name)


    @unittest.skipUnless(os.getenv("TEST_UPGRADE_URL"), "Requires an isolated TEST_UPGRADE_URL")
    def test_upgrade_from_0021(self):
        engine = sa.create_engine(os.environ["TEST_UPGRADE_URL"])
        self.addCleanup(engine.dispose)
        with engine.connect() as db:
            schema = "qa_" + uuid4().hex
            db.execute(sa.schema.CreateSchema(schema))
            db.exec_driver_sql(f"SET LOCAL search_path TO {schema}")
            self.config.attributes["connection"] = db
            command.upgrade(self.config, "0021")
            db.exec_driver_sql("INSERT INTO users (username) VALUES ('archive-5-5')")
            db.exec_driver_sql("""
                INSERT INTO curio_cabinets (user_id,owned,display,carry,revision,edited_on,edits)
                VALUES (1,'{"bell":"2026-01-01T12:00:00+00:00"}','bell','bell',7,current_date,3)
            """)
            db.exec_driver_sql("""INSERT INTO chats (user_id,role,content,engine,emotion)
                               VALUES (1,'assistant','A quiet shelf','local','warm')""")
            db.exec_driver_sql("""INSERT INTO voice_budgets (user_id,day,used,"window",requests)
                               VALUES (1,current_date,5,now(),2)""")
            command.upgrade(self.config, "head")
            self.assertEqual(db.exec_driver_sql(
                "SELECT display, carry, revision, engine, emotion, used FROM curio_cabinets "
                "JOIN chats USING (user_id) JOIN voice_budgets USING (user_id)"
            ).one(), ("bell", "bell", 7, "local", "warm", 5))
            self.assertEqual(db.exec_driver_sql("SELECT count(*) FROM room_presets").scalar(), 0)
            self.assertEqual(db.exec_driver_sql("SELECT count(*) FROM look_presets").scalar(), 0)
            self.assertTrue({"accessory", "aura", "style_revision"} <= {
                c["name"] for c in sa.inspect(db).get_columns("character", schema=schema)
            })
            self.assertEqual(db.exec_driver_sql("SELECT secondary, polished_on, care_days FROM curio_cabinets").one(),
                             (None, None, 0))
            self.assertEqual(db.exec_driver_sql("SELECT version_num FROM alembic_version").scalar(),
                             ScriptDirectory.from_config(self.config).get_current_head())
