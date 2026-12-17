"""Private, durable memories. All writes run inside the locked player transaction."""

from datetime import UTC, date, datetime, time, timedelta
from typing import Literal

from sqlalchemy import JSON, DateTime, ForeignKey, Index, String, false, func, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .db import Base
from .models import Character
from .v2progress import ZONE, as_local

Category = Literal["care", "chat", "gift", "cook", "outing", "story", "photo"]
STAGES = ((0, 0), (2, 1), (4, 2), (7, 2), (12, 3), (18, 3), (24, 4), (30, 4))


class LifeProfile(Base):
    __tablename__ = "life_profiles"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    nickname: Mapped[str] = mapped_column(String(16), default="")
    autonomy: Mapped[bool] = mapped_column(default=True)
    greetings: Mapped[bool] = mapped_column(default=True)
    first_tea_pending: Mapped[bool] = mapped_column(default=False, server_default=false())
    stage: Mapped[int] = mapped_column(default=1)
    categories: Mapped[list[str]] = mapped_column(JSON, default=list)
    last_seen: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class LifeVisit(Base):
    __tablename__ = "life_visits"
    __table_args__ = (Index("ix_life_visits_user_arrived", "user_id", "arrived_at"),)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    visit_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    arrived_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    greeting: Mapped[str | None] = mapped_column(String(12))
    choice: Mapped[str | None] = mapped_column(String(8))


class LifeMemory(Base):
    __tablename__ = "life_memories"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    kind: Mapped[str] = mapped_column(String(16), primary_key=True)
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    count: Mapped[int]
    first_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    last_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class BondDay(Base):
    __tablename__ = "bond_days"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[date] = mapped_column(primary_key=True)
    activities: Mapped[list[str]] = mapped_column(JSON, default=list)


def utc(at: datetime) -> datetime:
    return at.astimezone(UTC) if at.tzinfo else at.replace(tzinfo=UTC)


def stage_for(days: int, categories: int) -> int:
    return max(
        n for n, (d, c) in enumerate(STAGES, start=1) if days >= d and categories >= c
    )


def days_together(session: Session, uid: int) -> int:
    return (
        session.scalar(
            select(func.count()).select_from(BondDay).where(BondDay.user_id == uid)
        )
        or 0
    )


def remember(
    session: Session, uid: int, kind: str, key: str, at: datetime | None = None
):
    at = at or datetime.now(UTC)
    row = session.get(LifeMemory, (uid, kind, key))
    if row is None:
        session.add(
            LifeMemory(
                user_id=uid, kind=kind, key=key, first_at=at, last_at=at, count=1
            )
        )
    else:
        row.count += 1
        row.first_at = min(utc(row.first_at), utc(at))
        row.last_at = max(utc(row.last_at), utc(at))


def participate(
    session: Session,
    uid: int,
    category: Category | None = None,
    at: datetime | None = None,
):
    day = as_local(at or datetime.now(UTC)).date()
    row = session.get(BondDay, (uid, day))
    if row is not None and (not category or category in row.activities):
        return
    if row is None:
        row = BondDay(user_id=uid, day=day, activities=[])
        session.add(row)
    profile = session.get(LifeProfile, uid)
    if category:
        row.activities = [*row.activities, category]
        if category not in profile.categories:
            profile.categories = sorted([*profile.categories, category])
    profile.stage = max(
        profile.stage, stage_for(days_together(session, uid), len(profile.categories))
    )


def profile_for(session: Session, uid: int, character: Character | None) -> LifeProfile:
    """Run the one-time import before the first post-upgrade player action."""
    profile = session.get(LifeProfile, uid)
    if profile is None:
        profile = LifeProfile(user_id=uid, first_tea_pending=character is None)
        session.add(profile)
        if character:
            _inherit(session, profile, character)
        session.flush()
    return profile


