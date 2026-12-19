"""A retry may read the latest player state, never apply the same debit twice."""

from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .game_text import say
from .i18n import Locale
from .models import SpendReceipt


def reserve(session: Session, uid: int, request: UUID, operation: Literal["buy", "use", "ghost_feed", "curio", "adornment"],
            item: str, locale: Locale) -> bool:
    # Caller holds lock_player until commit. A failed check later in the transaction
    # also rolls back this receipt, so players can correct an insufficient balance.
    key = request.hex
    previous = session.get(SpendReceipt, (uid, key))
    if previous:
        if (previous.operation, previous.item) != (operation, item):
            raise HTTPException(409, say(locale, "这张小票已经用过啦。", "That receipt belongs to another action."))
        return False
    now = datetime.now(UTC)
    recent = session.scalar(select(func.count()).select_from(SpendReceipt).where(
        SpendReceipt.user_id == uid, SpendReceipt.created_at > now - timedelta(minutes=1)
    ))
    if recent >= 60:
        raise HTTPException(429, say(locale, "先歇一会儿再来吧。", "Take a moment before spending again."))
    session.add(SpendReceipt(user_id=uid, request_id=key, operation=operation, item=item, created_at=now))
    return True
