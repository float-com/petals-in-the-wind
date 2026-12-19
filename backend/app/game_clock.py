"""A single game calendar. Database timestamps without a zone represent UTC."""

import os
from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo


def configured_zone() -> ZoneInfo:
    return ZoneInfo(os.getenv("APP_TIMEZONE", "Asia/Shanghai"))


ZONE = configured_zone()


def utc(timestamp: datetime) -> datetime:
    return timestamp.astimezone(UTC) if timestamp.tzinfo else timestamp.replace(tzinfo=UTC)


def as_local(timestamp: datetime) -> datetime:
    return utc(timestamp).astimezone(ZONE)


def calendar_window(first: date, last: date) -> tuple[datetime, datetime]:
    """UTC half-open interval spanning inclusive local dates, including 23/25-hour days."""
    return (
        utc(datetime.combine(first, time.min, ZONE)),
        utc(datetime.combine(last + timedelta(days=1), time.min, ZONE)),
    )


def clock() -> datetime:
    return datetime.now(ZONE)


def local_date(at: datetime | None = None) -> date:
    return (as_local(at) if at is not None else clock()).date()
