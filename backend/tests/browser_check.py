"""Run from backend/ after the frontend build. Never use the application database."""

import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from contextlib import ExitStack
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, select
from sqlalchemy.engine import make_url
from sqlalchemy.schema import CreateSchema, DropSchema

BACKEND = Path(__file__).resolve().parents[1]
FRONTEND = BACKEND.parent / "frontend"


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def server(stack, args, cwd, url):
    proc = stack.enter_context(subprocess.Popen(
        args, cwd=cwd, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    ))
    stack.callback(proc.terminate)
    for _ in range(100):
        time.sleep(0.2)
        if proc.poll() is not None:
            raise RuntimeError("Test server stopped before it was ready")
        try:
            with urllib.request.urlopen(url + "/api/health", timeout=1) as response:
                if response.status == 200:
                    return
        except OSError:
            pass
    raise TimeoutError("Test server did not become ready")


def run():
    for key in ("DEEPSEEK_API_KEY", "TTS_API_KEY", "TTS_ENDPOINT"):
        os.environ.pop(key, None)
    url = make_url(os.environ["TEST_E2E_URL"])
    if (url.drivername != "postgresql+psycopg" or url.host not in {"127.0.0.1", "::1"}
            or url.database != "petals_e2e" or url.query):
        raise ValueError("Use a dedicated loopback PostgreSQL database named petals_e2e")
    node = shutil.which("node")
    if not node or not (FRONTEND / "dist/index.html").is_file():
        raise RuntimeError("Install Node and run npm run build in frontend first")
    schema = "browser_" + uuid4().hex
    engine = create_engine(url, isolation_level="AUTOCOMMIT")
    with ExitStack() as stack:
        stack.callback(engine.dispose)
        admin = stack.enter_context(engine.connect())
        admin.execute(CreateSchema(schema))
        stack.callback(admin.execute, DropSchema(schema, cascade=True))
        private = url.update_query_dict({"options": "-csearch_path=" + schema})
        photos = stack.enter_context(tempfile.TemporaryDirectory())
        # Exercise the real lantern flow at a local evening hour, in any time zone.
        offset = (20 - datetime.now(UTC).hour + 12) % 24 - 12
        archive = os.environ.get("E2E_SCENARIOS") == "archive"
        os.environ.update(
            DATABASE_URL=private.render_as_string(hide_password=False),
            HUTAO_MODE="local" if archive else "invite", HUTAO_COOKIE_SECURE="false",
            HUTAO_PHOTO_DIR=photos, HUTAO_ARCHIVE_DIR=str(Path(photos) / "snapshots"),
            APP_TIMEZONE=f"Etc/GMT{-offset:+d}",
        )
        sys.path.insert(0, str(BACKEND))
        from app.auth import manage_invite
        from app.db import SessionLocal, engine as game_engine
        from app.inventory import ShopItem
        from app.models import Character, FlowerBox, PlayerFeedback, User
        from app.v2progress import Collection
        from app.trips import GhostPet

        stack.callback(game_engine.dispose)
        with game_engine.connect() as connection:
            if connection.exec_driver_sql("SELECT current_schema()").scalar() != schema:
                raise RuntimeError("PostgreSQL schema isolation failed")
        command.upgrade(Config(str(BACKEND / "alembic.ini")), "head")
        scenarios = os.environ.get("E2E_SCENARIOS")
        codes = []
        if archive:
            from app import albumstory, game
            from app.life_records import LifeProfile
            from app.models import Chat
            from tests.test_photo_storage import webp
            with SessionLocal.begin() as db:
                player = game.load_game(db)
                player.level, player.coins, player.intimacy = 14, 3333, 12
                life = db.get(LifeProfile, player.user_id)
                life.first_tea_pending = life.autonomy = False
                for index in range(8):
                    db.add(Chat(user_id=player.user_id, role="assistant" if index % 2 else "user",
                                content=f"梅下手记 · Page {index + 1}"))
            for colour in ("blue", "orange"):
                albumstory._save_photo("en", uuid4(), webp(colour, (370, 210)))
        elif scenarios:
            from tests import player_profiles
            profiles = player_profiles.prepare(scenarios)
            codes = [row[-1] for row in profiles]
            os.environ["E2E_PLAYERS"] = json.dumps([row[:3] for row in profiles])
        else:
            for i in range(4):
                name = f"browser-{i}"
                codes.append(manage_invite("issue", name))
                with SessionLocal.begin() as db:
                    uid = db.scalar(select(User.id).where(User.username == name))
                    db.add(GhostPet(user_id=uid, level=4 + i % 2))
                    db.add(FlowerBox(user_id=uid, snow=2, ink=1))
                    db.add(ShopItem(user_id=uid, item_code="plum", item_type="ingredient", owned=1))
                    for item in ("plum_bonsai", "wooden_table", "bookshelf"):
                        db.add(ShopItem(user_id=uid, item_code=item, item_type="furniture", owned=1))
                    for item in ("plum_cake", "tanghulu"):
                        db.add(Collection(user_id=uid, type="food", key=item, unlocked_at=datetime.now(UTC)))

        api_port = str(port())
        target = f"http://127.0.0.1:{api_port}"
        server(stack, [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
                       "--port", api_port, "--no-access-log", "--log-level", "warning"], BACKEND, target)
        os.environ["VITE_API_TARGET"] = target
        preview_args = []
        if os.environ.get("E2E_COVERAGE") == "1":
            # No source maps are emitted into the normal distribution.
            measured = stack.enter_context(tempfile.TemporaryDirectory())
            os.environ["E2E_COVERAGE_DIR"] = measured
            preview_args = ["--outDir", measured]
            subprocess.run(
                [node, "node_modules/vite/bin/vite.js", "build", *preview_args,
                 "--sourcemap", "hidden", "--logLevel", "error"],
                cwd=FRONTEND, check=True, timeout=120,
            )
        web_port = str(port())
        origin = f"http://127.0.0.1:{web_port}"
        server(stack, [node, "node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1",
                       "--port", web_port, "--strictPort", *preview_args], FRONTEND, origin)
        subprocess.run(
            [node, "tests/browser.mjs"], cwd=FRONTEND, check=True, timeout=1200,
            env={**os.environ, "E2E_ORIGIN": origin, "E2E_CODES": ",".join(codes)},
        )
        if archive:
            from app.save_archive import KEEP, snapshots
            if len(snapshots(player.user_id)) != KEEP:
                raise AssertionError("Unexpected snapshot retention")
            return
        # Validate exported data shapes against real journeys, including drafts
        # and long-running saves. The invited players here are synthetic. The
        # HTTP archive endpoints remain unavailable to invited players.
        from app.save_archive import pack
        with SessionLocal() as db:
            players = db.scalars(select(Character.user_id).order_by(Character.user_id)).all()
            assert len(players) == len(codes)
            for uid in players:
                with tempfile.TemporaryFile() as stream:
                    pack(db, uid, stream, "en")
        print(f"Verified portable game data for {len(players)} simulated players")
        if scenarios:
            player_profiles.verify(profiles)
            return
        with SessionLocal() as db:
            owners = db.scalars(select(PlayerFeedback.user_id)).all()
            if len(owners) != 4 or len(set(owners)) != 4:
                raise AssertionError("Expected a single receipt per save")
        cli = [sys.executable, "-X", "utf8", "-m", "app.diagnostics", "--lang", "en"]
        report = json.loads(subprocess.check_output(cli, cwd=BACKEND))
        if (report["activity"]["players"] != 4 or report["storage"]["verified"] != 12
                or report["feedback"]["by_category"]["idea"] != 4):
            raise AssertionError("Unexpected diagnostic report")
        csv = subprocess.check_output([*cli, "--format", "csv"], cwd=BACKEND)
        if b"idea,Suggestion,4" not in csv or b"Draw a blossom" in csv:
            raise AssertionError("Expected only category totals")
        print("Verified 4 separate saves, 12 photos, 4 receipts and aggregate diagnostics")


if __name__ == "__main__":
    run()
