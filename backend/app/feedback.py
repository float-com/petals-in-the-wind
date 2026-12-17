import argparse
import json
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator
from sqlalchemy import func, select

from .auth import request_identity
from .db import SessionLocal
from .game import lock_player
from .i18n import RequestLocale
from .models import PlayerFeedback

router = APIRouter(prefix="/api/feedback", tags=["feedback"])
FEEDBACK_LIMIT = 5
FEEDBACK_WINDOW = timedelta(minutes=10)


class FeedbackInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category: Literal["bug", "idea", "other"]
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)
    ]
    page: Literal[
        "/",
        "/chat",
        "/games",
        "/quests",
        "/story",
        "/shop",
        "/wardrobe",
        "/diary",
        "/outing",
        "/garden",
        "/kitchen",
        "/work",
        "/album",
        "/collection",
    ]
    # A tab may still have the previous client while the backend is updated.
    version: Annotated[
        str, StringConstraints(max_length=16, pattern=r"^[0-9]+\.[0-9]+\.[0-9]+$")
    ]
    request_id: Annotated[
        str, StringConstraints(min_length=32, max_length=32, pattern=r"^[0-9a-f]{32}$")
    ]

    @field_validator("message")
    @classmethod
    def validate_message(cls, message: str) -> str:
        if "\x00" in message or any(
            "\ud800" <= character <= "\udfff" for character in message
        ):
            raise ValueError("Invalid Unicode text")
        return message


@router.post("")
def submit_feedback(payload: FeedbackInput, locale: RequestLocale) -> dict[str, int]:
    access_error = (
        "请先使用访问码登录。" if locale == "zh" else "An access code is required."
    )
    if request_identity.get() is None:
        raise HTTPException(401, access_error)

    with SessionLocal.begin() as session:
        try:
            user_id = lock_player(session)
        except HTTPException as error:
            if error.status_code == 401:
                raise HTTPException(401, access_error) from error
            raise
        # The player row lock serializes submission, retries, and session revocation.
        existing_id = session.scalar(
            select(PlayerFeedback.id).where(
                PlayerFeedback.user_id == user_id,
                PlayerFeedback.request_id == payload.request_id,
            )
        )
        if existing_id is not None:
            return {"id": existing_id}

        now = datetime.now(UTC)
        recent_count = session.scalar(
            select(func.count())
            .select_from(PlayerFeedback)
            .where(
                PlayerFeedback.user_id == user_id,
                PlayerFeedback.created_at > now - FEEDBACK_WINDOW,
            )
        )
        if recent_count >= FEEDBACK_LIMIT:
            detail = (
                "反馈发送得太频繁，请稍后再试。"
                if locale == "zh"
                else "Too many feedback submissions. Please try again later."
            )
            raise HTTPException(429, detail)

        entry = PlayerFeedback(user_id=user_id, created_at=now, **payload.model_dump())
        session.add(entry)
        session.flush()
        return {"id": entry.id}


def recent_feedback(limit: int) -> list[dict]:
    with SessionLocal() as session:
        entries = session.scalars(
            select(PlayerFeedback).order_by(PlayerFeedback.id.desc()).limit(limit)
        )
        return [
            {
                "id": entry.id,
                "player_id": entry.user_id,
                "category": entry.category,
                "message": entry.message,
                "page": entry.page,
                "version": entry.version,
                "created_at": entry.created_at.isoformat(),
            }
            for entry in entries
        ]


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Show recent private playtest feedback as JSON lines."
    )
    parser.add_argument(
        "--limit", type=int, default=20, help="number of entries, from 1 to 100"
    )
    args = parser.parse_args()
    if not 1 <= args.limit <= 100:
        parser.error("--limit must be between 1 and 100")
    for entry in recent_feedback(args.limit):
        # Keep Chinese legible in the terminal. JSON escapes newlines and ESC,
        # and we also escape non-printable Unicode such as bidi controls.
        line = json.dumps(entry, ensure_ascii=False)
        print("".join(c if c.isprintable() else json.dumps(c)[1:-1] for c in line))


if __name__ == "__main__":
    main()
