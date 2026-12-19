"""Daily quest draw and progress for an already locked player."""

from dataclasses import dataclass
from datetime import date as CalendarDate
from datetime import datetime
from random import sample

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
    select,
)
from sqlalchemy.orm import Mapped, Session, mapped_column

from .catalog import LocalizedText
from .db import Base
from .game_clock import local_date
from .models import Character
from .v2data import bundle


class DailyQuest(Base):
    __tablename__ = "daily_quests"
    __table_args__ = (
        UniqueConstraint("user_id", "date", "quest_code", name="daily_quests_unique"),
        CheckConstraint(
            "progress >= 0 AND (NOT claimed OR completed)",
            name="daily_quests_progress_valid",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    date: Mapped[CalendarDate]
    quest_code: Mapped[str] = mapped_column(String(32))
    progress: Mapped[int] = mapped_column(default=0)
    completed: Mapped[bool] = mapped_column(default=False)
    claimed: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


@dataclass(frozen=True)
class QuestSpec:
    activity: str
    goal: int
    reward: int
    title: LocalizedText


QUESTS = {
    "feed_three": QuestSpec(
        "feed", 3, 40, LocalizedText("投喂小胡桃 3 次", "Feed Little Hu Tao 3 times")
    ),
    "pet_five": QuestSpec(
        "pet", 5, 45, LocalizedText("摸摸小胡桃的头 5 次", "Pet Little Hu Tao 5 times")
    ),
    "play_twice": QuestSpec(
        "play",
        2,
        35,
        LocalizedText("和小胡桃玩耍 2 次", "Play with Little Hu Tao twice"),
    ),
    "rest_once": QuestSpec(
        "rest", 1, 20, LocalizedText("让小胡桃休息 1 次", "Let Little Hu Tao rest")
    ),
    "stamp_today": QuestSpec(
        "signin", 1, 25, LocalizedText("完成今日签到", "Check in today")
    ),
    "chat_five": QuestSpec(
        "chat",
        5,
        50,
        LocalizedText("给小胡桃发 5 条消息", "Send Little Hu Tao 5 messages"),
    ),
    "outfit_once": QuestSpec(
        "outfit",
        1,
        30,
        LocalizedText("给小胡桃换 1 次衣服", "Change Little Hu Tao’s outfit"),
    ),
    "background_once": QuestSpec(
        "background",
        1,
        20,
        LocalizedText("换 1 次房间背景", "Change the room background"),
    ),
    "one_minigame": QuestSpec(
        "game", 1, 25, LocalizedText("完成任意 1 局小游戏", "Finish any minigame round")
    ),
    "one_ghost_round": QuestSpec(
        "ghost", 1, 35, LocalizedText("完成 1 局抓小幽灵", "Finish a Ghost Catch round")
    ),
    "one_rps_round": QuestSpec(
        "rps",
        1,
        20,
        LocalizedText("和小胡桃猜拳 1 局", "Play Little Hu Tao at Rock Paper Scissors"),
    ),
    "one_blossom_round": QuestSpec(
        "blossom",
        1,
        35,
        LocalizedText("完成 1 局梅花收集", "Finish a Plum Blossom Pick round"),
    ),
    "one_daily_event": QuestSpec(
        "event",
        1,
        25,
        LocalizedText("为今日小插曲做出选择", "Make a choice in today’s little event"),
    ),
}


for activity, reward in {
    "plant": 20,
    "harvest": 25,
    "cook": 30,
    "homemade": 35,
    "work": 40,
}.items():
    label = activity + "Quest"
    QUESTS[activity + "_once"] = QuestSpec(
        activity,
        1,
        reward,
        LocalizedText(bundle("zh")["gardenUI"][label], bundle("en")["gardenUI"][label]),
    )


def quest_rows(session: Session, user_id: int, day: CalendarDate) -> list[DailyQuest]:
    """Return the day's fixed draw. The caller holds the game's user lock."""
    rows = list(
        session.scalars(
            select(DailyQuest)
            .where(DailyQuest.user_id == user_id, DailyQuest.date == day)
            .order_by(DailyQuest.id)
        )
    )
    if not rows:
        signed_in = (
            session.scalar(
                select(Character.last_sign_in).where(Character.user_id == user_id)
            )
            == day
        )
        rows = [
            DailyQuest(
                user_id=user_id,
                date=day,
                quest_code=code,
                progress=int(code == "stamp_today" and signed_in),
                completed=code == "stamp_today" and signed_in,
            )
            for code in sample(list(QUESTS), k=3)
        ]
        session.add_all(rows)
        session.flush()
    return rows


def track_quest(
    session: Session, user_id: int, *activities: str, day: CalendarDate | None = None
) -> None:
    for row in quest_rows(session, user_id, day or local_date()):
        spec = QUESTS[row.quest_code]
        if not row.completed and spec.activity in activities:
            row.progress += 1
            row.completed = row.progress >= spec.goal
