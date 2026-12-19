"""One shared daily event for the room bootstrap and the event API."""

from random import choice

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import v2progress
from .catalog import EVENTS
from .db import SessionLocal
from .game import finish_action, load_game, snapshot
from .game_clock import local_date
from .game_text import say
from .i18n import Locale, RequestLocale
from .models import Character, Event
from .rewards import change_stats, record_activity
from .schemas import CharacterView, EventChoiceRequest, EventOptionView, EventView

router = APIRouter(prefix="/api/events")


def today_event(session: Session, user_id: int) -> Event | None:
    return session.scalar(
        select(Event).where(Event.user_id == user_id, Event.day == local_date())
    )


def event_result(event: Event, locale: Locale) -> str | None:
    selection = EVENTS[event.event_code].choices.get(event.choice or "")
    return selection.result.in_locale(locale) if selection else event.result


@router.post("/trigger")
def trigger_event(locale: RequestLocale) -> EventView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        return event_view(session, character, locale)


def event_view(session: Session, character: Character, locale: Locale) -> EventView:
    event = today_event(session, character.user_id)
    if event is None:
        event = Event(
            user_id=character.user_id,
            event_code=choice(
                (
                    "snack",
                    "joke",
                    "lantern",
                    "season_" + v2progress.season_at(v2progress.clock()),
                )
            ),
            day=local_date(),
        )
        session.add(event)
        if event.event_code.startswith("season_"):
            v2progress.mark(
                session, character, "season", event.event_code[7:], locale
            )
        record_activity(
            session, character, f"遇到了「{EVENTS[event.event_code].title.zh}」"
        )

    spec = EVENTS[event.event_code]
    return EventView(
        event_code=event.event_code,
        title=spec.title.in_locale(locale),
        description=spec.description.in_locale(locale),
        choices=[
            EventOptionView(id=key, label=option.label.in_locale(locale))
            for key, option in spec.choices.items()
        ],
        choice=event.choice,
        result=event_result(event, locale),
    )


@router.post("/choose")
def choose_event(request: EventChoiceRequest, locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        event = today_event(session, character.user_id)
        if event is None:
            raise HTTPException(
                404,
                say(
                    locale,
                    "今天的小事件还没发生。",
                    "Today's little surprise hasn't happened yet.",
                ),
            )
        if event.choice is not None:
            if event.choice == request.choice:
                return snapshot(
                    session,
                    character,
                    locale=locale,
                    message=event_result(event, locale),
                )
            raise HTTPException(
                409,
                say(
                    locale,
                    "今天的小事件已经有结果啦。",
                    "You've already settled today's little surprise.",
                ),
            )
        option = EVENTS[event.event_code].choices.get(request.choice)
        if option is None:
            raise HTTPException(
                422,
                say(
                    locale,
                    "这个选项不属于今天的小事件。",
                    "That choice doesn't belong to today's surprise.",
                ),
            )

        event.choice = request.choice
        event.result = option.result.zh
        change_stats(character, option.changes)
        return finish_action(
            session,
            character,
            option.result.zh,
            option.result.in_locale(locale),
            locale=locale,
            activity="event",
        )
