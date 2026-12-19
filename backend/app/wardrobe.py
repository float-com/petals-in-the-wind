"""Catalog, ownership and changing the current outfit or scene."""

from fastapi import APIRouter, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import curios, life_records, receipts, styling, v2progress
from .catalog import BACKGROUNDS, OUTFITS
from .db import SessionLocal
from .game import load_game, snapshot
from .game_text import say
from .i18n import RequestLocale
from .game_clock import local_date
from .models import Cabinet, Item, LookPreset
from .room_plans import PlanAction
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
        previous = character.outfit, character.background
        dress(session, character, request, locale)
        if previous != (character.outfit, character.background):
            character.style_revision += 1
        return snapshot(
            session,
            character,
            locale=locale,
            message=say(locale, "换好啦，快来看看！", "All done! Come take a look!"),
        )


def dress(session, character, request, locale):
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


@router.post("/adorn")
def adorn(body: styling.Change, locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as db:
        player = load_game(db)
        uid = player.user_id
        code = body.code
        if body.action == "buy" and not receipts.reserve(
            db, uid, body.request_id, "adornment", f"{code}.{body.revision}", locale
        ):
            return snapshot(db, player, locale=locale)
        if body.revision != player.style_revision:
            raise HTTPException(409, say(locale, "配饰已更新，请刷新。", "Your accessories changed. Refresh to continue."))
        owned = styling.owned(db, uid)
        if body.action == "buy":
            if code in owned:
                raise HTTPException(409, say(locale, "已经收好这件了。", "You already own this item."))
            if player.coins < styling.PRICES[code]:
                raise HTTPException(409, say(locale, "金币不够啦。", "Not enough coins."))
            player.coins -= styling.PRICES[code]
            db.add(Item(user_id=uid, item_type="adornment", name=code))
        else:
            if code is not None and code not in owned:
                raise HTTPException(403, say(locale, "请先解锁这件配饰。", "Unlock this item first."))
            setattr(player, body.slot, code)
        player.style_revision += 1
        db.flush()
        return snapshot(db, player, locale=locale)


def validate_selection(db, uid, rack, look, locale):
    if not styling.valid_look(look, owned_outfits(db, uid), styling.owned(db, uid), rack.owned if rack else {}):
        raise HTTPException(409, say(locale, "请检查这套穿搭是否齐全。", "Check the items in this look."))


def wear_selection(db, player, rack, selection, locale):
    validate_selection(db, player.user_id, rack, styling.fields(selection), locale)
    if rack and rack.carry != selection.carry:
        curios.check_edit(rack, local_date(), locale)
        rack.carry = selection.carry
        rack.revision += 1
        rack.edits += 1
    dress(db, player, selection, locale)
    player.accessory, player.aura = selection.accessory, selection.aura
    player.style_revision += 1


@router.post("/wear")
def wear(body: styling.Wear, locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as db:
        player = load_game(db)
        rack = db.get(Cabinet, player.user_id)
        if body.revision != player.style_revision or body.rack_revision != (rack.revision if rack else 0):
            raise HTTPException(409, say(locale, "穿搭已更新，请刷新。", "Your look changed. Please refresh."))
        wear_selection(db, player, rack, body, locale)
        db.flush()
        return snapshot(db, player, locale=locale)


class LookAction(PlanAction):
    slot: int = Field(ge=1, le=6)
    selection: styling.Selection | None = None

    @model_validator(mode="after")
    def preview_only_on_save(self):
        if self.action != "save" and self.selection is not None:
            raise ValueError("Only a save can include a new look")
        return self


@router.post("/plans")
def change_look(body: LookAction, locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as db:
        player = load_game(db)
        uid = player.user_id
        plan = db.get(LookPreset, (uid, body.slot))
        if (plan.revision if plan else 0) != body.revision or (not plan and body.action != "save"):
            raise HTTPException(409, say(locale, "穿搭已变，请刷新后重试。", "This look changed. Please refresh."))
        if body.action != "rename":
            rack = db.get(Cabinet, uid)
            if body.action == "apply":
                wear_selection(db, player, rack, plan, locale)
            else:
                look = styling.fields(body.selection) if body.selection else dict(
                    outfit=player.outfit, background=player.background, accessory=player.accessory,
                    aura=player.aura, carry=rack.carry if rack else None,
                )
                validate_selection(db, uid, rack, look, locale)
                if not plan:
                    plan = LookPreset(user_id=uid, slot=body.slot)
                    db.add(plan)
                for key, value in look.items():
                    setattr(plan, key, value)
        if body.action != "apply":
            plan.name = body.name
            plan.revision = body.revision + 1
        db.flush()
        return snapshot(db, player, locale=locale)
