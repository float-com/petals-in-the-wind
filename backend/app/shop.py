from dataclasses import dataclass, field
from datetime import datetime
from random import choice
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
    select,
)
from sqlalchemy.orm import Mapped, Session, mapped_column

from .catalog import LocalizedText as Text
from .db import Base, SessionLocal
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_records import participate, remember
from .schemas import CharacterView
from .v2data import bundle

router = APIRouter(prefix="/api", tags=["shop and room"])

ItemType = Literal["food", "gift", "furniture", "ingredient"]
ItemEffect = Literal["hunger", "mood", "intimacy"]
RoomPosition = Literal[
    "left_floor", "right_upper", "right_floor", "left_wall", "center_floor",
    "sleeping_area", "reading_area", "tea_area"
]
MAX_PLACED_FURNITURE = 8


class ShopItem(Base):
    __tablename__ = "shop_items"
    __table_args__ = (
        UniqueConstraint("user_id", "item_code", name="shop_item_unique"),
        CheckConstraint(
            "item_type IN ('food', 'gift', 'furniture', 'ingredient')",
            name="shop_item_type",
        ),
        CheckConstraint(
            "owned >= 0 AND (item_type <> 'furniture' OR owned <= 1)",
            name="shop_item_owned_range",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    item_type: Mapped[str] = mapped_column(String(16))
    item_code: Mapped[str] = mapped_column(String(32))
    owned: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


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


@dataclass(frozen=True)
class Product:
    item_type: ItemType
    name: Text
    description: Text
    price: int
    effects: dict[ItemEffect, int] = field(default_factory=dict)


PRODUCTS = {
    "plum_cake": Product(
        "food",
        Text("梅花糕", "Plum Blossom Cake"),
        Text(
            "软糯的花形小糕，吃了增加 15 点饱食度。",
            "A soft flower-shaped cake. Restores 15 fullness.",
        ),
        30,
        {"hunger": 15},
    ),
    "tanghulu": Product(
        "food",
        Text("糖葫芦", "Tanghulu"),
        Text(
            "脆糖壳裹着酸甜山楂，增加 10 点饱食度和 5 点心情。",
            "Tart hawthorns in a crunchy sugar shell. Restores 10 fullness and adds 5 mood.",
        ),
        40,
        {"hunger": 10, "mood": 5},
    ),
    "milk_tea": Product(
        "food",
        Text("奶茶", "Milk Tea"),
        Text(
            "可以摇出气泡的甜奶茶，增加 5 点饱食度和 10 点心情。",
            "Sweet milk tea with bubbles if you shake it. Restores 5 fullness and adds 10 mood.",
        ),
        50,
        {"hunger": 5, "mood": 10},
    ),
    "plum_hairpin": Product(
        "gift",
        Text("梅花发卡", "Plum Blossom Hairpin"),
        Text(
            "一朵能戴在头发上的梅花，送出后增加 10 点亲密度。",
            "A little blossom she can wear in her hair. Adds 10 bond when gifted.",
        ),
        80,
        {"intimacy": 10},
    ),
    "ghost_plush": Product(
        "gift",
        Text("小幽灵玩偶", "Little Ghost Plush"),
        Text(
            "抱起来软乎乎的幽灵，送出后增加 15 点亲密度。",
            "A soft ghost to hug. Adds 15 bond when gifted.",
        ),
        120,
        {"intimacy": 15},
    ),
    "parlor_lantern": Product(
        "gift",
        Text("往生堂灯笼", "Wangsheng Parlor Lantern"),
        Text(
            "一盏暖暖的小灯，送出后增加 10 点心情和 5 点亲密度。",
            "A little lantern with a warm glow. Adds 10 mood and 5 bond when gifted.",
        ),
        100,
        {"mood": 10, "intimacy": 5},
    ),
    "wooden_table": Product(
        "furniture",
        Text("木桌", "Wooden Table"),
        Text(
            "正好放一盘点心的小木桌。点一下，看看谁来喝茶。",
            "A little table for snacks. Tap to take a tea break.",
        ),
        60,
    ),
    "red_lantern": Product(
        "furniture",
        Text("红灯笼", "Red Lantern"),
        Text(
            "暖融融的红纸灯笼，点一下就亮起来。",
            "Tap the red paper lantern for a warm glow.",
        ),
        80,
    ),
    "plum_bonsai": Product(
        "furniture",
        Text("梅花盆栽", "Potted Plum Blossom"),
        Text(
            "一盆初开的梅花，轻轻一碰就落下几片花瓣。",
            "Brush the little plum tree to send petals drifting.",
        ),
        50,
    ),
    "bookshelf": Product(
        "furniture",
        Text("小书架", "Little Bookshelf"),
        Text(
            "摆满诗集的小书架，点一下让小胡桃念两句。",
            "Tap this shelf of poetry for a rhyme from Little Hu Tao.",
        ),
        100,
    ),
    "rug": Product(
        "furniture",
        Text("地毯", "Rug"),
        Text(
            "踩起来软软的，最适合小憩。", "A soft rug for a little nap."
        ),
        70,
    ),
    "bed": Product(
        "furniture", Text("梅纹小床", "Plum Quilt Bed"),
        Text("盖好梅花被，听一会儿风。", "Tuck in under the plum quilt and listen to the wind."), 0,
    ),
    "chair": Product(
        "furniture", Text("软垫椅", "Cushioned Chair"),
        Text("适合坐下来慢慢翻几页书。", "A cushioned seat for reading a few pages."), 0,
    ),
    "tea_table": Product(
        "furniture", Text("圆茶几", "Round Tea Table"),
        Text("摆着两只茶杯，阿飘也有份。", "Two cups are ready, even when the guest is Wisp."), 0,
    ),
}


def supply_text(key: str) -> Text:
    return Text(bundle("zh")["gardenUI"][key], bundle("en")["gardenUI"][key])


for code, price in {"seed": 20, "sugar": 5, "water": 3, "hawthorn": 5}.items():
    PRODUCTS[code] = Product(
        "ingredient", supply_text(code), supply_text(code + "Info"), price
    )

for recipe, effects in {
    "plum_cake": {"hunger": 15},
    "plum_tea": {"mood": 12},
    "tanghulu": {"hunger": 10, "mood": 5},
}.items():
    PRODUCTS["homemade_" + recipe] = Product(
        "food", supply_text(recipe), supply_text(recipe + "Info"), 0, effects
    )


FOOD_LINES = {
    "plum_cake": (
        Text(
            "我最喜欢边上那朵小梅花！嗯……已经被我吃掉了。",
            "The little blossom on the edge is my favorite! Oh… I just ate it.",
        ),
        Text(
            "梅花糕闻着很香。可是肚子已经坐满啦，下一块我想留着慢慢吃。",
            "Plum cake smells lovely. I'm all out of room, though, so I'd like to save the next piece.",
        ),
    ),
    "tanghulu": (
        Text(
            "咔嚓！你听，糖葫芦还会帮我给冷笑话配音呢。",
            "Crunch! Hear that? My tanghulu does its own sound effects for my terrible jokes.",
        ),
        Text(
            "嘶，这颗山楂酸得我眼睛都闭起来了。下次挑颗甜一点的给我嘛。",
            "Oof, that hawthorn was so sour I shut both eyes. Pick me a sweeter one next time?",
        ),
    ),
    "milk_tea": (
        Text(
            "这一口我数到三颗珍珠！第四颗肯定是在杯底和小幽灵躲猫猫。",
            "Three pearls in that sip! The fourth must be hiding at the bottom with my ghost.",
        ),
        Text(
            "这杯有点甜过头啦。下回少放糖，我就能尝出茶是什么味道了。",
            "A little too sweet for me. Less sugar next time so I can taste the tea?",
        ),
    ),
}

GIFT_LINES = {
    "plum_hairpin": Text(
        "你帮我别好发卡了吗？快看，我一摇头，春天就跟着晃！",
        "Is the hairpin on straight? Look, now spring wiggles whenever I shake my head!",
    ),
    "ghost_plush": Text(
        "小幽灵有同伴啦！喂，你可别装成玩偶偷懒，我认得出哪一个在眨眼。",
        "My ghost has a friend! Hey, don't pretend to be the plush to get out of chores. I know which one blinks.",
    ),
    "parlor_lantern": Text(
        "我把这盏灯笼挂在门口。下次你晚归，远远看见它就知道我在等你啦。",
        "I'll hang this lantern by the front door. Come home late and you'll see from down the street that I'm waiting for you.",
    ),
}


class ShopRequest(BaseModel):
    code: str = Field(min_length=1, max_length=32)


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


class LayoutRequest(ShopRequest):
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
}


STARTER_FURNITURE = ("bed", "chair", "tea_table")

# Ground footprint offsets in scene percentage points, mirrored in roomGeometry.ts.
FOOTPRINTS = {
    "wooden_table": (7, 4), "plum_bonsai": (4, 3), "bookshelf": (7, 3),
    "bed": (11, 5), "chair": (5, 4), "tea_table": (6, 4),
}


def placement_conflicts(code: str, x: int, y: int, rows: dict[str, RoomLayout]) -> bool:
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
    furniture: list[FurnitureView]


def find_product(code: str, locale: Locale) -> Product:
    product = PRODUCTS.get(code)
    if product is None:
        raise HTTPException(
            404, say(locale, "商店里没有这件商品。", "That item isn't in the shop.")
        )
    return product


def inventory_item(session: Session, user_id: int, code: str) -> ShopItem | None:
    return session.scalar(
        select(ShopItem).where(ShopItem.user_id == user_id, ShopItem.item_code == code)
    )


@router.get("/shop")
def get_shop(locale: RequestLocale) -> ShopView:
    from .game import load_game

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
    from .game import load_game, snapshot

    product = find_product(request.code, locale)
    if not product.price and request.code not in STARTER_FURNITURE:
        raise HTTPException(409, bundle(locale)["gardenUI"]["invalid"])
    with SessionLocal.begin() as session:
        character = load_game(session)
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
            from .v2progress import mark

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
    from .game import change_stats, finish_action, load_game, start_cooldown

    product = find_product(request.code, locale)
    if product.item_type == "ingredient":
        raise HTTPException(409, bundle(locale)["gardenUI"]["invalid"])
    if product.item_type == "furniture":
        raise HTTPException(
            409, say(locale, "请到房间里摆放家具。", "Place furniture in the room.")
        )
    with SessionLocal.begin() as session:
        character = load_game(session)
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
                from .quests import track_quest

                track_quest(session, character.user_id, "homemade")
                recipe = request.code.removeprefix("homemade_")
                reaction = choice(bundle(locale)["homemade"][recipe])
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
    return LayoutView(furniture=furniture)


@router.get("/room/layout")
def get_room_layout(locale: RequestLocale) -> LayoutView:
    from .game import load_game

    with SessionLocal.begin() as session:
        character = load_game(session)
        ensure_starter_furniture(session, character.user_id)
        return room_view(session, character.user_id, locale)


@router.post("/room/layout")
def save_room_layout(request: LayoutRequest, locale: RequestLocale) -> LayoutView:
    from .game import load_game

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
        row.placed = request.placed
        if request.flipped is not None:
            row.flipped = request.flipped
        return room_view(session, user_id, locale)
