"""Loopback-only transfer of one local game, including its original room photos."""

import hashlib
import os
import re
import secrets
import struct
import tempfile
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from threading import BoundedSemaphore, Lock
from time import monotonic
from types import SimpleNamespace
from zipfile import BadZipFile, LargeZipFile, ZipFile

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import delete, func, insert, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from starlette.background import BackgroundTask
from starlette.concurrency import run_in_threadpool

from . import auth, game, photo_store, save_format, save_schema
from .db import SessionLocal
from .game_clock import utc
from .game_text import say
from .i18n import RequestLocale
from .models import Character, Chat, ChatBudget, Diary, Photo
from .save_format import PACKAGE_LIMIT, read_package, require

router = APIRouter(prefix="/api/save", tags=["local save"])
slots = BoundedSemaphore(2)
confirm_lock = Lock()
# A preview only works for its exact bytes, once, for ten minutes. No uploaded
# game or confirmation secret is persisted between the two requests.
pending = {}
KEEP = 3
PRIVATE = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}


def local_only(request):
    if (auth.invite_required() or request.url.hostname not in {"127.0.0.1", "localhost", "::1"}
            or request.headers.get("x-hutao-archive") != "local"
            or request.headers.get("sec-fetch-site") not in {None, "same-origin"}
            or not auth.same_origin_write(request)):
        raise HTTPException(403, "Only available in the local game on this computer.")


@contextmanager
def guarded(locale):
    if not slots.acquire(blocking=False):
        raise HTTPException(429, say(locale, "正在处理其他存档，请稍后再试。", "Another save is in progress. Try again shortly."))
    try:
        yield
    except (BadZipFile, LargeZipFile, IntegrityError, ArithmeticError, ValueError, TypeError,
            LookupError, RecursionError, EOFError, NotImplementedError, AttributeError, struct.error):
        raise HTTPException(422, say(locale, "存档格式、版本或内容校验未通过。请使用兼容的原始存档包。",
                                     "Invalid save, checksum or version. Choose a supported original archive.")) from None
    except (OSError, SQLAlchemyError):
        # SQL driver exceptions can contain a player's entire row.
        raise HTTPException(503, say(locale, "暂时无法读写存档，请检查磁盘空间和数据库。",
                                     "Save unavailable. Check disk space and the database.")) from None
    finally:
        slots.release()


def directory(uid):
    root = Path(os.getenv("HUTAO_ARCHIVE_DIR", "var/snapshots")).resolve()
    path = root / str(uid)
    if path.is_symlink() or path.resolve() != path:
        raise OSError("Unexpected snapshot directory")
    return path


def snapshots(uid):
    return sorted((p for p in directory(uid).glob("*.zip")
                   if re.fullmatch(r"\d{20}-[a-f0-9]{16}\.zip", p.name)
                   and not p.is_symlink() and p.is_file()), reverse=True)


def image_path(uid, number):
    return photo_store.photo_path(SimpleNamespace(user_id=uid, id=number))


def read_state(db, uid):
    if db.scalar(select(Character.id).where(Character.user_id == uid)) is None:
        game.load_game(db)
        db.flush()
    state = {}
    remaining = save_format.MAX_ROWS
    for table in save_schema.tables():
        query = select(*save_schema.fields(table)).where(table.c.user_id == uid)
        query = query.order_by(*table.primary_key).limit(remaining + 1)
        rows = [dict(row) for row in db.execute(query).mappings()]
        remaining -= len(rows)
        require(remaining >= 0)
        state[table.name] = rows
    return state


def originals(uid, rows):
    for row in rows:
        if row["deleted"]:
            continue
        path = image_path(uid, row["id"])
        try:
            with path.open("rb") as file:
                yield row["id"], file.read(photo_store.IMAGE_LIMIT + 1)
        except FileNotFoundError:
            # Legacy metadata-only and unsynced browser photos are valid cards.
            continue


