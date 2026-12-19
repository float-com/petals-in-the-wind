"""A single game calendar. Database timestamps without a zone represent UTC."""

import os
from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo


def configured_zone() -> ZoneInfo:
    return ZoneInfo(os.getenv("APP_TIMEZONE", "Asia/Shanghai"))


ZONE = configured_zone()


def as_local(timestamp: datetime) -> datetime:
    if timestamp.tzinfo is None:
        timestamp = timestamp.replace(tzinfo=UTC)
    return timestamp.astimezone(ZONE)


def clock() -> datetime:
    return datetime.now(ZONE)


def local_date(at: datetime | None = None) -> date:
    return (as_local(at) if at is not None else clock()).date()
