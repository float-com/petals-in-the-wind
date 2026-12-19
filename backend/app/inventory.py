"""Product catalog and stock access without HTTP dependencies."""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal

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
from .db import Base
from .v2data import bundle

ItemType = Literal["food", "gift", "furniture", "ingredient"]
ItemEffect = Literal["hunger", "mood", "intimacy"]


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
    "plum_screen": Product(
        "furniture", Text("绘梅折屏", "Winter Plum Screen"),
        Text("把梅枝折进绢面，留一角安静给你。", "A painted silk screen for a quiet corner."), 95,
    ),
    "goldfish_bowl": Product(
        "furniture", Text("青瓷金鱼缸", "Celadon Goldfish Bowl"),
        Text("釉色如水，和阿飘一起数小鱼。", "Count the darting goldfish with Wisp."), 65,
    ),
    "music_box": Product(
        "furniture", Text("弦韵八音盒", "Plum Gramophone"),
        Text("轻触唱盘，听一段小调。", "Touch the turntable to hear a melody."), 80,
    ),
    "incense_burner": Product(
        "furniture", Text("紫砂薰香炉", "Clay Incense Burner"),
        Text("留意青烟在铜盖上打的结。", "Watch incense curl through the bronze lid."), 45,
    ),
    "plum_cushion": Product(
        "furniture", Text("梅花织锦蒲团", "Plum Brocade Cushion"),
        Text("坐一会儿，听雨敲在窗格上。", "A soft seat for listening to the rain."), 36,
    ),
    "ink_stand": Product(
        "furniture", Text("笔墨书画案", "Calligraphy Desk"),
        Text("宣纸铺好，陪她写一行诗。", "Brushes, ink and paper for a shared verse."), 85,
    ),
    "wind_chime": Product(
        "furniture", Text("檐下铜风铃", "Bronze Wind Chime"),
        Text("檐下吹过的风，都有自己的音调。", "Every breeze leaves a different note."), 48,
    ),
    "snack_cabinet": Product(
        "furniture", Text("点心多宝匣", "Sweetshop Cabinet"),
        Text("梅花糕和糖葫芦排排坐，谁会先来偷看？", "Plum cakes and candied fruit, just out of reach."), 90,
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
    "snow_plum": {"hunger": 18, "mood": 10},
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


def inventory_item(session: Session, user_id: int, code: str) -> ShopItem | None:
    return session.scalar(
        select(ShopItem).where(ShopItem.user_id == user_id, ShopItem.item_code == code)
    )
