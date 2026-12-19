from datetime import UTC, datetime, time, timedelta
from math import ceil
from random import choice

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from . import styling, curios, life_records, secret_awards, v2progress
from .auth import LOCAL_USERNAME, invite_required, request_identity, valid_session
from .catalog import ACHIEVEMENTS, ACTION_LINES, COOLDOWNS
from .chapters import unlock_chapters
from .cooking import settle_cooking
from .db import SessionLocal
from .game_clock import ZONE as LOCAL_ZONE
from .game_clock import local_date
from .game_text import localized_diary, say
from .i18n import Locale, RequestLocale
from .models import Achievement, Character, Diary, Item, User
from .quest_rules import track_quest
from .rewards import (
    achievement_view,
    change_stats,
    gain_experience,
    record_activity,
    unlock_achievement,
    update_diary,
)
from .schemas import (
    AchievementView,
    CharacterView,
    DiaryView,
)

router = APIRouter(prefix="/api")
PASSIVE_PERIOD = timedelta(hours=1)
INTIMACY_PERIOD = timedelta(hours=6)


def lock_player(session: Session) -> int:
    if invite_required():
        identity = request_identity.get()
        if identity is not None:
            user_id = session.scalar(
                select(User.id)
                .where(User.id == identity.user_id, User.username != LOCAL_USERNAME)
                .with_for_update()
            )
            # Recheck after taking the same lock as revocation and logout.
            if user_id is not None and valid_session(session, identity.token_hash) == user_id:
                return user_id
        raise HTTPException(401, "An access code is required.")

    lock_user = select(User.id).where(User.username == LOCAL_USERNAME).with_for_update()
    user_id = session.scalar(lock_user)
    if user_id is None:
        session.execute(
            insert(User)
            .values(username=LOCAL_USERNAME)
            .on_conflict_do_nothing(index_elements=[User.username])
        )
        user_id = session.scalar(lock_user)
    return user_id


def load_game(session: Session) -> Character:
    user_id = lock_player(session)
    character = session.scalar(select(Character).where(Character.user_id == user_id))
    fresh = character is None
    life_records.profile_for(session, user_id, character)
    now = datetime.now(UTC)
    if character is None:
        character = Character(
            user_id=user_id, last_decay_at=now, last_intimacy_decay_at=now
        )
        session.add(character)
        session.add(Item(user_id=user_id, item_type="outfit", name="default"))
        session.flush()

    v2progress.remember_bond(session, character)
    unlock_chapters(session, character)
    today = local_date(now)
    current_diary = session.scalar(
        select(Diary.id).where(Diary.user_id == user_id, Diary.date == today)
    )
    if current_diary is None:
        previous_day = session.scalar(
            select(func.max(Diary.date)).where(
                Diary.user_id == user_id, Diary.date < today
            )
        )
        while previous_day is not None and previous_day < today:
            midnight = datetime.combine(
                previous_day + timedelta(days=1), time.min, LOCAL_ZONE
            )
            apply_decay(character, midnight - timedelta(microseconds=1))
            update_diary(session, character, previous_day)
            previous_day += timedelta(days=1)
    apply_decay(character, now)
    update_diary(session, character, today)
    v2progress.calendar_day(session, character)
    settle_cooking(session, character, now)
    secret_awards.inherit(session, character, fresh)
    return character


