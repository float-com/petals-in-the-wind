"""Unlock under the caller's player lock, from saved actions only."""

from sqlalchemy import func, select

from .arcade_rules import DAILY_LIMITS
from .models import Diary, GameRecord, Outing, Photo, StoryEnding
from .v2progress import Collection, award, profile

STUDY_NOTE = "一起专注自习了二十五分钟"
GAME_SET = frozenset(DAILY_LIMITS)


def round_codes(kind, score, details):
    if kind == "rhythm":
        length = len(details.get("notes", []))
        if length in (32, 48) and details.get("best_combo") == length:
            yield "lantern_chain"
    elif kind == "merge":
        highest = max(details.get("cells", []), default=0)
        if highest >= 512:
            yield "wisp_stack"
        if highest >= 2048:
            yield "golden_wisp"
    elif kind == "memory" and score == 6 and 12 <= len(details.get("flips", [])) <= 20:
        yield "pair_sleuth"


def arcade(session, c, locale, record=None):
    uid = c.user_id
    played = (GameRecord.user_id == uid, GameRecord.played_at.is_not(None))
    if record is None:
        rows = session.execute(select(GameRecord.game_type, GameRecord.score, GameRecord.details)
                               .where(*played, GameRecord.game_type.in_(("rhythm", "merge", "memory"))))
        codes = {code for kind, score, details in rows for code in round_codes(kind, score, details or {})}
    else:
        codes = set(round_codes(record.game_type, record.score, record.details or {}))
    for code in sorted(codes):
        award(session, c, code, locale)
    if GAME_SET.issubset(session.scalars(select(GameRecord.game_type).where(*played).distinct())):
        award(session, c, "six_games", locale)


def stories(session, c, locale):
    marks = set(session.execute(select(StoryEnding.chapter, StoryEnding.branch).where(
        StoryEnding.user_id == c.user_id, StoryEnding.branch.in_(("finish", "secret"))
    )).tuples())
    if all((n, "finish") in marks for n in (9, 13, 17)):
        award(session, c, "three_books", locale)
    if all((n, "secret") in marks for n in (6, 7, 8, 10, 11, 12, 14, 15, 16)):
        award(session, c, "nine_secrets", locale)


def flowers(session, c, locale):
    given = set(session.scalars(select(Collection.key).where(
        Collection.user_id == c.user_id, Collection.type == "bouquet"
    )))
    if "snow_ink" in given:
        award(session, c, "snow_ink_gift", locale)
    if {"red_snow", "red_ink", "snow_ink"} <= given:
        award(session, c, "three_bouquets", locale)


def portraits(session, c, locale):
    outfits = session.scalar(select(func.count(Photo.outfit.distinct())).where(
        Photo.user_id == c.user_id, Photo.deleted.is_(False)
    ))
    if outfits >= 3:
        award(session, c, "three_portraits", locale)


def roads(session, c, locale):
    places = session.scalar(select(func.count(Outing.location.distinct())).where(Outing.user_id == c.user_id))
    if places >= 4:
        award(session, c, "four_roads", locale)


def inherit(session, c, fresh):
    """One transactional pass per pre-4.7 save, never scan old diaries on normal actions."""
    progress = profile(session, c)
    if progress.counts.get("seals_1"):
        return
    if not fresh:
        for check in (arcade, stories, flowers, portraits, roads):
            check(session, c, "en")
        notes = session.scalars(select(Diary.notes).where(Diary.user_id == c.user_id))
        if any((day or []).count(STUDY_NOTE) >= 3 for day in notes):
            award(session, c, "study_trio", "en")
    progress.counts = {**progress.counts, "seals_1": 1}
