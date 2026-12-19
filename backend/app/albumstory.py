from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, StrictBool
from sqlalchemy import func, select
from starlette.concurrency import run_in_threadpool

from . import secret_awards
from . import photo_store
from .chapters import unlock_branches
from .db import SessionLocal
from .game import load_game, local_date, lock_player, record_activity, snapshot
from .gallery import DAILY_CHANGES, PhotoId, WallRequest, photo_view, take_down, wall_view
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import Photo, StoryEnding, WallGallery
from .v2data import bundle, note_key
from .v2progress import calendar_day, mark

router = APIRouter(prefix="/api", tags=["album and stories"])


class PhotoRequest(BaseModel, extra="forbid"):
    token: UUID


class FavoriteRequest(BaseModel, extra="forbid"):
    id: PhotoId
    favorite: StrictBool


class StoryRequest(BaseModel, extra="forbid"):
    chapter: Literal[4, 5]
    branch: Literal["a", "b"]


def count_today(session, user_id, day):
    # Deleted cards still count towards the daily shutter limit.
    return session.scalar(
        select(func.count(Photo.id)).where(Photo.user_id == user_id, Photo.date == day)
    )


@router.get("/photos/list")
def list_photos():
    with SessionLocal.begin() as session:
        uid = load_game(session).user_id
        rows = session.scalars(
            select(Photo)
            .where(Photo.user_id == uid, Photo.deleted.is_(False))
            .order_by(Photo.favorite.desc(), Photo.created_at.desc(), Photo.id.desc())
        )
        return {
            "photos": [photo_view(p) for p in rows],
            "taken": count_today(session, uid, local_date()),
            "wall": wall_view(session, uid),
        }


@router.post("/photos/save")
def save_photo(locale: RequestLocale, body: PhotoRequest):
    return _save_photo(locale, body.token)


@router.put("/photos/capture/{token}")
async def capture_photo(token: UUID, request: Request, locale: RequestLocale):
    data = await photo_store.read_upload(request, locale)
    return await run_in_threadpool(_save_photo, locale, token, data)


def _save_photo(locale: str, token: UUID, image: bytes | None = None):
    ui = bundle(locale)["albumUI"]
    with SessionLocal.begin() as session:
        character = load_game(session)
        uid = character.user_id
        row = session.scalar(
            select(Photo).where(Photo.user_id == uid, Photo.token == str(token)).with_for_update()
        )
        if row and row.deleted:
            raise HTTPException(404, ui["missing"])
        if not row:
            now = datetime.now(UTC)
            day = local_date(now)
            if count_today(session, uid, day) >= 5:
                raise HTTPException(409, ui["full"])
            row = Photo(
                user_id=uid,
                token=str(token),
                date=day,
                created_at=now,
                outfit=character.outfit,
                accessory=character.accessory,
                aura=character.aura,
                background=character.background,
                weather=calendar_day(session, character).weather,
                line_id=0 if character.mood < 35 else 1 if character.mood < 70 else 2,
            )
            session.add(row)
            session.flush()
            mark(session, character, "photo", str(row.id), locale)
            participate(session, uid, "photo", now)
            remember(session, uid, "photo", row.outfit, now)
            secret_awards.portraits(session, character, locale)
        state = snapshot(session, character, locale=locale, message=ui["saved"])
        if image is not None:
            photo_store.validate_webp(image, locale)
            session.flush()
            photo_store.store_image(row, image, locale)
        return {"photo": photo_view(row), "character": state}


def active_photo(session, uid, photo_id, locale):
    if not 0 < photo_id <= 2**31 - 1:
        raise HTTPException(404, bundle(locale)["albumUI"]["missing"])
    row = session.scalar(
        select(Photo).where(
            Photo.id == photo_id, Photo.user_id == uid, Photo.deleted.is_(False)
        ).with_for_update()
    )
    if not row:
        raise HTTPException(404, bundle(locale)["albumUI"]["missing"])
    return row


