from datetime import datetime
from random import choice
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import (
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
    select,
)
from sqlalchemy.orm import Mapped, Session, mapped_column

from .db import Base, SessionLocal
from .gallery import wall_view
from .models import FlowerBox, RoomPreset
from .receipts import reserve
from .game import change_stats, finish_action, load_game, record_activity, snapshot, start_cooldown
from .game_text import say
from .i18n import Locale, RequestLocale
from .inventory import (
    FOOD_LINES,
    GIFT_LINES,
    PRODUCTS,
    ItemEffect,
    ItemType,
    Product,
    ShopItem,
    inventory_item,
)
from .life_records import LifeMemory, participate, remember
from .quest_rules import track_quest
from .schemas import CharacterView
from .v2data import bundle, note_key
from .v2progress import mark

router = APIRouter(prefix="/api", tags=["shop and room"])

RoomPosition = Literal[
    "left_floor", "right_upper", "right_floor", "left_wall", "center_floor",
    "sleeping_area", "reading_area", "tea_area",
    "silk_screen", "fish_stand", "record_corner", "aroma", "window_seat", "writing_desk", "chime_hook", "sweet_drawer"
]
MAX_PLACED_FURNITURE = 12


class RoomLayout(Base):
    __tablename__ = "room_layout"
    __table_args__ = (
        UniqueConstraint("user_id", "furniture_code", name="room_furniture_unique"),
        UniqueConstraint("user_id", "position", name="room_position_unique"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    furniture_code: Mapped[str] = mapped_column(String(32))
    position: Mapped[str] = mapped_column(String(32))
    x: Mapped[int | None]
    y: Mapped[int | None]
    flipped: Mapped[bool] = mapped_column(default=False, server_default="false")
    placed: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class ItemCode(BaseModel, extra="forbid"):
    code: str = Field(min_length=1, max_length=32)


class ShopRequest(ItemCode):
    request_id: UUID


class ShopItemView(BaseModel):
    code: str
    item_type: ItemType
    name: str
    description: str
    price: int
    owned: int
    effects: dict[ItemEffect, int]


class ShopView(BaseModel):
    items: list[ShopItemView]


class ShopActionView(BaseModel):
    character: CharacterView


class LayoutRequest(ItemCode):
    placed: bool = Field(strict=True)
    x: int | None = Field(None, ge=0, le=100, strict=True)
    y: int | None = Field(None, ge=0, le=100, strict=True)
    flipped: bool | None = Field(None, strict=True)


class Placement(BaseModel):
    # Bottom center, as percentages of the scene measured from the top left.
    position: RoomPosition = Field(exclude=True)
    x: int
    y: int
    min_x: int = 10
    max_x: int = 90
    min_y: int = 68
    max_y: int = 96


PLACEMENTS = {
    "wooden_table": Placement(position="left_floor", x=16, y=92),
    "red_lantern": Placement(position="right_upper", x=81, y=36, min_y=30, max_y=55),
    "plum_bonsai": Placement(position="right_floor", x=83, y=86),
    "bookshelf": Placement(position="left_wall", x=14, y=71),
    "rug": Placement(position="center_floor", x=50, y=96, min_x=24, max_x=76, min_y=78, max_y=99),
    "bed": Placement(position="sleeping_area", x=29, y=76, min_x=15, max_x=85, min_y=70, max_y=93),
    "chair": Placement(position="reading_area", x=58, y=78, min_y=70, max_y=93),
    "tea_table": Placement(position="tea_area", x=73, y=92, min_y=70, max_y=93),
    "plum_screen": Placement(position="silk_screen", x=23, y=71, min_x=12, max_x=88, min_y=68, max_y=92),
    "goldfish_bowl": Placement(position="fish_stand", x=79, y=74, min_x=9, max_x=91, min_y=68, max_y=94),
    "music_box": Placement(position="record_corner", x=13, y=86, min_x=9, max_x=91, min_y=68, max_y=95),
    "incense_burner": Placement(position="aroma", x=40, y=90, min_x=7, max_x=93, min_y=69, max_y=96),
    "plum_cushion": Placement(position="window_seat", x=57, y=93, min_x=8, max_x=92, min_y=68, max_y=95),
    "ink_stand": Placement(position="writing_desk", x=41, y=72, min_x=11, max_x=89, min_y=68, max_y=95),
    "wind_chime": Placement(position="chime_hook", x=50, y=28, min_x=45, max_x=55, min_y=24, max_y=34),
    "snack_cabinet": Placement(position="sweet_drawer", x=90, y=85, min_x=9, max_x=91, min_y=68, max_y=95),
}


STARTER_FURNITURE = ("bed", "chair", "tea_table")

# Ground footprint offsets in scene percentage points, mirrored in roomGeometry.ts.
FOOTPRINTS = {
    "wooden_table": (7, 4), "plum_bonsai": (4, 3), "bookshelf": (7, 3),
    "bed": (11, 5), "chair": (5, 4), "tea_table": (6, 4),
    "plum_screen": (9, 3),
    "goldfish_bowl": (5, 3),
    "music_box": (5, 3),
    "incense_burner": (4, 3),
    "plum_cushion": (5, 2),
    "ink_stand": (8, 3),
    "snack_cabinet": (6, 3),
}


def placement_conflicts(code: str, x: int, y: int, rows: dict[str, RoomLayout]) -> bool:
    if code in ("wind_chime", "red_lantern"):
        other = "wind_chime" if code == "red_lantern" else "red_lantern"
        row = rows.get(other)
        if row and row.placed:
            return abs(x - (row.x or PLACEMENTS[other].x)) < 11
    footprint = FOOTPRINTS.get(code)
    if footprint is None:
        return False
    for other_code, row in rows.items():
        other = FOOTPRINTS.get(other_code)
        if other_code == code or other is None or not row.placed:
            continue
        default = PLACEMENTS[other_code]
        other_x = row.x if row.x is not None else default.x
        other_y = row.y if row.y is not None else default.y
        if abs(x - other_x) < footprint[0] + other[0] and abs(y - other_y) < footprint[1] + other[1]:
            return True
    return False


class FurnitureView(BaseModel):
    code: str
    name: str
    position: RoomPosition
    placed: bool
    x: int
    y: int
    flipped: bool
    placement: Placement


class LayoutView(BaseModel):
    presets: list[dict] = Field(default_factory=list)
    furniture: list[FurnitureView]
    wall: dict
    bouquet: dict[str, str] | None


def find_product(code: str, locale: Locale) -> Product:
    product = PRODUCTS.get(code)
    if product is None:
        raise HTTPException(
            404, say(locale, "商店里没有这件商品。", "That item isn't in the shop.")
        )
    return product


@router.get("/shop")
def get_shop(locale: RequestLocale) -> ShopView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        ensure_starter_furniture(session, character.user_id)
        inventory = {
            item.item_code: item.owned
            for item in session.scalars(
                select(ShopItem).where(ShopItem.user_id == character.user_id)
            )
        }
        return ShopView(
            items=[
                ShopItemView(
                    code=code,
                    item_type=product.item_type,
                    name=product.name.in_locale(locale),
                    description=product.description.in_locale(locale),
                    price=product.price,
                    owned=inventory.get(code, 0),
                    effects=product.effects,
                )
                for code, product in PRODUCTS.items()
                if product.price or inventory.get(code, 0)
            ]
        )


@router.post("/shop/buy")
def buy_item(request: ShopRequest, locale: RequestLocale) -> ShopActionView:
    product = find_product(request.code, locale)
    if not product.price and request.code not in STARTER_FURNITURE:
        raise HTTPException(409, bundle(locale)["gardenUI"]["invalid"])
    with SessionLocal.begin() as session:
        character = load_game(session)
        if not reserve(session, character.user_id, request.request_id, "buy", request.code, locale):
            return ShopActionView(character=snapshot(session, character, locale=locale))
        ensure_starter_furniture(session, character.user_id)
        item = inventory_item(session, character.user_id, request.code)
        if product.item_type == "furniture" and item is not None and item.owned:
            raise HTTPException(
                409,
                say(
                    locale,
                    "这件家具已经在背包里啦。",
                    "This furniture is already in your inventory.",
                ),
            )
        if character.coins < product.price:
            raise HTTPException(
                409,
                say(
                    locale,
                    f"购买这件商品需要 {product.price:,} 枚金币。",
                    f"You'll need {product.price:,} coins for this item.",
                ),
            )
        character.coins -= product.price
        if item is None:
            session.add(
                ShopItem(
                    user_id=character.user_id,
                    item_code=request.code,
                    item_type=product.item_type,
                    owned=1,
                )
            )
        else:
            item.owned += 1
        if product.item_type == "food":
            mark(session, character, "food", request.code, locale)
        participate(session, character.user_id)
        label = product.name.in_locale(locale)
        message = say(
            locale, f"「{label}」放进背包啦。", f"{label} is in your inventory."
        )
        return ShopActionView(
            character=snapshot(session, character, locale=locale, message=message)
        )


@router.post("/shop/use")
def use_item(request: ShopRequest, locale: RequestLocale) -> ShopActionView:
    product = find_product(request.code, locale)
    if product.item_type == "ingredient":
        raise HTTPException(409, bundle(locale)["gardenUI"]["invalid"])
    if product.item_type == "furniture":
        raise HTTPException(
            409, say(locale, "请到房间里摆放家具。", "Place furniture in the room.")
        )
    with SessionLocal.begin() as session:
        character = load_game(session)
        if not reserve(session, character.user_id, request.request_id, "use", request.code, locale):
            return ShopActionView(character=snapshot(session, character, locale=locale))
        item = inventory_item(session, character.user_id, request.code)
        if item is None or not item.owned:
            raise HTTPException(
                409,
                say(
                    locale,
                    "背包里没有这件商品。",
                    "You don't have this item in your inventory.",
                ),
            )
        feeding = product.item_type == "food"
        if feeding:
            start_cooldown(character, "feed", locale)
            if request.code.startswith("homemade_"):
                track_quest(session, character.user_id, "homemade")
                recipe = request.code.removeprefix("homemade_")
                lines = bundle(locale)["homemade"][recipe]
                if recipe == "snow_plum":
                    # A three-part tale continues across saves and language changes.
                    previous = session.get(LifeMemory, (character.user_id, "food", request.code))
                    episode = (previous.count if previous else 0) % len(lines)
                    reaction = lines[episode]
                    record_activity(session, character, note_key("homemade.snow_plum", episode))
                else:
                    reaction = choice(lines)
            else:
                reaction = FOOD_LINES[request.code][
                    int(character.hunger >= 85 or character.mood < 25)
                ].in_locale(locale)
            note = f"给小胡桃喂了「{product.name.zh}」"
        else:
            reaction = GIFT_LINES[request.code].in_locale(locale)
            note = f"送给小胡桃「{product.name.zh}」"
        item.owned -= 1
        change_stats(character, dict(product.effects))
        remember(session, character.user_id, product.item_type, request.code)
        if not feeding:
            participate(session, character.user_id, "gift")
        return ShopActionView(
            character=finish_action(
                session,
                character,
                note,
                reaction,
                "first_feed" if feeding else None,
                locale=locale,
                activity="feed" if feeding else None,
            )
        )


def room_rows(session: Session, user_id: int) -> dict[str, RoomLayout]:
    return {
        row.furniture_code: row
        for row in session.scalars(
            select(RoomLayout).where(RoomLayout.user_id == user_id)
        )
    }


def starter_location(code: str, rows: dict[str, RoomLayout]) -> tuple[int, int] | None:
    if sum(entry.placed for entry in rows.values()) >= MAX_PLACED_FURNITURE:
        return None
    defaults = PLACEMENTS[code]

    def distance(point: tuple[int, int]) -> tuple[int, int, int, int]:
        x, y = point
        # Keep the piece in its intended row and give the center aisle room.
        return ((x - defaults.x) ** 2 + (2 * (y - defaults.y)) ** 2, abs(y - defaults.y), y, x)

    candidates = (
        (x, y)
        for y in range(defaults.min_y, defaults.max_y + 1)
        for x in range(defaults.min_x, defaults.max_x + 1)
        if not placement_conflicts(code, x, y, rows)
    )
    return min(candidates, key=distance, default=None)


def ensure_starter_furniture(session: Session, user_id: int) -> None:
    # The caller has already locked the player through load_game.
    rows = room_rows(session, user_id)
    for code in STARTER_FURNITURE:
        if inventory_item(session, user_id, code) is not None:
            continue
        default = PLACEMENTS[code]
        session.add(ShopItem(user_id=user_id, item_code=code, item_type="furniture", owned=1))
        if code in rows:
            continue
        location = starter_location(code, rows)
        x, y = location or (default.x, default.y)
        entry = RoomLayout(
            user_id=user_id, furniture_code=code, position=default.position,
            placed=location is not None, x=x, y=y,
        )
        session.add(entry)
        rows[code] = entry
    session.flush()


def room_view(session: Session, user_id: int, locale: Locale) -> LayoutView:
    owned = set(
        session.scalars(
            select(ShopItem.item_code).where(
                ShopItem.user_id == user_id,
                ShopItem.item_type == "furniture",
                ShopItem.owned > 0,
            )
        )
    )
    rows = room_rows(session, user_id)
    furniture = []
    for code, placement in PLACEMENTS.items():
        if code not in owned:
            continue
        row = rows.get(code)
        furniture.append(
            FurnitureView(
                code=code,
                name=PRODUCTS[code].name.in_locale(locale),
                position=placement.position,
                placed=row is not None and row.placed,
                x=row.x if row and row.x is not None else placement.x,
                y=row.y if row and row.y is not None else placement.y,
                flipped=row is not None and row.flipped,
                placement=placement,
            )
        )
    box = session.get(FlowerBox, user_id)
    bouquet = None
    if box and box.pair and any(f.placed and f.code == box.displayed_on for f in furniture):
        bouquet = {"pair": box.pair, "table": box.displayed_on}
    presets = [dict(slot=p.slot, name=p.name, revision=p.revision, count=len(p.design["pieces"]))
               for p in session.scalars(select(RoomPreset).where(RoomPreset.user_id == user_id)
                                        .order_by(RoomPreset.slot))]
    return LayoutView(furniture=furniture, wall=wall_view(session, user_id), bouquet=bouquet, presets=presets)


@router.get("/room/layout")
def get_room_layout(locale: RequestLocale) -> LayoutView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        ensure_starter_furniture(session, character.user_id)
        return room_view(session, character.user_id, locale)


@router.post("/room/layout")
def save_room_layout(request: LayoutRequest, locale: RequestLocale) -> LayoutView:
    bounds = PLACEMENTS.get(request.code)
    if bounds is None:
        raise HTTPException(
            404, say(locale, "没有这件家具。", "That furniture doesn't exist.")
        )
    with SessionLocal.begin() as session:
        character = load_game(session)
        user_id = character.user_id
        ensure_starter_furniture(session, user_id)
        item = inventory_item(session, user_id, request.code)
        if item is None or not item.owned:
            raise HTTPException(
                409,
                say(
                    locale,
                    "先去商店买下这件家具吧。",
                    "Buy this furniture from the shop first.",
                ),
            )
        rows = room_rows(session, user_id)
        row = rows.get(request.code)
        placing_new = request.placed and (row is None or not row.placed)
        if (
            placing_new
            and sum(entry.placed for entry in rows.values()) >= MAX_PLACED_FURNITURE
        ):
            raise HTTPException(409, say(locale, "房间摆满啦。", "The room is full!"))
        if row is None:
            row = RoomLayout(
                user_id=user_id, furniture_code=request.code, position=bounds.position
            )
            session.add(row)
        old_x = row.x if row.x is not None else bounds.x
        old_y = row.y if row.y is not None else bounds.y
        if request.x is not None or request.y is not None:
            if (
                request.x is None or request.y is None
                or not bounds.min_x <= request.x <= bounds.max_x
                or not bounds.min_y <= request.y <= bounds.max_y
            ):
                raise HTTPException(
                    422, say(locale, "请把家具摆在可用区域内。", "Keep this piece in its placement area.")
                )
            row.x, row.y = request.x, request.y
        next_x = row.x if row.x is not None else bounds.x
        next_y = row.y if row.y is not None else bounds.y
        if request.placed and (placing_new or (next_x, next_y) != (old_x, old_y)):
            if placement_conflicts(request.code, next_x, next_y, rows):
                # Another piece may have occupied a stored item's old spot.
                # Only auto-place from inventory, never override an explicit drag.
                free = starter_location(request.code, rows) if placing_new and request.x is None else None
                if free is None:
                    raise HTTPException(409, say(
                        locale, "这里已经有别的家具啦，换个位置吧。", "That spot overlaps another piece of furniture.",
                    ))
                row.x, row.y = free
        if not request.placed and request.code in ("wooden_table", "tea_table"):
            box = session.get(FlowerBox, user_id)
            if box and box.displayed_on == request.code:
                box.displayed_on = None
                box.revision += 1
        row.placed = request.placed
        if request.flipped is not None:
            row.flipped = request.flipped
        return room_view(session, user_id, locale)
