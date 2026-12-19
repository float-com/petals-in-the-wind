"""One owned copy per curiosity. Display and travel are independent presets."""
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy.orm import Session

from . import receipts
from .db import SessionLocal
from .game_clock import local_date
from .game_text import say
from .i18n import RequestLocale
from .models import Cabinet
from .rewards import change_stats, gain_experience, unlock_achievement

router = APIRouter(prefix="/api/curios", tags=["curios"])
Curio = Literal["homa", "bell", "haw", "lamp", "fan", "broom", "paw",
                "dragon", "crimson", "jade", "bamboo", "frost", "spyglass", "watch"]
PRICES = {"homa": 88, "bell": 18, "haw": 24, "lamp": 45, "fan": 32, "broom": 54, "paw": 54,
          "dragon": 98, "crimson": 68, "jade": 95, "bamboo": 55, "frost": 70, "spyglass": 62, "watch": 76}


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["buy", "display", "secondary", "carry", "polish"]
    code: Curio | None
    revision: int = Field(strict=True, ge=0, le=2147483646)
    request_id: UUID

    @model_validator(mode="after")
    def item_required(self):
        if self.action in ("buy", "polish") and not self.code:
            raise ValueError("Missing item")
        return self


def view(session: Session, uid: int) -> dict:
    cabinet = session.get(Cabinet, uid)
    return dict(prices=PRICES, owned=cabinet.owned if cabinet else {},
                display=cabinet.display if cabinet else None, carry=cabinet.carry if cabinet else None,
                secondary=cabinet.secondary if cabinet else None, care_days=cabinet.care_days if cabinet else 0,
                polished=bool(cabinet and cabinet.polished_on == local_date()),
                revision=cabinet.revision if cabinet else 0)


@router.post("")
def change(data: Change, locale: RequestLocale):
    from .game import load_game, snapshot

    with SessionLocal.begin() as db:
        player = load_game(db)
        uid = player.user_id
        key = f"{data.action}.{data.code or '-'}.{data.revision}"
        if not receipts.reserve(db, uid, data.request_id, "curio", key, locale):
            return {"character": snapshot(db, player, locale=locale)}
        now = datetime.now(UTC)
        today = local_date(now)
        rack = db.get(Cabinet, uid)
        if not rack:
            rack = Cabinet(user_id=uid, owned={}, revision=0, edits=0, edited_on=today, care_days=0)
            db.add(rack)
        if rack.revision != data.revision:
            raise HTTPException(409, say(locale, "展架已变化，请刷新。", "The cabinet changed. Please refresh."))
        if data.action != "polish":
            check_edit(rack, today, locale)
        item = data.code
        awards = []
        if data.action == "buy":
            if item in rack.owned:
                raise HTTPException(409, say(locale, "已经收藏了。", "Already collected."))
            if player.coins < PRICES[item]:
                raise HTTPException(400, say(locale, "金币不够啦。", "Not enough coins."))
            player.coins -= PRICES[item]
            rack.owned = {**rack.owned, item: now.isoformat()}
            if len(rack.owned) in (7, 14):
                medal = "seven_curios" if len(rack.owned) == 7 else "fourteen_curios"
                if seal := unlock_achievement(db, player, medal, locale):
                    awards.append(seal)
        elif data.action == "polish":
            if item not in (rack.display, rack.secondary) or item not in rack.owned:
                raise HTTPException(409, say(locale, "先摆上展架吧。", "Display this curio first."))
            if rack.polished_on and rack.polished_on >= today:
                raise HTTPException(409, say(locale, "今天已拭过，明天再来。", "Already polished today."))
            rack.polished_on = today
            rack.care_days += 1
            change_stats(player, {"mood": 3})
            gain_experience(player, 4)
        else:
            if item and item not in rack.owned:
                raise HTTPException(403, say(locale, "请先收藏这件奇物。", "Collect this curio first."))
            other = "display" if data.action == "secondary" else "secondary"
            if data.action != "carry" and item and getattr(rack, other) == item:
                raise HTTPException(409, say(locale, "这件已经在另一侧了。", "Already on the other stand."))
            setattr(rack, data.action, item)
        if data.action != "polish":
            rack.edits += 1
        if len(rack.owned) == 14 and rack.care_days >= 7:
            if seal := unlock_achievement(db, player, "armory_master", locale):
                awards.append(seal)
        rack.revision += 1
        db.flush()
        return {"character": snapshot(db, player, locale=locale, achievements=awards)}


def check_edit(rack, today, locale):
    if rack.edited_on != today:
        rack.edited_on, rack.edits = today, 0
    if rack.edits >= 100:
        raise HTTPException(429, say(locale, "今天先让奇物歇一歇吧。", "Give the curios a rest until tomorrow."))
