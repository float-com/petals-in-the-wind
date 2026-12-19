"""Character changes, journal entries and achievement awards inside a player lock."""

from datetime import UTC, date, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from .catalog import ACHIEVEMENTS
from .hidden_catalog import SEALS, number
from .game_clock import local_date
from .i18n import Locale
from .models import Achievement, Character, Diary
from .schemas import AchievementView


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


def achievement_view(
    code: str, unlocked_at: datetime | None, locale: Locale
) -> AchievementView:
    spec = ACHIEVEMENTS[code]
    if code in SEALS and not unlocked_at:
        return AchievementView(
            code=code, secret=True,
            name=("藏章 " if locale == "zh" else "Secret seal ") + number(code),
            description=SEALS[code].hint[0 if locale == "zh" else 1],
            reward=spec.reward,
        )
    return AchievementView(
        code=code, secret=code in SEALS,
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
