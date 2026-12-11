from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, UniqueConstraint, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .catalog import LocalizedText as Text
from .db import Base, SessionLocal
from .game_text import say
from .i18n import RequestLocale
from .life_records import participate, remember
from .models import Character
from .schemas import CharacterView

router = APIRouter(prefix="/api/story", tags=["story"])

Speaker = Literal["hutao", "you"]
Illustration = Literal["default", "shy", "sleep"]


class StoryProgress(Base):
    __tablename__ = "story_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "chapter", name="story_progress_unique"),
        CheckConstraint("chapter BETWEEN 1 AND 3", name="story_chapter_range"),
        CheckConstraint(
            "finished_at IS NULL OR unlocked", name="story_finish_unlocked"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    chapter: Mapped[int]
    unlocked: Mapped[bool] = mapped_column(default=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


@dataclass(frozen=True)
class Chapter:
    title: Text
    required_intimacy: int
    illustration: Illustration
    lines: tuple[tuple[Speaker, Text], ...]


CHAPTERS = {
    1: Chapter(
        Text("第一次见面", "Our First Meeting"),
        20,
        "default",
        (
            (
                "hutao",
                Text(
                    "你想听我是怎么捡到你的？那天你就蹲在往生堂门口，盯着门槛看。",
                    "Want to hear how I found you? You were crouched outside the parlor, staring at the doorstep.",
                ),
            ),
            (
                "you",
                Text(
                    "我在看门槛边上的梅花。",
                    "I was looking at the plum blossom by the door.",
                ),
            ),
            (
                "hutao",
                Text(
                    "哎呀，我还以为你在等门槛先打招呼呢。于是我替它说了声你好。",
                    "Oh! I thought you were waiting for the doorstep to say hello. So I said it on its behalf.",
                ),
            ),
            (
                "hutao",
                Text(
                    "我给你搬了把小凳子，又端了两杯茶。小幽灵冒出来，刚好占了另一把椅子。",
                    "I brought you a stool and poured two cups of tea. My little ghost popped out and took the other seat.",
                ),
            ),
            ("you", Text("那第三把椅子是谁搬来的？", "Who brought the third chair?")),
            (
                "hutao",
                Text(
                    "我呀。你在门口坐了那么久，我总得有个地方坐下来陪你。",
                    "Me, of course. You'd been sitting there so long that I needed somewhere to sit beside you.",
                ),
            ),
        ),
    ),
    2: Chapter(
        Text("一起出门", "A Day at the Market"),
        50,
        "shy",
        (
            (
                "hutao",
                Text(
                    "走啦，陪我去集市。卖梅花糕的摊子只架半天，去晚了连香味都要排队！",
                    "Come to the market with me! The plum cake stall closes early. Show up late and even the smell has a line!",
                ),
            ),
            (
                "you",
                Text(
                    "这么多人，我们看得见摊子吗？",
                    "Will we even see the stall through this crowd?",
                ),
            ),
            (
                "hutao",
                Text(
                    "跟紧我。看见那面画着三朵梅花的旗子了吗？中间那朵是我去年补画的。",
                    "Stay close. See the flag with three plum blossoms? I painted the middle one back on last year.",
                ),
            ),
            (
                "hutao",
                Text(
                    "老板切了两个角给我们试吃。我挑了大的那个……然后递给你啦。",
                    "The vendor cut two corners off for us to taste. I picked the bigger one… and gave it to you.",
                ),
            ),
            ("you", Text("那我把我的分一半给你。", "Then you can have half of mine.")),
            (
                "hutao",
                Text(
                    "成交！不过回去路上别打开那袋糕。小幽灵刚刚装得那么乖，准在打主意。",
                    "Deal! Keep the bag shut on the way home, though. The ghost's acting very polite, which means it's planning something.",
                ),
            ),
        ),
    ),
    3: Chapter(
        Text("往生堂的夜晚", "A Night at the Parlor"),
        80,
        "sleep",
        (
            (
                "hutao",
                Text(
                    "我最喜欢的那晚下了点雨。你还记得吗？往生堂只剩屋檐下一盏灯亮着。",
                    "It rained a little on my favorite night. Remember? The only light left at the parlor was the lantern under the eaves.",
                ),
            ),
            (
                "you",
                Text(
                    "你说雨点在给你的诗打拍子。",
                    "You said the rain was keeping time for your poem.",
                ),
            ),
            (
                "hutao",
                Text(
                    "对！偏偏有一滴，等我念完才掉下来。那它大概是在鼓掌吧。",
                    "Yes! One drop waited until I finished to fall. I reckon it was applauding.",
                ),
            ),
            (
                "hutao",
                Text(
                    "雨停了以后，台阶的水洼里有个月亮。小幽灵想把它捞起来，扑了个空。",
                    "After the rain, the moon appeared in a puddle on the steps. My ghost tried to scoop it up and got a face full of water.",
                ),
            ),
            (
                "you",
                Text(
                    "后来我们把那盏灯留到了天亮。",
                    "We left that lantern lit until morning.",
                ),
            ),
            (
                "hutao",
                Text(
                    "嗯。以后你来得晚，我也给你留一盏。困了就敲一下窗，我没睡熟的话，就敲两下回你。",
                    "Mm-hm. If you're out late, I'll leave one lit for you again. Tap the window once if you're sleepy. If I'm still up, I'll tap twice back.",
                ),
            ),
        ),
    ),
}


class StoryLine(BaseModel):
    speaker: Speaker
    text: str


class ChapterView(BaseModel):
    chapter: int
    title: str
    required_intimacy: int
    unlocked: bool
    finished_at: datetime | None
    lines: list[StoryLine]
    illustration: Illustration


class StoryView(BaseModel):
    chapters: list[ChapterView]


class FinishStoryRequest(BaseModel):
    chapter: int = Field(strict=True, ge=1, le=3)


class FinishStoryView(BaseModel):
    coins_earned: int
    exp_earned: int
    character: CharacterView


def unlock_chapters(session: Session, character: Character) -> dict[int, StoryProgress]:
    """Keep unlocked chapters available even after passive intimacy decay."""
    from .albumstory import unlock_branches

    unlock_branches(session, character)
    rows = {
        row.chapter: row
        for row in session.scalars(
            select(StoryProgress).where(StoryProgress.user_id == character.user_id)
        )
    }
    for number, spec in CHAPTERS.items():
        if character.intimacy < spec.required_intimacy:
            continue
        if number not in rows:
            rows[number] = StoryProgress(
                user_id=character.user_id, chapter=number, unlocked=True
            )
            session.add(rows[number])
        else:
            rows[number].unlocked = True
    return rows


@router.get("")
def get_story(locale: RequestLocale) -> StoryView:
    from .game import load_game

    with SessionLocal.begin() as session:
        progress = unlock_chapters(session, load_game(session))
        chapters = []
        for number, spec in CHAPTERS.items():
            row = progress.get(number)
            unlocked = row is not None and row.unlocked
            chapters.append(
                ChapterView(
                    chapter=number,
                    title=spec.title.in_locale(locale),
                    required_intimacy=spec.required_intimacy,
                    unlocked=unlocked,
                    finished_at=row.finished_at if unlocked else None,
                    lines=[
                        StoryLine(speaker=speaker, text=text.in_locale(locale))
                        for speaker, text in spec.lines
                    ]
                    if unlocked
                    else [],
                    illustration=spec.illustration,
                )
            )
        return StoryView(chapters=chapters)


@router.post("/finish")
def finish_story(request: FinishStoryRequest, locale: RequestLocale) -> FinishStoryView:
    from .game import gain_experience, load_game, record_activity, snapshot

    with SessionLocal.begin() as session:
        character = load_game(session)
        progress = unlock_chapters(session, character).get(request.chapter)
        if progress is None or not progress.unlocked:
            raise HTTPException(
                409, say(locale, "这章还锁着呢。", "This chapter is still locked.")
            )
        if progress.finished_at is not None:
            return FinishStoryView(
                coins_earned=0,
                exp_earned=0,
                character=snapshot(session, character, locale=locale),
            )
        progress.finished_at = datetime.now(UTC)
        participate(session, character.user_id, "story", progress.finished_at)
        remember(
            session,
            character.user_id,
            "story",
            str(request.chapter),
            progress.finished_at,
        )
        character.coins += 50
        gain_experience(character, 5)
        spec = CHAPTERS[request.chapter]
        record_activity(session, character, f"读完了剧情「{spec.title.zh}」")
        message = say(locale, "这一章读完啦！", "You reached the end of this chapter!")
        return FinishStoryView(
            coins_earned=50,
            exp_earned=5,
            character=snapshot(session, character, locale=locale, message=message),
        )
