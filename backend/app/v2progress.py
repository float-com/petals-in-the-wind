"""Calendar, milestones and collections for the locked local player's transaction."""

import json
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from random import choice

from sqlalchemy import (
    JSON,
    Date,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    select,
)
from sqlalchemy.orm import Mapped, mapped_column

from .catalog import OUTFITS
from .db import Base
from .game_clock import ZONE, as_local, clock
from .inventory import PRODUCTS, ShopItem
from .models import Achievement, Chat, Diary, Item
from .rewards import change_stats, gain_experience, record_activity, unlock_achievement
from .v2data import bundle, note_key

SEASONS = ("spring", "summer", "autumn", "winter")
WEATHER = ("sun", "cloud", "rain", "snow", "petals")
SEASON_DATES = json.loads((Path(__file__).parent / "data/season_calendar.json").read_text("utf-8"))
COLLECTION = {
    "outfit": tuple(OUTFITS),
    "food": (
        "plum_cake",
        "tanghulu",
        "milk_tea",
        "homemade_plum_cake",
        "homemade_plum_tea",
        "homemade_tanghulu",
        "homemade_snow_plum",
    ),
    "ghost": tuple(map(str, range(1, 6))),
    "encounter": ("granny", "lost", "petal", "friend", *SEASONS, "windbell", "heron", "conch", "lotus"),
}
TOTAL = sum(map(len, COLLECTION.values()))


class CalendarDay(Base):
    __tablename__ = "calendar_days"
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[date] = mapped_column(Date, primary_key=True)
    weather: Mapped[str] = mapped_column(String(12))
    morning_bonus: Mapped[bool] = mapped_column(default=False)
    anniversaries: Mapped[list] = mapped_column(JSON, default=list)


class SeasonKeepsakes(Base):
    __tablename__ = "season_keepsakes"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    unlocked: Mapped[int] = mapped_column(default=0, server_default="0")
    ornament: Mapped[str] = mapped_column(String(12), default="", server_default="")
    forecast_day: Mapped[date | None]
    forecast: Mapped[str | None] = mapped_column(String(12))
    draw_day: Mapped[date | None]
    fortune: Mapped[int | None]
    gift_day: Mapped[date | None]


class Progress(Base):
    __tablename__ = "almanac"
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    milestones: Mapped[dict] = mapped_column(JSON, default=dict)
    counts: Mapped[dict] = mapped_column(JSON, default=dict)
    last_season: Mapped[str] = mapped_column(String(12), default="")


