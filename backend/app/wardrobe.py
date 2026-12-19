"""Catalog, ownership and changing the current outfit or scene."""

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import life_records, v2progress
from .catalog import BACKGROUNDS, OUTFITS
from .db import SessionLocal
from .game import load_game, snapshot
from .game_text import say
from .i18n import RequestLocale
from .models import Item
from .quest_rules import track_quest
from .rewards import record_activity
from .schemas import (
    BackgroundView, CharacterView, EquipRequest, OutfitView, UnlockRequest, WardrobeView,
)

router = APIRouter(prefix="/api/outfits")


def owned_outfits(session: Session, user_id: int) -> set[str]:
    return set(
        session.scalars(
            select(Item.name).where(
                Item.user_id == user_id,
                Item.item_type == "outfit",
                Item.owned.is_(True),
            )
        )
    )


@router.get("")
def get_outfits(locale: RequestLocale) -> WardrobeView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        owned = owned_outfits(session, character.user_id)
        return WardrobeView(
            outfits=[
                OutfitView(
                    id=key,
                    name=spec.name.in_locale(locale),
                    description=spec.description.in_locale(locale),
                    price=spec.price,
                    level=spec.level,
                    owned=key in owned,
                )
                for key, spec in OUTFITS.items()
            ],
            backgrounds=[
                BackgroundView(
                    id=key,
                    name=name.in_locale(locale),
                    description=description.in_locale(locale),
                )
                for key, (name, description) in BACKGROUNDS.items()
            ],
        )


@router.post("/unlock")
def unlock_outfit(request: UnlockRequest, locale: RequestLocale) -> CharacterView:
    spec = OUTFITS.get(request.outfit)
    if spec is None:
        raise HTTPException(
            404,
            say(locale, "衣柜里没有这件衣服。", "That outfit isn't in the wardrobe."),
        )
    with SessionLocal.begin() as session:
        character = load_game(session)
        item = session.scalar(
            select(Item).where(
                Item.user_id == character.user_id,
                Item.item_type == "outfit",
                Item.name == request.outfit,
            )
        )
        if item is not None and item.owned:
            return snapshot(
                session,
                character,
                locale=locale,
                message=say(
                    locale,
                    "这件衣服已经在衣柜里啦。",
                    "That outfit is already in your wardrobe.",
                ),
            )
        if character.level < spec.level:
            raise HTTPException(
                409,
                say(
                    locale,
                    f"达到 Lv.{spec.level} 才能解锁这件衣服。",
                    f"Reach level {spec.level:,} to unlock this outfit.",
                ),
            )
        if character.coins < spec.price:
            raise HTTPException(
                409,
                say(
                    locale,
                    f"解锁这件衣服需要 {spec.price} 枚金币。",
                    f"You'll need {spec.price:,} coins to unlock this outfit.",
                ),
            )

        character.coins -= spec.price
        if item is None:
            session.add(
                Item(user_id=character.user_id, item_type="outfit", name=request.outfit)
            )
        else:
            item.owned = True
        v2progress.mark(session, character, "outfit", request.outfit, locale)
        life_records.participate(session, character.user_id)
        record_activity(session, character, f"解锁了「{spec.name.zh}」")
        return snapshot(
            session,
            character,
            locale=locale,
            message=say(
                locale,
                f"「{spec.name.zh}」收进衣柜啦！",
                f"{spec.name.en} is now in your wardrobe!",
            ),
        )


@router.post("/equip")
def equip(request: EquipRequest, locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        if request.outfit is not None and request.outfit not in owned_outfits(
            session, character.user_id
        ):
            raise HTTPException(
                409,
                say(
                    locale,
                    "先解锁这件衣服再穿上它吧。",
                    "Unlock this outfit before putting it on.",
                ),
            )
        if request.background is not None and request.background not in BACKGROUNDS:
            raise HTTPException(
                404,
                say(locale, "没有找到这个背景。", "That background couldn't be found."),
            )

        if request.outfit is not None and request.outfit != character.outfit:
            character.outfit = request.outfit
            life_records.participate(session, character.user_id)
            life_records.remember(session, character.user_id, "outfit", request.outfit)
            track_quest(session, character.user_id, "outfit")
            record_activity(
                session,
                character,
                f"给小胡桃换上了「{OUTFITS[request.outfit].name.zh}」",
            )
        if (
            request.background is not None
            and request.background != character.background
        ):
            character.background = request.background
            life_records.participate(session, character.user_id)
            track_quest(session, character.user_id, "background")
            record_activity(
                session,
                character,
                f"和小胡桃去了「{BACKGROUNDS[request.background][0].zh}」",
            )
        return snapshot(
            session,
            character,
            locale=locale,
            message=say(locale, "换好啦，快来看看！", "All done! Come take a look!"),
        )