def _inherit(session: Session, profile: LifeProfile, c: Character):
    from .albumstory import Photo, StoryEnding
    from .catalog import OUTFITS
    from .gardenwork import Cooking, GardenPlot, WorkOrder
    from .minigames import GameRecord
    from .models import Chat, Diary, Event
    from .shop import PRODUCTS
    from .story import StoryProgress
    from .trips import Outing

    uid = c.user_id
    days: dict[date, set[str]] = {}
    memories: dict[tuple[str, str], LifeMemory] = {}

    def active(when: datetime | date, category: Category | None = None):
        day = as_local(when).date() if isinstance(when, datetime) else when
        kinds = days.setdefault(day, set())
        if category:
            kinds.add(category)

    def save(kind: str, key: str, at: datetime):
        at = utc(at)
        row = memories.get((kind, key))
        if not row:
            memories[kind, key] = LifeMemory(
                user_id=uid, kind=kind, key=key, count=1, first_at=at, last_at=at
            )
        else:
            row.count += 1
            row.first_at = min(at, row.first_at)
            row.last_at = max(at, row.last_at)

    if c.last_sign_in:
        for offset in range(max(1, c.streak)):
            active(c.last_sign_in - timedelta(days=offset))
    # Never use auto-generated diary dates, assistant messages or unlock markers.
    for at in session.scalars(
        select(Chat.created_at).where(Chat.user_id == uid, Chat.role == "user")
    ):
        active(at, "chat")
    for day in session.scalars(
        select(Event.day).where(Event.user_id == uid, Event.choice.is_not(None))
    ):
        active(day)
    for at in session.scalars(
        select(GameRecord.played_at).where(
            GameRecord.user_id == uid, GameRecord.played_at.is_not(None)
        )
    ):
        active(at)
    for row in session.scalars(select(Photo).where(Photo.user_id == uid)):
        active(row.created_at, "photo")
        save("photo", row.outfit, row.created_at)
    for row in session.scalars(select(Outing).where(Outing.user_id == uid)):
        active(row.created_at, "outing")
        save("outing", row.location, row.created_at)
        if row.encounter:
            save("encounter", row.encounter, row.created_at)
    for row in session.scalars(select(Cooking).where(Cooking.user_id == uid)):
        # A recipe always takes exactly ten seconds. Credit its start, not passive collection.
        active(utc(row.ends_at) - timedelta(seconds=10), "cook")
        if row.finished:
            save("cook", row.recipe, row.ends_at)
    for row in session.scalars(select(GardenPlot).where(GardenPlot.user_id == uid)):
        active(row.planted_at)
        if row.harvested_at:
            active(row.harvested_at)
    for at in session.scalars(
        select(WorkOrder.started_at).where(WorkOrder.user_id == uid)
    ):
        active(at)
    for row in session.scalars(
        select(StoryProgress).where(
            StoryProgress.user_id == uid, StoryProgress.finished_at.is_not(None)
        )
    ):
        active(row.finished_at, "story")
        save("story", str(row.chapter), row.finished_at)
    for row in session.scalars(select(StoryEnding).where(StoryEnding.user_id == uid)):
        if row.branch not in ("a", "b", "secret", "finish"):
            continue
        active(row.created_at, "story")
        key = str(row.chapter) + ("" if row.branch == "finish" else row.branch)
        save("letter" if row.chapter >= 6 else "story", key, row.created_at)

    # Only exact, successful action notes count. The index preserves ordering within a date.
    actions = {
        "给小胡桃准备了点心": ("food", "basic"),
        **{f"给小胡桃换上了「{v.name.zh}」": ("outfit", k) for k, v in OUTFITS.items()},
    }
    for key, item in PRODUCTS.items():
        if item.item_type == "gift":
            actions[f"送给小胡桃「{item.name.zh}」"] = ("gift", key)
        elif item.item_type == "food":
            actions[f"给小胡桃喂了「{item.name.zh}」"] = ("food", key)
    for day, notes in session.execute(
        select(Diary.date, Diary.notes).where(Diary.user_id == uid)
    ):
        for ix, note in enumerate(notes or []):
            if note in actions:
                kind, key = actions[note]
                active(day, {"gift": "gift", "food": "care"}.get(kind))
                save(
                    kind,
                    key,
                    datetime.combine(day, time.min, ZONE) + timedelta(milliseconds=ix),
                )
            elif note in (
                "摸了摸小胡桃的头",
                "让小胡桃睡了个小觉",
                "@v2/tripsUI.fed",
            ) or note.startswith("和小胡桃玩耍，获得 "):
                active(day, "care")
            elif note.startswith(
                ("签到拿到了 ", "领了 ", "和小胡桃去了「", "解锁了「")
            ):
                active(day)
    for day, categories in days.items():
        session.add(BondDay(user_id=uid, day=day, activities=sorted(categories)))
    session.add_all(memories.values())
    profile.categories = sorted(set().union(*days.values()))
    profile.stage = stage_for(len(days), len(profile.categories))
