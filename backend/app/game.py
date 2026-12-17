import os
from datetime import UTC, date, datetime, time, timedelta
from math import ceil
from random import choice
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from . import life_records, v2progress
from .auth import LOCAL_USERNAME, invite_required, request_identity, valid_session
from .catalog import ACHIEVEMENTS, ACTION_LINES, BACKGROUNDS, COOLDOWNS, EVENTS, OUTFITS
from .db import SessionLocal
from .game_text import localized_diary, say
from .i18n import Locale, RequestLocale
from .models import Achievement, Character, Diary, Event, Item, User
from .quests import track_quest
from .schemas import (
    AchievementView,
    BackgroundView,
    CharacterView,
    DiaryView,
    EquipRequest,
    EventChoiceRequest,
    EventOptionView,
    EventView,
    OutfitView,
    UnlockRequest,
    WardrobeView,
)
from .story import unlock_chapters

router = APIRouter(prefix="/api")
LOCAL_ZONE = ZoneInfo(os.getenv("APP_TIMEZONE", "Asia/Shanghai"))
PASSIVE_PERIOD = timedelta(hours=1)
INTIMACY_PERIOD = timedelta(hours=6)


def local_date(at: datetime | None = None) -> date:
    return (at or datetime.now(UTC)).astimezone(LOCAL_ZONE).date()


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
    from .gardenwork import settle_cooking

    settle_cooking(session, character, now)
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


def update_diary(
    session: Session, character: Character, day: date, note: str | None = None
) -> None:
    entry = session.scalar(
        select(Diary).where(Diary.user_id == character.user_id, Diary.date == day)
    )
    if entry is None:
        entry = Diary(user_id=character.user_id, date=day, notes=[])
        session.add(entry)
    if note:
        entry.notes = [*entry.notes, note.rstrip("。")]
    activities = "；".join(entry.notes) + "。" if entry.notes else "今天是安静的一天。"
    entry.content = (
        f"亲密度 {character.intimacy} · 等级 Lv.{character.level}\n{activities}"
    )


def record_activity(session: Session, character: Character, note: str) -> None:
    update_diary(session, character, local_date(), note)


def change_stats(character: Character, changes: dict[str, int]) -> None:
    for stat, amount in changes.items():
        value = getattr(character, stat) + amount
        if stat in {"mood", "hunger", "energy", "intimacy"}:
            value = min(100, max(0, value))
        setattr(character, stat, value)


def gain_experience(character: Character, amount: int) -> int:
    levels, character.exp = divmod(character.exp + amount, 100)
    character.level += levels
    return levels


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
        cooldowns={
            action: cooldown_left(character, action, now) for action in COOLDOWNS
        },
        achievements=[*(achievements or []), *extra_awards],
        message=message,
    )


def achievement_view(
    code: str, unlocked_at: datetime | None, locale: Locale
) -> AchievementView:
    spec = ACHIEVEMENTS[code]
    return AchievementView(
        code=code,
        name=spec.name.in_locale(locale),
        description=spec.description.in_locale(locale),
        reward=spec.reward,
        unlocked_at=unlocked_at,
    )


def unlock_achievement(
    session: Session, character: Character, code: str, locale: Locale
) -> AchievementView | None:
    existing = session.scalar(
        select(Achievement.id).where(
            Achievement.user_id == character.user_id, Achievement.code == code
        )
    )
    if existing is not None:
        return None

    spec = ACHIEVEMENTS[code]
    unlocked_at = datetime.now(UTC)
    session.add(
        Achievement(
            user_id=character.user_id,
            code=code,
            name=spec.name.zh,
            unlocked_at=unlocked_at,
        )
    )
    character.coins += spec.reward
    record_activity(session, character, f"获得成就「{spec.name.zh}」")
    return achievement_view(code, unlocked_at, locale)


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


@router.get("/outfits")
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


@router.post("/outfits/unlock")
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


@router.post("/outfits/equip")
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


@router.get("/diary")
def get_diary(locale: RequestLocale) -> list[DiaryView]:
    with SessionLocal.begin() as session:
        character = load_game(session)
        entries = session.scalars(
            select(Diary)
            .where(Diary.user_id == character.user_id)
            .order_by(Diary.date.desc())
        )
        return [
            DiaryView(
                date=entry.date,
                content=localized_diary(entry.content, entry.notes, locale),
            )
            for entry in entries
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


def today_event(session: Session, user_id: int) -> Event | None:
    return session.scalar(
        select(Event).where(Event.user_id == user_id, Event.day == local_date())
    )


def event_result(event: Event, locale: Locale) -> str | None:
    selection = EVENTS[event.event_code].choices.get(event.choice or "")
    return selection.result.in_locale(locale) if selection else event.result


@router.post("/events/trigger")
def trigger_event(locale: RequestLocale) -> EventView:
    with SessionLocal.begin() as session:
        character = load_game(session)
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


@router.post("/events/choose")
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
