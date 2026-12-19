"""Read-only playtest summary for an administrator with backend shell access."""

import argparse
import csv
import json
import os
import shutil
import stat
import sys
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import and_, func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .db import SessionLocal
from .game_clock import local_date
from .life_records import BondDay
from .models import Character, Photo, PlayerFeedback
from .photo_store import IMAGE_LIMIT, validate_webp

LABELS = {
    "zh": {"bug": "问题", "idea": "建议", "other": "其他"},
    "en": {"bug": "Bug", "idea": "Suggestion", "other": "Other"},
}
DAY_RANGES = {0: "0", 1: "1", 2: "2-6", 7: "7-29", 30: "30+"}


def activity(session: Session, today: date) -> dict:
    # One BondDay per player and game date. Unused invitations have no character.
    days = session.execute(
        select(func.count(BondDay.day), func.max(BondDay.day))
        .select_from(Character)
        .outerjoin(BondDay, and_(BondDay.user_id == Character.user_id, BondDay.day <= today))
        .group_by(Character.user_id)
    )
    buckets = dict.fromkeys(DAY_RANGES.values(), 0)
    windows = {"today": 0, "last_7_days": 0, "last_30_days": 0}
    total = 0
    for count, latest in days:
        total += count
        lower = max(bound for bound in DAY_RANGES if count >= bound)
        buckets[DAY_RANGES[lower]] += 1
        if latest is not None:
            days_ago = (today - latest).days
            windows["today"] += days_ago == 0
            windows["last_7_days"] += days_ago < 7
            windows["last_30_days"] += days_ago < 30
    return {
        "through": today.isoformat(),
        "players": sum(buckets.values()),
        "player_days": total,
        "players_by_active_days": buckets,
        "active_players": windows,
    }


def feedback(session: Session) -> dict[str, int]:
    counts = dict.fromkeys(LABELS["en"], 0)
    for category, count in session.execute(
        select(PlayerFeedback.category, func.count()).group_by(PlayerFeedback.category)
    ):
        # Never export arbitrary database strings as spreadsheet cells.
        counts[category if category in counts else "other"] += count
    return counts


@dataclass
class Storage:
    cards: int
    database: str = "ok"
    photo_dir: str = "ok"
    verified: int = 0
    without_original: int = 0
    invalid: int = 0
    orphaned: int = 0
    unreadable: int = 0
    image_bytes: int = 0
    free_bytes: int | None = None

    def needs_review(self) -> bool:
        return bool(
            self.without_original or self.invalid or self.orphaned or self.unreadable
            or (self.free_bytes is not None and self.free_bytes < IMAGE_LIMIT)
        )


def check_image(path: Path, linked: bool, result: Storage, lang: str) -> None:
    try:
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode):
            result.unreadable += 1
            return
        result.image_bytes += info.st_size
        if not linked:
            result.orphaned += 1
            return
        with path.open("rb") as file:
            data = file.read(IMAGE_LIMIT + 1)
        if len(data) > IMAGE_LIMIT:
            result.invalid += 1
            return
        validate_webp(data, lang)
        result.verified += 1
    except HTTPException:
        result.invalid += 1
    except OSError:
        result.unreadable += 1


def check_storage(root: Path, expected: set[tuple[str, str]], lang: str) -> Storage:
    result = Storage(cards=len(expected))
    found = 0
    try:
        root_info = root.lstat()
    except FileNotFoundError:
        # A fresh installation creates the local photo directory on first upload.
        result.photo_dir = "missing"
        result.without_original = result.cards
        return result
    except OSError:
        result.photo_dir = "unreadable"
        result.unreadable += 1
        return result
    try:
        if not stat.S_ISDIR(root_info.st_mode):
            raise OSError
        root = root.resolve(strict=True)
        result.free_bytes = shutil.disk_usage(root).free
        for folder in root.iterdir():
            if folder.suffix == ".webp":
                check_image(folder, False, result, lang)
                continue
            if not folder.name.isdecimal():
                continue
            try:
                if not stat.S_ISDIR(folder.lstat().st_mode) or folder.resolve() != folder:
                    result.unreadable += 1
                    continue
                for path in folder.iterdir():
                    if path.suffix == ".webp":
                        linked = (folder.name, path.name) in expected
                        found += linked
                        check_image(path, linked, result, lang)
            except OSError:
                result.unreadable += 1
    except OSError:
        result.photo_dir = "unreadable"
        result.unreadable += 1
    result.without_original = result.cards - found
    return result


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="只读内测诊断 / Read-only playtest diagnostics")
    parser.add_argument("--lang", choices=LABELS, default="zh", help="语言 / Language")
    parser.add_argument(
        "--format", choices=("json", "csv"), default="json",
        help="JSON 诊断或 CSV 反馈分类 / JSON report or feedback counts in CSV",
    )
    args = parser.parse_args(argv)
    zh = args.lang == "zh"
    try:
        with SessionLocal() as session:
            if session.get_bind().dialect.name == "postgresql":
                session.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"))
            counts = feedback(session)
            if args.format == "csv":
                writer = csv.writer(sys.stdout, lineterminator="\n")
                writer.writerow(("category", "label", "count"))
                for key, count in counts.items():
                    writer.writerow((key, LABELS[args.lang][key], count))
                return 0
            stats = activity(session, local_date())
            expected = {
                (str(uid), f"{photo_id}.webp")
                for uid, photo_id in session.execute(
                    select(Photo.user_id, Photo.id).where(Photo.deleted.is_(False))
                )
            }
    except SQLAlchemyError:
        # Driver errors may contain connection details, parameters or paths.
        print(
            "无法读取数据库，请检查连接和迁移。" if zh
            else "Database unavailable. Check the connection and migrations.",
            file=sys.stderr,
        )
        return 2

    # Release the database snapshot before decoding images. Concurrent uploads
    # and deletes can give transient discrepancies, so never repair from here.
    root = Path(os.getenv("HUTAO_PHOTO_DIR", "var/photos"))
    storage = check_storage(root, expected, args.lang)
    review = storage.needs_review()
    totals = stats["players"], stats["player_days"], sum(counts.values())
    message = (
        "共 {} 份存档，累计活跃 {} 人天，收到 {} 条反馈。"
        if zh else "{} saves, {} active player-days, {} feedback entries. "
    ).format(*totals)
    if review:
        message += (
            "请复核相册存储。旧卡片可能仍在等待原图补传，拍摄或删除后可重查。"
            if zh else "Review album storage. Older cards may await uploads. "
            "Recheck after captures or deletions."
        )
    else:
        message += "数据库和相册检查通过。" if zh else "Database and album checks passed."
    print(json.dumps({
        "status": "review" if review else "ok",
        "message": message,
        "activity": stats,
        "feedback": {"total": sum(counts.values()), "by_category": counts},
        "storage": asdict(storage),
    }, ensure_ascii=False, indent=2))
    return int(review)


if __name__ == "__main__":
    # Preserve Chinese in redirected files on Windows, including the CSV labels.
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    raise SystemExit(main())