def pack(db, uid, stream, locale):
    state = read_state(db, uid)
    save_format.write_package(stream, state, originals(uid, state["photos"]))
    # Never offer a download or replace a save unless the backup passes the
    # same round-trip checks as a file arriving from another computer.
    read_package(stream, locale, save_schema.validate)
    stream.seek(0)
    return [image_path(uid, row["id"]) for row in state["photos"] if not row["deleted"]]


def backup(db, uid, locale):
    folder = directory(uid)
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    now = datetime.now(UTC).strftime("%Y%m%d%H%M%S%f")
    destination = folder / f"{now}-{secrets.token_hex(8)}.zip"
    temp = tempfile.NamedTemporaryFile(dir=folder, delete=False)
    try:
        with temp:
            previous = pack(db, uid, temp, locale)
            temp.flush()
            os.fsync(temp.fileno())
        os.replace(temp.name, destination)
    finally:
        Path(temp.name).unlink(missing_ok=True)
    return previous, destination


def download(stream, filename):
    def chunks():
        try:
            while chunk := stream.read(256 * 1024):
                yield chunk
        finally:
            stream.close()

    headers = {**PRIVATE, "Content-Disposition": f'attachment; filename="{filename}"',
               "Content-Length": str(stream.seek(0, 2))}
    stream.seek(0)
    return StreamingResponse(chunks(), media_type="application/zip", headers=headers,
                             background=BackgroundTask(stream.close))


@router.get("/export", response_class=StreamingResponse)
def export(request: Request, locale: RequestLocale):
    local_only(request)
    with guarded(locale):
        stream = tempfile.TemporaryFile()
        try:
            with SessionLocal.begin() as db:
                pack(db, game.lock_player(db), stream, locale)
            return download(stream, "petals-save.zip")
        except BaseException:
            stream.close()
            raise


@router.get("/status")
def status(request: Request, locale: RequestLocale):
    local_only(request)
    with guarded(locale), SessionLocal.begin() as db:
        uid = game.lock_player(db)
        copies = snapshots(uid)
        photos = db.scalars(select(Photo).where(Photo.user_id == uid, Photo.deleted.is_(False))).all()
        return {"snapshot": bool(copies), "version": save_format.VERSION, "supported": list(save_format.SUPPORTED),
                "limit": PACKAGE_LIMIT,
                "diaries": db.scalar(select(func.count(Diary.id)).where(Diary.user_id == uid)),
                "chats": db.scalar(select(func.count(Chat.id)).where(Chat.user_id == uid)),
                "photos": len(photos), "originals": sum(map(photo_store.has_image, photos))}


@router.get("/snapshot", response_class=StreamingResponse)
def snapshot(request: Request, locale: RequestLocale):
    local_only(request)
    with guarded(locale), SessionLocal.begin() as db:
        copies = snapshots(game.lock_player(db))
        if not copies:
            raise HTTPException(404, say(locale, "还没有恢复前快照。", "No pre-restore snapshot yet."))
        return download(copies[0].open("rb"), "petals-before-restore.zip")


def restore_rows(db, uid, state, package, images, created):
    tables = save_schema.tables()
    for table in reversed(tables):
        db.execute(delete(table).where(table.c.user_id == uid))

    new_ids = {}
    for table in tables:
        rows = state[table.name]
        if not rows:
            continue
        if table.name == "photos":
            for card in rows:
                old_id = card.pop("id")
                new_id = db.scalar(insert(table).values(**card, user_id=uid).returning(table.c.id))
                new_ids[old_id] = new_id
                if old_id in images:
                    # Fresh sequence numbers keep the old files intact until commit.
                    # All path components come from PostgreSQL, never ZIP member names.
                    path = image_path(uid, new_id)
                    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                    with path.open("xb") as file:
                        created.append(path)
                        file.write(package.read(images[old_id]))
                        file.flush()
                        os.fsync(file.fileno())
            continue
        if table.name == "wall_galleries":
            for row in rows:
                for field in ("left_photo_id", "right_photo_id"):
                    if row[field] is not None:
                        row[field] = new_ids[row[field]]
        db.execute(insert(table), [dict(row, user_id=uid) for row in rows])


