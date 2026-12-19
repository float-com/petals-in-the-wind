from datetime import UTC, datetime, timedelta
from math import ceil
from random import randrange
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select

from . import secret_awards
from . import game
from .cooking import active_cooking, receive
from .db import SessionLocal
from .i18n import RequestLocale
from .inventory import ShopItem, inventory_item
from .game_clock import as_local
from .life_records import participate, remember, utc
from .models import Cooking, FlowerBox, GardenPlot, WorkOrder
from .quest_rules import track_quest
from .v2data import bundle, note_key
from .shop import RoomLayout
from .v2progress import Collection, mark

router = APIRouter(prefix="/api", tags=["garden, kitchen and work"])
RECIPES = {
    "plum_cake": {"plum": 2, "sugar": 1},
    "plum_tea": {"plum": 1, "water": 1},
    "tanghulu": {"hawthorn": 2, "sugar": 1},
    "snow_plum": {"plum": 3, "sugar": 1, "hawthorn": 1},
}
SHIFTS = {"welcome": (30, 40), "books": (15, 25), "patrol": (45, 60)}
STEP = timedelta(hours=4)
WATER_SECONDS = 3600
RARE_CHANCES = (0, 20, 45, 80)
RARE_LIMIT = 3
TABLES = ("tea_table", "wooden_table")


def fail(locale, key):
    raise HTTPException(409, bundle(locale)["gardenUI"][key])


def spend(session, uid, code, count, locale):
    item = inventory_item(session, uid, code)
    if not item or item.owned < count:
        fail(locale, "missing")
    item.owned -= count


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
    elapsed = max(timedelta(), now - utc(row.planted_at))
    if elapsed >= 6 * STEP:
        return {"stage": "dry", "seconds": 0, "plant_id": row.id}
    # Water advances growth, never the original 24-hour wilting deadline.
    age = elapsed + timedelta(seconds=row.growth_seconds)
    stage = min(age // STEP, 3)
    remaining = 6 * STEP - elapsed if stage == 3 else (stage + 1) * STEP - age
    return {
        "stage": ("seed", "sprout", "bud", "ripe")[stage],
        "step": stage,
        "plant_id": row.id,
        "watered": bool(row.watered_steps & (1 << stage)),
        "chance": rare_chance(row),
        "seconds": ceil(remaining.total_seconds()),
    }


def rare_chance(row):
    return RARE_CHANCES[(row.watered_steps & 7).bit_count()]


def flower_box(session, uid):
    box = session.get(FlowerBox, uid)
    if box is None:
        box = FlowerBox(user_id=uid)
        session.add(box)
        session.flush()
    return box


def available_tables(session, uid):
    return list(session.scalars(
        select(RoomLayout.furniture_code).join(ShopItem, (ShopItem.user_id == RoomLayout.user_id)
                                                & (ShopItem.item_code == RoomLayout.furniture_code))
        .where(RoomLayout.user_id == uid, RoomLayout.furniture_code.in_(TABLES),
               RoomLayout.placed.is_(True), ShopItem.owned > 0, ShopItem.item_type == "furniture")
        .order_by(RoomLayout.furniture_code)
    ))


def florist_view(session, uid, day):
    box = session.get(FlowerBox, uid)
    dates = session.execute(
        select(Collection.key, Collection.unlocked_at).where(
            Collection.user_id == uid, Collection.type == "bouquet"
        )
    )
    return {
        "snow": box.snow if box else 0, "ink": box.ink if box else 0,
        "revision": box.revision if box else 0, "pair": box.pair if box else None,
        "displayed_on": box.displayed_on if box else None,
        "gifted": bool(box and box.gift_day == day),
        "found": box.rare_count if box and box.rare_day == day else 0,
        "limit": RARE_LIMIT, "chances": RARE_CHANCES[1:],
        "tables": available_tables(session, uid),
        "keepsakes": {name: as_local(at).date() for name, at in dates},
    }


def award_rare(session, row, now):
    chance = rare_chance(row)
    if not chance:
        return
    day = game.local_date(now)
    box = flower_box(session, row.user_id)
    if box.rare_day != day:
        box.rare_day, box.rare_count = day, 0
    if box.rare_count >= RARE_LIMIT or randrange(100) >= chance:
        return
    row.rare = "snow" if randrange(4) else "ink"
    if row.rare == "snow":
        box.snow += 1
    else:
        box.ink += 1
    box.rare_count += 1
    box.revision += 1


def last_recipe_id(session, uid):
    return session.scalar(select(func.max(Cooking.id)).where(Cooking.user_id == uid)) or 0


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
            "florist": florist_view(session, c.user_id, game.local_date(now)),
            "recipes": RECIPES,
            "last_recipe_id": last_recipe_id(session, c.user_id),
            "cooking": {
                "recipe": job.recipe,
                "seconds": max(0, (utc(job.ends_at) - now).total_seconds()),
            }
            if job
            else None,
            "character": game.snapshot(session, c, locale=locale),
        }


class PlotRequest(BaseModel):
    plot: int = Field(ge=1, le=3, strict=True)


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


class WaterRequest(PlotRequest):
    plant_id: int = Field(gt=0, le=2**31 - 1, strict=True)
    step: int = Field(ge=0, le=2, strict=True)