class Collection(Base):
    __tablename__ = "collections"
    __table_args__ = (UniqueConstraint("user_id", "type", "key"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    type: Mapped[str] = mapped_column(String(16))
    key: Mapped[str] = mapped_column(String(40))
    unlocked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


def season_at(now):
    return SEASONS[((now.month % 12) // 3 - 1) % 4]


def period_at(now):
    h = now.hour
    return (
        "morning"
        if 6 <= h < 12
        else "afternoon"
        if 12 <= h < 18
        else "evening"
        if 18 <= h < 22
        else "late"
    )


def keepsakes(session, uid, today):
    row = session.get(SeasonKeepsakes, uid)
    season = season_at(today)
    if row is None:
        row = SeasonKeepsakes(user_id=uid, unlocked=0, ornament=season)
        session.add(row)
    # Each new season grants its keepsake without replacing a chosen item or
    # overriding the player's decision to leave the table bare.
    mask = 1 << SEASONS.index(season)
    if not row.unlocked & mask:
        row.unlocked |= mask
        session.flush()
    return row


def day_gift(day):
    key = day.strftime("%m-%d")
    return 77 if key == "07-15" else 30 if key in SEASON_DATES else 0


def seasonal_scene(character, weather, period):
    special = {("jade", "bamboo"): "jade_leaves", ("sailor", "harbor"): "harbor_mail",
               ("reindeer", "snow_lodge"): "pines", ("bunny", "bamboo"): "moon_path",
               ("detective", "harbor"): "cargo", ("pajamas", "snow_lodge"): "cocoa"}
    if key := special.get((character.outfit, character.background)):
        return key
    if (character.outfit, character.background) == ("neon", "cyber") and period in ("evening", "late"):
        return "neon_" + weather
    return {
        ("jade", "greenhouse", "rain"): "lotus",
        ("bunny", "hall", "snow"): "rabbit",
        ("sailor", "greenhouse", "sun"): "sail",
        ("default", "hall", "petals"): "petals",
    }.get((character.outfit, character.background, weather))


def seasonal_view(session, c, day, period):
    row = keepsakes(session, c.user_id, day.day)
    return dict(
        ornament=row.ornament,
        unlocked=[key for i, key in enumerate(SEASONS) if row.unlocked & (1 << i)],
        forecast=row.forecast if row.forecast_day == day.day + timedelta(days=1) else None,
        fortune=row.fortune if row.draw_day == day.day else None,
        gift=day_gift(day.day),
        claimed=row.gift_day == day.day,
        scene=seasonal_scene(c, day.weather, period),
    )


def calendar_day(session, c, now=None):
    day = as_local(now or clock()).date()
    row = session.get(CalendarDay, (c.user_id, day))
    if row is None:
        # Divination reserves a draw, never a CalendarDay. Mood changes only
        # when that actual game date is first visited.
        saved = session.get(SeasonKeepsakes, c.user_id)
        weather = saved.forecast if saved and saved.forecast_day == day else choice(WEATHER)
        row = CalendarDay(user_id=c.user_id, day=day, weather=weather, anniversaries=[])
        session.add(row)
        change_stats(c, {"mood": {"sun": 2, "rain": -2}.get(weather, 0)})
        session.flush()
    return row


def collect(session, c, category, key, at=None):
    if key not in COLLECTION[category]:
        return
    token = (c.user_id, category, key)
    seen = session.info.setdefault("collection_cache", {})
    if token in seen:
        return
    row = session.scalar(
        select(Collection).where(
            Collection.user_id == c.user_id,
            Collection.type == category,
            Collection.key == key,
        )
    )
    if row is None:
        session.add(
            Collection(
                user_id=c.user_id, type=category, key=key, unlocked_at=at or clock()
            )
        )
    seen[token] = True


def profile(session, c):
    p = session.get(Progress, c.user_id)
    if p is None:
        dates = {"meet": as_local(c.created_at).date().isoformat()}
        old = session.scalar(
            select(Achievement).where(
                Achievement.user_id == c.user_id, Achievement.code == "intimacy_50"
            )
        )
        if old:
            dates["bond50"] = as_local(old.unlocked_at).date().isoformat()

        for entry in session.scalars(
            select(Diary).where(Diary.user_id == c.user_id).order_by(Diary.date)
        ):
            match = re.match(r"亲密度 (\d+)", entry.content or "")
            if match:
                for threshold in (50, 80):
                    if int(match[1]) >= threshold:
                        key = f"bond{threshold}"
                        dates[key] = min(
                            entry.date.isoformat(),
                            dates.get(key, entry.date.isoformat()),
                        )
        p = Progress(user_id=c.user_id, counts={}, milestones=dates, last_season="")
        session.add(p)
        collect(session, c, "ghost", "1", c.created_at)
        for item in session.scalars(
            select(Item).where(
                Item.user_id == c.user_id,
                Item.item_type == "outfit",
                Item.owned.is_(True),
            )
        ):
            collect(session, c, "outfit", item.name, item.created_at)
        for item in session.scalars(
            select(ShopItem).where(
                ShopItem.user_id == c.user_id, ShopItem.item_type == "food"
            )
        ):
            collect(session, c, "food", item.item_code, item.created_at)
        session.flush()
    return p


def award(session, c, code, locale):
    view = unlock_achievement(session, c, code, locale)
    if view:
        session.info.setdefault("v2_awards", []).append(view.code)


def mark(session, c, kind, key, locale="en"):
    p = profile(session, c)
    counts = dict(p.counts)
    if kind == "outing":
        collect(session, c, "encounter", key)
        award(session, c, "first_outing", locale)
    elif kind == "ghost":
        for level in range(1, min(5, int(key)) + 1):
            collect(session, c, "ghost", str(level))
        if int(key) >= 3:
            award(session, c, "ghost3", locale)
    elif kind == "cook":
        collect(session, c, "food", "homemade_" + key)
    elif kind in ("food", "outfit"):
        collect(session, c, kind, key)
    elif kind == "season":
        collect(session, c, "encounter", key)
    elif kind == "story" and key == "5":
        award(session, c, "story5", locale)
    elif kind == "work":
        day = date.fromisoformat(key)
        if counts.get("last_work") != key:
            streak = (
                counts.get("work", 0) + 1
                if counts.get("last_work") == (day - timedelta(days=1)).isoformat()
                else 1
            )
            counts.update(work=streak, last_work=key)
            if streak >= 3:
                award(session, c, "work3", locale)
    if kind in ("harvest", "cook", "photo"):
        counts[kind] = counts.get(kind, 0) + (int(key) if kind == "harvest" else 1)
        target, code = {
            "harvest": (10, "harvest10"),
            "cook": (5, "cook5"),
            "photo": (10, "photo10"),
        }[kind]
        if counts[kind] >= target:
            award(session, c, code, locale)
    if counts != p.counts:
        p.counts = counts


def remember_bond(session, c):
    p = profile(session, c)
    day = clock().date().isoformat()
    dates = dict(p.milestones)
    for threshold in (50, 80):
        if c.intimacy >= threshold:
            dates.setdefault(f"bond{threshold}", day)
    if dates != p.milestones:
        p.milestones = dates


def collection_dates(session, c):
    return {
        (group, key): unlocked_at
        for group, key, unlocked_at in session.execute(
            select(Collection.type, Collection.key, Collection.unlocked_at)
            .where(Collection.user_id == c.user_id)
        )
        if key in COLLECTION.get(group, ())
    }


def observe(session, c, locale, entries=None):
    now = clock()
    day = calendar_day(session, c, now)
    remember_bond(session, c)
    p = profile(session, c)
    for index, key in enumerate(("meet", "bond50", "bond80")):
        first = p.milestones.get(key)
        if first and key not in day.anniversaries:
            then = date.fromisoformat(first)
            if then.year < now.year and (then.month, then.day) == (now.month, now.day):
                c.coins += 50
                day.anniversaries = [*day.anniversaries, key]
                session.add(
                    Chat(
                        user_id=c.user_id,
                        role="assistant",
                        content=bundle(c.language)["anniversary"][index],
                    )
                )
                record_activity(session, c, note_key("anniversary", index))
    if c.intimacy >= 100:
        award(session, c, "bond100", locale)
    if entries is None:
        entries = collection_dates(session, c)
    if sum(group == "outfit" for group, key in entries) >= 4:
        award(session, c, "wardrobe4", locale)
    season = season_at(now)
    token = (
        f"{now.year if now.month != 1 and now.month != 2 else now.year - 1}-{season}"
    )
    return dict(
        period=period_at(now),
        keepsakes=seasonal_view(session, c, day, period_at(now)),
        season=season,
        season_token=token,
        season_new=p.last_season != token,
        weather=day.weather,
        day=now.date().isoformat(),
        anniversaries=day.anniversaries,
        collected=len(entries),
        total=TOTAL,
    )


def morning(session, c, activity):
    now = clock()
    if period_at(now) == "morning" and activity in (
        "feed",
        "pet",
        "play",
        "rest",
        "chat",
    ):
        day = calendar_day(session, c, now)
        if not day.morning_bonus:
            day.morning_bonus = True
            gain_experience(c, 5)


def entry_name(group, key, locale):
    data = bundle(locale)
    if group == "outfit":
        return OUTFITS[key].name.in_locale(locale)
    if group == "food":
        if key.startswith("homemade_"):
            return data["gardenUI"][key[9:]]
        return PRODUCTS[key].name.in_locale(locale)
    if group == "ghost":
        return data["common2"]["collection"][4].format(n=key)
    if key in SEASONS:
        return data["common2"]["seasonEvents"][6 * SEASONS.index(key)]
    return data["tripsUI"][key].split(" · ")[0]
