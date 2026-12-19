"""Room arrangements. Each action runs under the normal player write lock."""
from types import SimpleNamespace
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from sqlalchemy import select

from . import curios, game, shop
from .albumstory import apply_wall
from .db import SessionLocal
from .gallery import WallRequest
from .game_text import say
from .i18n import RequestLocale
from .models import Cabinet, FlowerBox, Photo, RoomPreset, WallGallery

router = APIRouter(prefix="/api/room", tags=["room plans"])


class PlanAction(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    action: Literal["save", "rename", "apply"]
    slot: int = Field(ge=1, le=3)
    revision: int = Field(ge=0, lt=2**31 - 1)
    name: str | None = Field(default=None, min_length=1, max_length=16)

    @field_validator("name")
    @classmethod
    def clean(cls, name):
        if name is not None and (not name.isprintable() or not name.strip()):
            raise ValueError("Invalid name")
        return name.strip() if name else None

    @model_validator(mode="after")
    def named(self):
        if (self.action == "apply") != (self.name is None):
            raise ValueError("Name missing or unexpected")
        return self


def validate_design(design, owned, photos, collection):
    """Validate relationships for both imported plans and live transactions."""
    if set(design) - {"secondary"} != {"pieces", "rail", "left", "right", "display"}:
        raise ValueError("Invalid plan")
    left, right = design["left"], design["right"]
    if (design["rail"] not in ("sides", "beam") or (left is not None and left == right)
            or any(token is not None and token not in photos for token in (left, right))):
        raise ValueError("Invalid frame")
    display, secondary = design["display"], design.get("secondary")
    if (any(key is not None and key not in collection for key in (display, secondary))
            or (secondary is not None and display == secondary)):
        raise ValueError("Invalid shelf")
    pieces = design["pieces"]
    if not isinstance(pieces, dict) or len(pieces) > shop.MAX_PLACED_FURNITURE:
        raise ValueError("Invalid plan size")
    rows = {}
    for code, position in pieces.items():
        bounds = shop.PLACEMENTS.get(code)
        if not bounds or code not in owned or type(position) is not dict or set(position) != {"x", "y", "flipped"}:
            raise ValueError("Invalid furniture")
        x, y = position["x"], position["y"]
        if (type(x) is not int or type(y) is not int or type(position["flipped"]) is not bool
                or not bounds.min_x <= x <= bounds.max_x or not bounds.min_y <= y <= bounds.max_y
                or shop.placement_conflicts(code, x, y, rows)):
            raise ValueError("Invalid placement")
        rows[code] = SimpleNamespace(x=x, y=y, placed=True)


def design_for(layout, rack):
    return {
        "pieces": {f.code: dict(x=f.x, y=f.y, flipped=f.flipped) for f in layout.furniture if f.placed},
        "rail": layout.wall["rail"],
        "left": layout.wall["left"]["token"] if layout.wall["left"] else None,
        "right": layout.wall["right"]["token"] if layout.wall["right"] else None,
        "display": rack.display if rack else None,
        "secondary": rack.secondary if rack else None,
    }


def arrange(db, uid, design, photos, rack, locale):
    wall = db.get(WallGallery, uid)
    apply_wall(db, uid, WallRequest(
        rail=design["rail"], revision=wall.revision if wall else 0,
        left=photos.get(design["left"]), right=photos.get(design["right"]),
    ), locale)
    if rack and (rack.display, rack.secondary) != (design["display"], design.get("secondary")):
        curios.check_edit(rack, game.local_date(), locale)
        rack.display = design["display"]
        rack.secondary = design.get("secondary")
        rack.edits += 1
        rack.revision += 1
    pieces = design["pieces"]
    rows = shop.room_rows(db, uid)
    for code, row in rows.items():
        row.placed = code in pieces
    for code, values in pieces.items():
        row = rows.get(code)
        if row is None:
            row = shop.RoomLayout(user_id=uid, furniture_code=code, placed=True,
                                  position=shop.PLACEMENTS[code].position)
            db.add(row)
        row.x, row.y, row.flipped = values["x"], values["y"], values["flipped"]
    box = db.get(FlowerBox, uid)
    if box and box.displayed_on and box.displayed_on not in pieces:
        box.displayed_on = None
        box.revision += 1


@router.post("/presets")
def change(body: PlanAction, locale: RequestLocale):
    with SessionLocal.begin() as db:
        player = game.load_game(db)
        uid = player.user_id
        shop.ensure_starter_furniture(db, uid)
        plan = db.get(RoomPreset, (uid, body.slot))
        if (plan.revision if plan else 0) != body.revision or (not plan and body.action != "save"):
            raise HTTPException(409, say(locale, "方案已变化，请刷新后重试。", "This plan changed. Refresh and try again."))
        if body.action != "rename":
            layout = shop.room_view(db, uid, locale)
            rack = db.get(Cabinet, uid)
            design = design_for(layout, rack) if body.action == "save" else plan.design
            tokens = [design[side] for side in ("left", "right") if design[side]]
            photos = dict(db.execute(select(Photo.token, Photo.id).where(
                Photo.user_id == uid, Photo.deleted.is_(False), Photo.token.in_(tokens)
            )).all()) if tokens else {}
            try:
                validate_design(design, {f.code for f in layout.furniture}, photos, rack.owned if rack else {})
            except (ValueError, KeyError, TypeError):
                raise HTTPException(409, say(locale, "请检查家具、挂画与展架。", "Check the furniture, frames and shelf.")) from None
            if body.action == "apply":
                arrange(db, uid, design, photos, rack, locale)
            else:
                if plan is None:
                    plan = RoomPreset(user_id=uid, slot=body.slot)
                    db.add(plan)
                plan.design = design
        if body.action != "apply":
            plan.name = body.name
            plan.revision = body.revision + 1
        db.flush()
        return {"layout": shop.room_view(db, uid, locale), "character": game.snapshot(db, player, locale=locale)}
