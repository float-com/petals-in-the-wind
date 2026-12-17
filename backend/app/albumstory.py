from datetime import UTC, datetime, timedelta
from datetime import date as CalendarDate
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import DateTime, ForeignKey, UniqueConstraint, func, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .db import Base, SessionLocal
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import Character
from .v2data import bundle, note_key

router = APIRouter(prefix="/api", tags=["album and stories"])


class Photo(Base):
    __tablename__ = "photos"
    __table_args__ = (UniqueConstraint("user_id", "token", name="photos_user_token_key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    token: Mapped[str]
    date: Mapped[CalendarDate]
    outfit: Mapped[str]
    background: Mapped[str]
    weather: Mapped[str]
    line_id: Mapped[int]
    favorite: Mapped[bool] = mapped_column(default=False)
    deleted: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class StoryEnding(Base):
    __tablename__ = "story_endings"
    __table_args__ = (UniqueConstraint("user_id", "chapter", "branch"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    chapter: Mapped[int]
    branch: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PhotoRequest(BaseModel):
    token: UUID | None = None


class FavoriteRequest(BaseModel):
    id: int
    favorite: bool


class StoryRequest(BaseModel):
    chapter: Literal[4, 5]
    branch: Literal["a", "b"]


def count_today(session, user_id, day):
    # Deleted cards still count towards the daily shutter limit.
    return session.scalar(
        select(func.count(Photo.id)).where(Photo.user_id == user_id, Photo.date == day)
    )


def photo_view(row):
    return {
        key: getattr(row, key)
        for key in (
            "id",
            "token",
            "date",
            "outfit",
            "background",
            "weather",
            "line_id",
            "favorite",
            "created_at",
        )
    }


@router.get("/photos/list")
def list_photos():
    from .game import load_game, local_date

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
        }


@router.post("/photos/save")
def save_photo(locale: RequestLocale, body: PhotoRequest | None = None):
    from .game import load_game, local_date, snapshot
    from .v2progress import calendar_day, mark

    ui = bundle(locale)["albumUI"]
    with SessionLocal.begin() as session:
        character = load_game(session)
        uid = character.user_id
        token = str((body and body.token) or uuid4())
        row = session.scalar(
            select(Photo).where(Photo.user_id == uid, Photo.token == token)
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
                token=token,
                date=day,
                created_at=now,
                outfit=character.outfit,
                background=character.background,
                weather=calendar_day(session, character).weather,
                line_id=0 if character.mood < 35 else 1 if character.mood < 70 else 2,
            )
            session.add(row)
            session.flush()
            mark(session, character, "photo", str(row.id), locale)
            participate(session, uid, "photo", now)
            remember(session, uid, "photo", row.outfit, now)
        return {
            "photo": photo_view(row),
            "character": snapshot(
                session, character, locale=locale, message=ui["saved"]
            ),
        }


def active_photo(session, uid, photo_id, locale):
    row = session.get(Photo, photo_id)
    if not row or row.user_id != uid or row.deleted:
        raise HTTPException(404, bundle(locale)["albumUI"]["missing"])
    return row


@router.post("/photos/favorite")
def favorite_photo(body: FavoriteRequest, locale: RequestLocale):
    from .game import load_game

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
    from .game import load_game

    with SessionLocal.begin() as session:
        row = active_photo(session, load_game(session).user_id, photo_id, locale)
        row.deleted = True
        row.favorite = False
        return {"id": photo_id}


def unlock_branches(session: Session, character: Character):
    from .game import local_date

    rows = session.scalars(
        select(StoryEnding).where(
            StoryEnding.user_id == character.user_id, StoryEnding.chapter.in_((4, 5))
        )
    )
    keys = {(entry.chapter, entry.branch) for entry in rows}

    def remember(chapter: int, branch: str):
        if (chapter, branch) not in keys:
            keys.add((chapter, branch))
            session.add(
                StoryEnding(
                    user_id=character.user_id,
                    chapter=chapter,
                    branch=branch,
                    created_at=datetime.now(UTC),
                )
            )

    if character.intimacy >= 100:
        remember(4, "open")
    active = (
        character.last_sign_in
        and character.last_sign_in >= local_date() - timedelta(days=1)
    )
    if active and character.streak >= 7 and keys.intersection({(4, "a"), (4, "b")}):
        remember(5, "open")
    return keys


@router.get("/story/endings")
def story_endings():
    from .game import load_game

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
    from .game import load_game, record_activity, snapshot
    from .v2progress import mark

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
