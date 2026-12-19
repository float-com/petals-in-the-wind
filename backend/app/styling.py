"""Portable adornment catalogue and shared ownership checks for looks and saves."""
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select

from .catalog import BACKGROUNDS, OUTFITS
from .models import Achievement, Item, LookPreset

ACCESSORIES = ("blossom", "crown", "monocle", "goggles", "tassel", "scarf")
AURAS = ("butterflies", "moon", "petals", "cranes", "fireflies", "pixel")
PRICES = {"blossom": 36, "monocle": 42, "goggles": 54, "tassel": 32, "scarf": 38,
          "butterflies": 60, "petals": 28, "cranes": 48, "fireflies": 30, "pixel": 52}
GIFTS = {"crown": "wardrobe4", "moon": "photo10"}
LOOK_KEYS = ("outfit", "background", "accessory", "aura", "carry")


class Selection(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    outfit: str
    background: str
    accessory: str | None
    aura: str | None
    carry: str | None


class Wear(Selection):
    revision: int = Field(ge=0, lt=2**31 - 1)
    rack_revision: int = Field(ge=0, lt=2**31 - 1)


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["buy", "equip"]
    slot: Literal["accessory", "aura"]
    code: str | None
    revision: int = Field(strict=True, ge=0, lt=2**31 - 1)
    request_id: UUID | None = None

    @model_validator(mode="after")
    def check_slot(self):
        if self.code is not None and self.code not in (ACCESSORIES if self.slot == "accessory" else AURAS):
            raise ValueError("Unknown item or wrong slot")
        if self.action == "buy" and (not self.request_id or self.code not in PRICES):
            raise ValueError("Purchases require a priced item and a receipt")
        return self


def unlocked(purchases, achievements):
    return set(purchases) | {key for key, goal in GIFTS.items() if goal in achievements}


def owned(db, uid):
    bought = db.scalars(select(Item.name).where(
        Item.user_id == uid, Item.item_type == "adornment", Item.owned.is_(True)
    ))
    earned = set(db.scalars(select(Achievement.code).where(
        Achievement.user_id == uid, Achievement.code.in_(list(GIFTS.values()))
    )))
    return unlocked(bought, earned)


def wearable(accessory, aura, available):
    return ((accessory is None or accessory in ACCESSORIES and accessory in available)
            and (aura is None or aura in AURAS and aura in available))


def valid_look(look, outfits, available, cabinet):
    return (look["outfit"] in OUTFITS and look["outfit"] in outfits
            and look["background"] in BACKGROUNDS
            and wearable(look["accessory"], look["aura"], available)
            and (look["carry"] is None or look["carry"] in cabinet))


def fields(plan):
    return {key: getattr(plan, key) for key in LOOK_KEYS}


def view(db, player):
    uid = player.user_id
    plans = db.scalars(select(LookPreset).where(LookPreset.user_id == uid).order_by(LookPreset.slot))
    return dict(accessory=player.accessory, aura=player.aura, revision=player.style_revision,
                owned=sorted(owned(db, uid)), prices=PRICES, gifts=GIFTS,
                plans=[dict(slot=p.slot, revision=p.revision, name=p.name, **fields(p)) for p in plans])