def remove_files(paths):
    for path in paths:
        try:
            path.unlink(missing_ok=True)
        except OSError:
            # An open download on Windows can delay pruning. Never turn a
            # committed restore into a misleading error response.
            continue


def confirm(uid, checksum, receipt, locale):
    with confirm_lock:
        current = pending.get(uid)
        if (not current or current[0] < monotonic() or current[1] != checksum
                or not re.fullmatch("[a-f0-9]{48}", receipt)
                or not secrets.compare_digest(current[2], receipt)):
            raise HTTPException(409, say(locale, "请重新选择并核对存档包。", "Select and review the archive again."))
        del pending[uid]


def process(stream, checksum, receipt, locale):
    try:
        state, images, details = read_package(stream, locale, save_schema.validate)
    except HTTPException:
        raise ValueError("Invalid image") from None
    if receipt is None:
        with SessionLocal.begin() as db:
            uid = game.lock_player(db)
            ticket = secrets.token_hex(24)
            with confirm_lock:
                pending[uid] = (monotonic() + 600, checksum, ticket)
        return {**details, "sha256": checksum, "confirmation": ticket}

    created = []
    previous = []
    saved = None
    committing = False
    try:
        with SessionLocal.begin() as db, ZipFile(stream) as package:
            uid = game.lock_player(db)
            confirm(uid, checksum, receipt, locale)
            quota = db.get(ChatBudget, uid)
            if quota and quota.expires and utc(quota.expires) > datetime.now(UTC):
                raise HTTPException(409, say(locale, "请等当前对话结束后再恢复。", "Finish the current chat before restoring."))
            if quota:
                quota.reservation = quota.expires = None
            previous, saved = backup(db, uid, locale)
            obsolete = snapshots(uid)[KEEP:]
            restore_rows(db, uid, state, package, images, created)
            db.flush()
            committing = True
    except BaseException as error:
        if not committing:
            remove_files(created)
            if saved:
                remove_files([saved])
        elif isinstance(error, (OSError, SQLAlchemyError)):
            # A lost acknowledgement of COMMIT can mean either database state.
            # Keep both sets of originals and the recovery ZIP until verified.
            raise HTTPException(409, say(
                locale, "暂时无法确认恢复结果。请刷新并核对相册和恢复前快照，再决定是否重试。",
                "Restore status is uncertain. Reload and check the album and backup before retrying.",
            )) from None
        raise
    remove_files(set(previous).difference(created))
    remove_files(obsolete)
    return {"restored": True, "originals": len(images)}


async def upload(request, locale, receipt):
    local_only(request)
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/zip":
        raise HTTPException(415, say(locale, "请选择 ZIP 存档包。", "Select a ZIP save archive."))
    with guarded(locale), tempfile.TemporaryFile() as stream:
        checksum = hashlib.sha256()
        limit = HTTPException(413, say(locale, "存档包过大。", "The save archive is too large."))
        if int(request.headers.get("content-length", "0")) > PACKAGE_LIMIT:
            raise limit
        async for chunk in request.stream():
            if stream.tell() + len(chunk) > PACKAGE_LIMIT:
                raise limit
            checksum.update(chunk)
            await run_in_threadpool(stream.write, chunk)
        return await run_in_threadpool(process, stream, checksum.hexdigest(), receipt, locale)


@router.post("/preview")
async def preview(request: Request, locale: RequestLocale):
    return await upload(request, locale, None)


@router.post("/restore")
async def restore(request: Request, locale: RequestLocale):
    return await upload(request, locale, request.headers.get("x-hutao-confirm", ""))