@router.post("/room/wall")
def arrange_wall(body: WallRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = load_game(session).user_id
        return apply_wall(session, uid, body, locale)


def apply_wall(session, uid, body, locale):
    text = bundle(locale)["albumUI"]
    if body.left and body.left == body.right:
        raise HTTPException(409, text["duplicateFrame"])
    for photo_id in (body.left, body.right):
        if photo_id is not None:
            active_photo(session, uid, photo_id, locale)
    wall = session.get(WallGallery, uid)
    if not wall:
        wall = WallGallery(user_id=uid, rail="sides", revision=0, edits=0)
    if (body.left, body.right, body.rail) == (wall.left_photo_id, wall.right_photo_id, wall.rail):
        return wall_view(session, uid)
    if body.revision != wall.revision:
        raise HTTPException(409, text["staleWall"])
    # Taking a picture down always remains possible, even on a busy day.
    if (body.rail != wall.rail or body.left not in (wall.left_photo_id, None)
            or body.right not in (wall.right_photo_id, None)):
        day = local_date()
        if wall.edited_day != day:
            wall.edited_day, wall.edits = day, 0
        if wall.edits >= DAILY_CHANGES:
            raise HTTPException(409, text["wallLimit"])
        wall.edits += 1
    wall.left_photo_id, wall.right_photo_id = body.left, body.right
    wall.rail = body.rail
    wall.revision += 1
    session.add(wall)
    session.flush()
    return wall_view(session, uid)


@router.put("/photos/{photo_id}/image")
async def upload_photo(photo_id: int, request: Request, locale: RequestLocale):
    data = await photo_store.read_upload(request, locale)
    return await run_in_threadpool(_upload_photo, photo_id, data, locale)


def _upload_photo(photo_id: int, data: bytes, locale: str):
    with SessionLocal.begin() as session:
        row = active_photo(session, lock_player(session), photo_id, locale)
        photo_store.validate_webp(data, locale)
        photo_store.store_image(row, data, locale)
        return photo_view(row)


@router.get("/photos/{photo_id}/image", response_class=Response)
def get_image(photo_id: int, locale: RequestLocale):
    with SessionLocal.begin() as session, photo_store.storage_errors(locale):
        row = active_photo(session, lock_player(session), photo_id, locale)
        try:
            data = photo_store.photo_path(row).read_bytes()
        except FileNotFoundError as exc:
            raise HTTPException(404, bundle(locale)["albumUI"]["local"]) from exc
    return Response(data, media_type="image/webp", headers={
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
    })


@router.post("/photos/favorite")
def favorite_photo(body: FavoriteRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = load_game(session).user_id
        row = active_photo(session, uid, body.id, locale)
        if body.favorite and not row.favorite:
            count = session.scalar(
                select(func.count(Photo.id)).where(
                    Photo.user_id == uid,
                    Photo.favorite.is_(True),
                    Photo.deleted.is_(False),
                )
            )
            if count >= 3:
                raise HTTPException(409, bundle(locale)["albumUI"]["stars"])
        row.favorite = body.favorite
        return photo_view(row)


@router.delete("/photos/{photo_id}")
def delete_photo(photo_id: int, locale: RequestLocale):
    with SessionLocal.begin() as session:
        row = active_photo(session, load_game(session).user_id, photo_id, locale)
        take_down(session, row)
        row.deleted = True
        row.favorite = False
        session.flush()
        with photo_store.storage_errors(locale):
            photo_store.photo_path(row).unlink(missing_ok=True)
        return {"id": photo_id}


@router.get("/story/endings")
def story_endings():
    with SessionLocal.begin() as session:
        keys = unlock_branches(session, load_game(session))
        return {
            "unlocked": [n for n in (4, 5) if (n, "open") in keys],
            "endings": [
                f"{n}{branch}"
                for n in (4, 5)
                for branch in ("a", "b")
                if (n, branch) in keys
            ],
            "true_ending": (5, "true") in keys,
        }


@router.post("/story/read")
def read_story(body: StoryRequest, locale: RequestLocale):
    chapter, branch = body.chapter, body.branch
    ui = bundle(locale)["albumUI"]
    with SessionLocal.begin() as session:
        character = load_game(session)
        keys = unlock_branches(session, character)
        if (chapter, "open") not in keys:
            raise HTTPException(409, ui["blocked"])
        before = character.coins
        message = ui["names"][2 * (chapter - 4) + int(branch == "b")]
        if (chapter, branch) not in keys:
            participate(session, character.user_id, "story")
            remember(session, character.user_id, "story", f"{chapter}{branch}")
            session.add(
                StoryEnding(
                    user_id=character.user_id,
                    chapter=chapter,
                    branch=branch,
                    created_at=datetime.now(UTC),
                )
            )
            if not keys.intersection({(chapter, "a"), (chapter, "b")}):
                record_activity(
                    session, character, note_key("albumUI.finished", chapter - 4)
                )
                if chapter == 5:
                    mark(session, character, "story", "5", locale)
            keys = unlock_branches(session, character)
            if (
                all((n, b) in keys for n in (4, 5) for b in ("a", "b"))
                and (5, "true") not in keys
            ):
                session.add(
                    StoryEnding(
                        user_id=character.user_id,
                        chapter=5,
                        branch="true",
                        created_at=datetime.now(UTC),
                    )
                )
                character.coins += 100
                message = ui["medal"] + " · +100"
                record_activity(session, character, note_key("albumUI.finished", 2))
        return {
            "coins_earned": character.coins - before,
            "character": snapshot(session, character, locale=locale, message=message),
        }