@router.post("/garden/water")
def water(body: WaterRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        row = growing(session, c.user_id).get(body.plot)
        now = datetime.now(UTC)
        state = stage_info(row, now)
        # Bind the request to both the crop and the stage that the player saw.
        if not row or body.plant_id != row.id or state.get("step") != body.step:
            fail(locale, "stalePlot")
        if state["watered"]:
            fail(locale, "alreadyWatered")
        saved = min(state["seconds"], WATER_SECONDS)
        row.watered_steps |= 1 << body.step
        row.growth_seconds += saved
        participate(session, c.user_id, at=now)
        game.record_activity(session, c, note_key("gardenUI.waterNote"))
        return {
            "seconds_saved": saved,
            "plot": stage_info(row, now),
            "character": game.snapshot(
                session, c, locale=locale, message=bundle(locale)["gardenUI"]["watered"]
            ),
        }


class HarvestRequest(PlotRequest):
    plant_id: int = Field(gt=0, le=2**31 - 1, strict=True)


@router.post("/garden/harvest")
def harvest(body: HarvestRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        row = growing(session, c.user_id).get(body.plot)
        now = datetime.now(UTC)
        if not row or row.id != body.plant_id:
            fail(locale, "stalePlot")
        stage = stage_info(row, now)["stage"]
        if stage not in ("ripe", "dry"):
            fail(locale, "early")
        row.quantity = 3 if stage == "ripe" else 1
        row.harvested_at = now
        participate(session, c.user_id, at=now)
        receive(session, c.user_id, "plum", row.quantity)
        if stage == "ripe":
            award_rare(session, row, now)
        track_quest(session, c.user_id, "harvest")
        mark(session, c, "harvest", str(row.quantity), locale)
        message = f"{bundle(locale)['gardenUI']['collected']} +{row.quantity}"
        if row.rare:
            message += f" · {bundle(locale)['gardenUI'][row.rare]} +1"
        return {
            "rare": row.rare,
            "quantity": row.quantity,
            "character": game.snapshot(session, c, locale=locale, message=message),
        }


class FlowerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=0, le=2**31 - 1, strict=True)


class Tie(FlowerRequest):
    action: Literal["tie"]
    pair: Literal["red_snow", "red_ink", "snow_ink"]


class Place(FlowerRequest):
    action: Literal["place"]
    table: Literal["tea_table", "wooden_table"]


class UseBouquet(FlowerRequest):
    action: Literal["store", "gift"]


BouquetRequest = Annotated[Tie | Place | UseBouquet, Field(discriminator="action")]


@router.post("/garden/bouquet")
def bouquet(body: BouquetRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        uid = c.user_id
        box = flower_box(session, uid)
        if body.revision != box.revision:
            fail(locale, "staleBox")
        text = bundle(locale)["gardenUI"]
        now = datetime.now(UTC)
        day = game.local_date(now)
        if body.action == "tie":
            if box.pair:
                fail(locale, "boxFull")
            colors = body.pair.split("_")
            if ("snow" in colors and not box.snow) or ("ink" in colors and not box.ink):
                fail(locale, "missing")
            if "red" in colors:
                spend(session, uid, "plum", 1, locale)
            box.snow -= int("snow" in colors)
            box.ink -= int("ink" in colors)
            box.pair = body.pair
            message = text["tied"] + " · " + text[box.pair]
        elif not box.pair:
            fail(locale, "emptyBox")
        elif body.action == "place":
            if body.table not in available_tables(session, uid):
                fail(locale, "missingTable")
            box.displayed_on = body.table
            message = text["placed"]
        elif body.action == "store":
            box.displayed_on = None
            message = text["stored"]
        else:
            if box.gift_day == day:
                fail(locale, "gifted")
            pair = box.pair
            box.pair, box.displayed_on, box.gift_day = None, None, day
            if not session.scalar(select(Collection.id).where(
                Collection.user_id == uid, Collection.type == "bouquet", Collection.key == pair
            )):
                session.add(Collection(user_id=uid, type="bouquet", key=pair, unlocked_at=now))
            remember(session, uid, "gift", pair, now)
            secret_awards.flowers(session, c, locale)
            participate(session, uid, "gift", now)
            game.change_stats(c, {"mood": 5, "intimacy": 3})
            message = text["line_" + pair]
        box.revision += 1
        if body.action == "gift":
            state = game.finish_action(session, c, note_key("gardenUI.note_" + pair), message, locale=locale)
        else:
            state = game.snapshot(session, c, locale=locale, message=message)
        return {"character": state, "florist": florist_view(session, uid, day)}


class CookRequest(BaseModel):
    recipe: str
    after_id: int = Field(ge=0, le=2**31 - 1, strict=True)


@router.post("/kitchen/cook")
def cook(body: CookRequest, locale: RequestLocale):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        if body.recipe not in RECIPES:
            fail(locale, "invalid")
        if active_cooking(session, c.user_id):
            fail(locale, "cooking")
        if body.after_id != last_recipe_id(session, c.user_id):
            fail(locale, "staleCook")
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


class ClaimRequest(BaseModel, extra="forbid"):
    id: int = Field(gt=0, le=2**31 - 1, strict=True)


@router.post("/work/claim")
def claim(locale: RequestLocale, body: ClaimRequest):
    with SessionLocal.begin() as session:
        c = game.load_game(session)
        order = work_order(session, c.user_id)
        if (
            not order
            or order.claimed
            or order.id != body.id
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
