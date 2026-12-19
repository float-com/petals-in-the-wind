"""Wall state shared by the album and the room bootstrap."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from . import photo_store
from .game_clock import as_local
from .models import Photo, RoomPreset, WallGallery

DAILY_CHANGES = 24
PhotoId = Annotated[int, Field(gt=0, le=2**31 - 1, strict=True)]


class WallRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    left: PhotoId | None
    right: PhotoId | None
    rail: Literal["sides", "beam"]
    revision: int = Field(ge=0, le=2**31 - 1, strict=True)


def photo_view(row):
    return {
        key: getattr(row, key)
        for key in (
            "id",
            "token",
            "date",
            "outfit",
            "accessory",
            "aura",
            "background",
            "weather",
            "line_id",
            "favorite",
        )
    } | {"created_at": as_local(row.created_at), "has_image": photo_store.has_image(row)}


def wall_view(session, uid):
    wall = session.get(WallGallery, uid)
    if not wall:
        return {"left": None, "right": None, "rail": "sides", "revision": 0}
    ids = [p for p in (wall.left_photo_id, wall.right_photo_id) if p is not None]
    photos = {
        row.id: photo_view(row)
        for row in session.scalars(select(Photo).where(
            Photo.user_id == uid, Photo.deleted.is_(False), Photo.id.in_(ids)
        ))
    } if ids else {}
    return {
        "left": photos.get(wall.left_photo_id),
        "right": photos.get(wall.right_photo_id),
        "rail": wall.rail,
        "revision": wall.revision,
    }


def take_down(session, photo):
    # Plans refer to the portable photo token, never the database row number.
    for plan in session.scalars(select(RoomPreset).where(RoomPreset.user_id == photo.user_id)):
        cleared = {key: None for key in ("left", "right") if plan.design[key] == photo.token}
        if cleared:
            plan.design = plan.design | cleared
            plan.revision += 1
    wall = session.get(WallGallery, photo.user_id)
    if wall and photo.id in (wall.left_photo_id, wall.right_photo_id):
        if wall.left_photo_id == photo.id:
            wall.left_photo_id = None
        else:
            wall.right_photo_id = None
        wall.revision += 1
