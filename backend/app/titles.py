"""Wear one earned title. Changing a title never replays an achievement reward."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import ForeignKey, ForeignKeyConstraint, String, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .db import Base, SessionLocal
from .game import lock_player
from .game_text import say
from .i18n import Locale, RequestLocale
from .models import Achievement

router = APIRouter(prefix="/api/titles", tags=["achievements"])

TITLES = {
    "first_feed": {"zh": "首席投喂官", "en": "Chief Snack Officer"},
    "intimacy_50": {"zh": "悄悄话保管员", "en": "Keeper of Secrets"},
    "streak_3": {"zh": "准点敲门客", "en": "Right on Time"},
    "first_outing": {"zh": "小巷探路人", "en": "Alley Scout"},
    "ghost3": {"zh": "阿飘翻译官", "en": "Wisp Whisperer"},
    "harvest10": {"zh": "十里梅香", "en": "Petal Gatherer"},
    "cook5": {"zh": "灶台小当家", "en": "Kitchen Wizard"},
    "work3": {"zh": "往生堂劳模", "en": "Parlor Star"},
    "photo10": {"zh": "追光捕影人", "en": "Light Chaser"},
    "story5": {"zh": "灯下守约人", "en": "Promise Keeper"},
    "wardrobe4": {"zh": "衣柜大总管", "en": "Closet Curator"},
    "bond100": {"zh": "梅下知心客", "en": "Kindred Bloom"},
    "harbor_lights": {"zh": "渡口燃灯人", "en": "Quayside Lamplighter"},
}


class PlayerTitle(Base):
    __tablename__ = "player_titles"
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "code"], ["achievements.user_id", "achievements.code"],
            name="fk_title_achievement", ondelete="CASCADE",
        ),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    code: Mapped[str | None] = mapped_column(String(32))
    revision: Mapped[int] = mapped_column()


class TitleInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    code: str | None = Field(min_length=1, max_length=32, pattern=r"^[a-z0-9_]+$")
    revision: int = Field(ge=0, le=2_147_483_647)


def equipped_title(session: Session, uid: int) -> dict[str, str] | None:
    row = session.get(PlayerTitle, uid)
    if row and row.code in TITLES:
        return {"code": row.code, **TITLES[row.code]}
    return None


def view(row: PlayerTitle | None, locale: Locale) -> dict:
    return {
        "selected": row.code if row else None,
        "revision": row.revision if row else 0,
        "titles": {code: labels[locale] for code, labels in TITLES.items()},
    }


@router.get("")
def list_titles(locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = lock_player(session)
        return view(session.get(PlayerTitle, uid), locale)


@router.post("")
def wear_title(request: TitleInput, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = lock_player(session)
        row = session.get(PlayerTitle, uid)
        revision = row.revision if row else 0
        # An immediate replay of a successful write is a no-op. Older choices
        # cannot undo a later switch, even after removing a title.
        if request.code == (row.code if row else None) and request.revision <= revision:
            return view(row, locale)
        if request.revision != revision:
            raise HTTPException(
                409, say(locale, "称谓已变动，请刷新后再选。", "Your title changed. Refresh before choosing again.")
            )
        if request.code is not None:
            if request.code not in TITLES:
                raise HTTPException(
                    400, say(locale, "没有这个称谓。", "Unknown title.")
                )
            earned = session.scalar(
                select(Achievement.id).where(
                    Achievement.user_id == uid, Achievement.code == request.code
                )
            )
            if earned is None:
                raise HTTPException(
                    403, say(locale, "请先解锁对应成就。", "Earn that achievement first.")
                )
        if row is None:
            row = PlayerTitle(user_id=uid)
            session.add(row)
        row.code = request.code
        row.revision = revision + 1
        return view(row, locale)