def apply_decay(character: Character, now: datetime) -> None:
    now = now.astimezone(UTC)
    last_decay = v2progress.as_local(character.last_decay_at).astimezone(UTC)
    hours = max(0, (now - last_decay) // PASSIVE_PERIOD)
    if hours:
        change_stats(
            character, {"mood": -2 * hours, "hunger": -3 * hours, "energy": -hours}
        )
        character.last_decay_at = last_decay + hours * PASSIVE_PERIOD

    last_intimacy_decay = v2progress.as_local(
        character.last_intimacy_decay_at
    ).astimezone(UTC)
    idle_periods = max(0, (now - last_intimacy_decay) // INTIMACY_PERIOD)
    if idle_periods:
        change_stats(character, {"intimacy": -idle_periods})
        character.last_intimacy_decay_at = (
            last_intimacy_decay + idle_periods * INTIMACY_PERIOD
        )


def cooldown_left(character: Character, action: str, now: datetime) -> int:
    expires = character.cooldown_until.get(action)
    if expires is None:
        return 0
    return max(0, ceil((datetime.fromisoformat(expires) - now).total_seconds()))


def start_cooldown(character: Character, action: str, locale: Locale) -> None:
    now = datetime.now(UTC)
    remaining = cooldown_left(character, action, now)
    if remaining:
        raise HTTPException(
            429,
            say(
                locale,
                f"小胡桃想再等 {remaining} 秒。",
                f"Little Hu Tao needs {remaining} {'second' if remaining == 1 else 'seconds'}.",
            ),
            headers={"Retry-After": str(remaining)},
        )
    expires = now + timedelta(seconds=COOLDOWNS[action])
    character.cooldown_until = {**character.cooldown_until, action: expires.isoformat()}


def begin_chat(session: Session, character: Character, locale: Locale = "en") -> None:
    start_cooldown(character, "chat", locale)


def finish_chat(
    session: Session, character: Character, locale: Locale = "en"
) -> CharacterView:
    change_stats(character, {"mood": 2, "intimacy": 1})
    return finish_action(
        session,
        character,
        "和小胡桃聊了天",
        say(locale, "今天也聊得很开心！", "That was a fun chat!"),
        locale=locale,
        activity="chat",
    )


def snapshot(
    session: Session,
    character: Character,
    *,
    locale: Locale,
    message: str | None = None,
    achievements: list[AchievementView] | None = None,
) -> CharacterView:
    now = datetime.now(UTC)
    today = local_date(now)
    streak_active = (
        character.last_sign_in is not None
        and character.last_sign_in >= today - timedelta(days=1)
    )
    atmosphere = v2progress.observe(session, character, locale)
    extra_awards = [
        achievement_view(code, now, locale)
        for code in session.info.pop("v2_awards", [])
    ]
    return CharacterView(
        atmosphere=atmosphere,
        curios=curios.view(session, character.user_id),
        style=styling.view(session, character),
        name="Little Hu Tao"
        if locale == "en" and character.name == "小胡桃"
        else character.name,
        level=character.level,
        exp=character.exp,
        coins=character.coins,
        mood=character.mood,
        hunger=character.hunger,
        energy=character.energy,
        intimacy=character.intimacy,
        outfit=character.outfit,
        background=character.background,
        last_sign_in=character.last_sign_in,
        streak=character.streak if streak_active else 0,
        signed_in_today=character.last_sign_in == today,
        game_date=today,
        timezone=LOCAL_ZONE.key,
        cooldowns={
            action: cooldown_left(character, action, now) for action in COOLDOWNS
        },
        achievements=[*(achievements or []), *extra_awards],
        message=message,
    )


def finish_action(
    session: Session,
    character: Character,
    note: str,
    message: str,
    achievement_code: str | None = None,
    *,
    locale: Locale,
    activity: str | None = None,
) -> CharacterView:
    v2progress.morning(session, character, activity)
    if activity:
        category = "care" if activity in ("feed", "pet", "play", "rest") else None
        life_records.participate(
            session, character.user_id, "chat" if activity == "chat" else category
        )
    character.last_intimacy_decay_at = datetime.now(UTC)
    unlock_chapters(session, character)
    if activity:
        track_quest(session, character.user_id, activity)
    record_activity(session, character, note)
    codes = [achievement_code] if achievement_code else []
    if character.intimacy >= 50:
        codes.append("intimacy_50")
    unlocked = [
        award
        for code in codes
        if (award := unlock_achievement(session, character, code, locale)) is not None
    ]
    return snapshot(
        session, character, locale=locale, message=message, achievements=unlocked
    )


def interaction_line(character: Character, action: str, locale: Locale) -> str:
    return choice(
        ACTION_LINES[action][: min(character.level, len(ACTION_LINES[action]))]
    ).in_locale(locale)


@router.get("/character")
def get_character(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        return snapshot(session, load_game(session), locale=locale)


@router.post("/character/feed")
def feed(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        start_cooldown(character, "feed", locale)
        if character.coins < 10:
            raise HTTPException(
                409,
                say(
                    locale,
                    "金币还不够，准备 10 枚金币再来投喂吧。",
                    "You'll need 10 coins to give Little Hu Tao a snack.",
                ),
            )
        change_stats(character, {"hunger": 25, "mood": 8, "coins": -10})
        life_records.remember(session, character.user_id, "food", "basic")
        return finish_action(
            session,
            character,
            "给小胡桃准备了点心",
            interaction_line(character, "feed", locale),
            "first_feed",
            locale=locale,
            activity="feed",
        )


@router.post("/character/pet")
def pet(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        start_cooldown(character, "pet", locale)
        change_stats(character, {"intimacy": 10, "mood": 8})
        return finish_action(
            session,
            character,
            "摸了摸小胡桃的头",
            interaction_line(character, "pet", locale),
            locale=locale,
            activity="pet",
        )


@router.post("/character/play")
def play(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        start_cooldown(character, "play", locale)
        if character.energy < 15:
            raise HTTPException(
                409,
                say(
                    locale,
                    "小胡桃有点累，先让她休息一下吧。",
                    "Little Hu Tao is tired. Let her rest before playing.",
                ),
            )
        change_stats(character, {"mood": 14, "energy": -15, "coins": 15})
        levels = gain_experience(character, 25)
        note = "和小胡桃玩耍，获得 15 枚金币"
        message = interaction_line(character, "play", locale)
        if levels:
            note += f"，升到了 Lv.{character.level}"
            message = say(
                locale,
                f"升到 Lv.{character.level} 啦！新的台词已经准备好咯。",
                f"Level {character.level:,}! Little Hu Tao has new things to say.",
            )
        return finish_action(
            session, character, note, message, locale=locale, activity="play"
        )


@router.post("/character/rest")
def rest(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        start_cooldown(character, "rest", locale)
        change_stats(
            character,
            {
                "energy": 45
                if v2progress.period_at(v2progress.clock()) == "late"
                else 32
            },
        )
        return finish_action(
            session,
            character,
            "让小胡桃睡了个小觉",
            interaction_line(character, "rest", locale),
            locale=locale,
            activity="rest",
        )


@router.post("/character/signin")
def sign_in(locale: RequestLocale) -> CharacterView:
    with SessionLocal.begin() as session:
        character = load_game(session)
        today = local_date()
        if character.last_sign_in == today:
            raise HTTPException(
                409,
                say(
                    locale,
                    "今天已经签到啦，明天再来盖章！",
                    "You've already checked in today. Come back tomorrow for another stamp!",
                ),
            )
        consecutive = character.last_sign_in == today - timedelta(days=1)
        character.streak = character.streak + 1 if consecutive else 1
        character.last_sign_in = today
        reward = 100 + min(50, (character.streak - 1) * 10)
        character.coins += reward
        message = say(
            locale,
            f"签到成功！这是连续第 {character.streak} 天，拿到 {reward} 枚金币。",
            f"Checked in! Day {character.streak:,} in a row. You earned {reward:,} coins.",
        )
        code = "streak_3" if character.streak >= 3 else None
        return finish_action(
            session,
            character,
            f"签到拿到了 {reward} 枚金币",
            message,
            code,
            locale=locale,
            activity="signin",
        )


@router.get("/diary")
def get_diary(locale: RequestLocale) -> list[DiaryView]:
    with SessionLocal.begin() as session:
        character = load_game(session)
        # Join on both keys. Quiet diary days are not evidence of an activity.
        day = life_records.BondDay
        entries = session.execute(
            select(Diary, day.activities)
            .outerjoin(day, (day.day == Diary.date) & (day.user_id == Diary.user_id))
            .where(Diary.user_id == character.user_id)
            .order_by(Diary.date.desc())
        )
        return [
            DiaryView(
                date=entry.date,
                content=localized_diary(entry.content, entry.notes, locale),
                activities=activities or [],
            )
            for entry, activities in entries
        ]


@router.get("/achievements/list")
@router.get("/achievements")
def get_achievements(locale: RequestLocale) -> list[AchievementView]:
    with SessionLocal.begin() as session:
        character = load_game(session)
        unlocked = dict(
            session.execute(
                select(Achievement.code, Achievement.unlocked_at).where(
                    Achievement.user_id == character.user_id
                )
            ).all()
        )
        return [
            achievement_view(code, unlocked.get(code), locale) for code in ACHIEVEMENTS
        ]
