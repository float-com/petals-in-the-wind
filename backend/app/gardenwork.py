from datetime import UTC, date, datetime, timedelta
from math import ceil
from random import randrange

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, UniqueConstraint, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from . import game
from .db import Base, SessionLocal
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import Character
from .quests import track_quest
from .shop import ShopItem, inventory_item
from .v2data import bundle, note_key

router = APIRouter(prefix="/api", tags=["garden, kitchen and work"])
RECIPES = {
    "plum_cake": {"plum": 2, "sugar": 1},
    "plum_tea": {"plum": 1, "water": 1},
    "tanghulu": {"hawthorn": 2, "sugar": 1},
}
SHIFTS = {"welcome": (30, 40), "books": (15, 25), "patrol": (45, 60)}
STEP = timedelta(hours=4)


class GardenPlot(Base):
    __tablename__ = "garden_plots"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    plot: Mapped[int]
    planted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    harvested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    quantity: Mapped[int] = mapped_column(default=0)


class Cooking(Base):
    __tablename__ = "kitchen_recipes"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    recipe: Mapped[str]
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    finished: Mapped[bool] = mapped_column(default=False)


class WorkOrder(Base):
    __tablename__ = "work_orders"
    __table_args__ = (UniqueConstraint("user_id", "day", name="one_order_daily"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    day: Mapped[date]
    type: Mapped[str]
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    claimed: Mapped[bool] = mapped_column(default=False)
    reward_coins: Mapped[int]
    line: Mapped[int | None]


def utc(value):
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def fail(locale, key):
    raise HTTPException(409, bundle(locale)["gardenUI"][key])


def spend(session, uid, code, count, locale):
    item = inventory_item(session, uid, code)
    if not item or item.owned < count:
        fail(locale, "missing")
    item.owned -= count


def receive(session, uid, code, count):
    item = inventory_item(session, uid, code)
    if item:
        item.owned += count
    else:
        session.add(
            ShopItem(
                user_id=uid,
                item_type="ingredient" if code == "plum" else "food",
                item_code=code,
                owned=count,
            )
        )


def active_cooking(session, uid):
    return session.scalar(
        select(Cooking).where(Cooking.user_id == uid, ~Cooking.finished)
    )


def settle_cooking(session: Session, character: Character, now: datetime):
    from .v2progress import mark

    job = active_cooking(session, character.user_id)
    if job and utc(job.ends_at) <= now:
        job.finished = True
        receive(session, character.user_id, "homemade_" + job.recipe, 1)
        track_quest(
            session, character.user_id, "cook", day=game.local_date(utc(job.ends_at))
        )
        mark(session, character, "cook", job.recipe, "en")
        remember(session, character.user_id, "cook", job.recipe, utc(job.ends_at))


def growing(session, uid):
    return {
        row.plot: row
        for row in session.scalars(
            select(GardenPlot).where(
                GardenPlot.user_id == uid, GardenPlot.harvested_at.is_(None)
            )
        )
    }


def stage_info(row, now):
    if not row:
        return {"stage": "empty", "seconds": 0}
    age = max(timedelta(), now - utc(row.planted_at))
    if age >= 6 * STEP:
        return {"stage": "dry", "seconds": 0}
    stage = min(age // STEP, 3)
    until = 6 if stage == 3 else stage + 1
    return {
        "stage": ("seed", "sprout", "bud", "ripe")[stage],
        "step": stage,
        "seconds": ceil((until * STEP - age).total_seconds()),
    }


@router.get("/garden/status")
def garden_status(locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        plots = growing(session, c.user_id)
        job = active_cooking(session, c.user_id)
        now = datetime.now(UTC)
        bag = {
            item.item_code: item.owned
            for item in session.scalars(
                select(ShopItem).where(ShopItem.user_id == c.user_id)
            )
        }
        return {
            "plots": [stage_info(plots.get(i), now) for i in range(1, 4)],
            "bag": bag,
            "recipes": RECIPES,
            "cooking": {
                "recipe": job.recipe,
                "seconds": max(0, (utc(job.ends_at) - now).total_seconds()),
            }
            if job
            else None,
            "character": game.snapshot(session, c, locale=locale),
        }


class PlotRequest(BaseModel):
    plot: int = Field(ge=1, le=3)


@router.post("/garden/plant")
def plant(body: PlotRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        if body.plot in growing(session, c.user_id):
            fail(locale, "inUse")
        spend(session, c.user_id, "seed", 1, locale)
        session.add(
            GardenPlot(user_id=c.user_id, plot=body.plot, planted_at=datetime.now(UTC))
        )
        track_quest(session, c.user_id, "plant")
        participate(session, c.user_id)
        return {"character": game.snapshot(session, c, locale=locale)}


@router.post("/garden/harvest")
def harvest(body: PlotRequest, locale: RequestLocale):
    from .v2progress import mark

    with SessionLocal.begin() as session:
        c = game.load_game(session)
        row = growing(session, c.user_id).get(body.plot)
        now = datetime.now(UTC)
        stage = stage_info(row, now)["stage"]
        if stage not in ("ripe", "dry"):
            fail(locale, "early")
        row.quantity = 3 if stage == "ripe" else 1
        row.harvested_at = now
        participate(session, c.user_id, at=now)
        receive(session, c.user_id, "plum", row.quantity)
        track_quest(session, c.user_id, "harvest")
        mark(session, c, "harvest", str(row.quantity), locale)
        message = f"{bundle(locale)['gardenUI']['collected']} +{row.quantity}"
        return {
            "quantity": row.quantity,
            "character": game.snapshot(session, c, locale=locale, message=message),
        }


class CookRequest(BaseModel):
    recipe: str


@router.post("/kitchen/cook")
def cook(body: CookRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        if body.recipe not in RECIPES:
            fail(locale, "invalid")
        if active_cooking(session, c.user_id):
            fail(locale, "cooking")
        for code, count in RECIPES[body.recipe].items():
            spend(session, c.user_id, code, count, locale)
        ends_at = datetime.now(UTC) + timedelta(seconds=10)
        session.add(Cooking(user_id=c.user_id, recipe=body.recipe, ends_at=ends_at))
        participate(session, c.user_id, "cook")
        return {
            "ends_at": ends_at,
            "character": game.snapshot(session, c, locale=locale),
        }


def work_order(session, uid):
    return session.scalar(
        select(WorkOrder)
        .where(
            WorkOrder.user_id == uid,
            ((WorkOrder.day == game.local_date()) | (~WorkOrder.claimed)),
        )
        .order_by(WorkOrder.id.desc())
    )


@router.get("/work/today")
def today(locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        order = work_order(session, c.user_id)
        if order is None:
            return {"order": None}
        return {
            "order": {
                "id": order.id,
                "type": order.type,
                "claimed": order.claimed,
                "seconds": max(
                    0, ceil((utc(order.ends_at) - datetime.now(UTC)).total_seconds())
                ),
                "started_at": utc(order.started_at),
                "ends_at": utc(order.ends_at),
                "message": bundle(locale)["work"][order.type][order.line]
                if order.claimed
                else None,
            }
        }


class StartRequest(BaseModel):
    type: str


@router.post("/work/start")
def start(body: StartRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        if body.type not in SHIFTS:
            fail(locale, "invalid")
        if work_order(session, c.user_id):
            fail(locale, "unavailable")
        minutes, coins = SHIFTS[body.type]
        now = datetime.now(UTC)
        order = WorkOrder(
            user_id=c.user_id,
            day=game.local_date(now),
            type=body.type,
            started_at=now,
            ends_at=now + timedelta(minutes=minutes),
            reward_coins=coins,
        )
        session.add(order)
        participate(session, c.user_id, at=now)
        session.flush()
        return {
            "id": order.id,
            "ends_at": order.ends_at,
            "character": game.snapshot(session, c, locale=locale),
        }


class ClaimRequest(BaseModel):
    id: int | None = None


@router.post("/work/claim")
def claim(locale: RequestLocale, body: ClaimRequest | None = None):
    from .v2progress import mark

    with SessionLocal.begin() as session:
        c = game.load_game(session)
        order = work_order(session, c.user_id)
        if (
            not order
            or order.claimed
            or (body and body.id is not None and order.id != body.id)
        ):
            fail(locale, "invalid")
        if datetime.now(UTC) < utc(order.ends_at):
            fail(locale, "early")
        order.claimed = True
        c.coins += order.reward_coins
        if order.type == "books":
            game.gain_experience(c, 10)
        elif order.type == "welcome":
            game.change_stats(c, {"intimacy": 3})
        else:
            game.change_stats(c, {"energy": -10})
        lines = bundle(locale)["work"][order.type]
        order.line = randrange(len(lines))
        mark(session, c, "work", order.day.isoformat(), locale)
        state = game.finish_action(
            session,
            c,
            note_key("work." + order.type, order.line),
            lines[order.line],
            locale=locale,
            activity="work",
        )
        return {"reward_coins": order.reward_coins, "character": state}
