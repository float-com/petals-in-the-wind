"""Initial room snapshot under the same player lock as the legacy routes."""

from fastapi import APIRouter

from . import events, game, life, shop, titles, trips
from .db import SessionLocal
from .i18n import RequestLocale

router = APIRouter(prefix="/api/room")


@router.get("/bootstrap")
def bootstrap(locale: RequestLocale):
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        uid = character.user_id
        shop.ensure_starter_furniture(session, uid)
        event = events.event_view(session, character, locale)
        pet = trips.pet_for(session, character)
        return {
            "character": game.snapshot(session, character, locale=locale),
            "title": titles.equipped_title(session, uid),
            "layout": shop.room_view(session, uid, locale),
            "life": life.view(session, life.profile_for(session, uid, character), locale),
            "event": event,
            "ghost": trips.ghost_view(session, pet, locale),
        }
