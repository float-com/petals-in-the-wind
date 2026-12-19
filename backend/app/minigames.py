"""Lock the player before checking a round, advancing it or awarding it."""

from datetime import UTC, datetime, timedelta
from math import ceil
from random import choice
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import game, memory_game, merge_game, rhythm, secret_awards
from .arcade_results import replay_outcome, round_result, started_round
from .arcade_rules import (
    DAILY_LIMITS, DIARY_NOTES, GHOST_COOLDOWN, MOVES, ROUND_EXPIRY,
    GameLimit, GamesToday, GameType, PlayRound, RoundResult, StartRound, StartedRound,
    duration_seconds, memory_rewards, merge_rewards, music_rewards, resolve_rps,
    resolve_targets, target_schedule,
)
from .db import SessionLocal
from .game_clock import calendar_window, local_date, utc
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_records import participate
from .models import GameRecord, Move
from .quest_rules import track_quest
from .rewards import change_stats, gain_experience, update_diary

router = APIRouter(prefix="/api/games", tags=["minigames"])


def now_utc() -> datetime:
    return datetime.now(UTC)


def today_limits(
    session: Session, user_id: int, now: datetime
) -> dict[GameType, GameLimit]:
    day = local_date(now)
    start, end = calendar_window(day, day)
    counts = dict(
        session.execute(
            select(GameRecord.game_type, func.count())
            .where(
                GameRecord.user_id == user_id,
                GameRecord.played_at >= start,
                GameRecord.played_at < end,
            )
            .group_by(GameRecord.game_type)
        )
        .tuples()
        .all()
    )
    latest_ghost = session.scalar(
        select(func.max(GameRecord.played_at)).where(
            GameRecord.user_id == user_id, GameRecord.game_type == "ghost"
        )
    )
    ghost_seconds = (
        max(0, ceil((utc(latest_ghost) + GHOST_COOLDOWN - now).total_seconds()))
        if latest_ghost is not None
        else 0
    )
    return {
        kind: GameLimit(
            game_type=kind,
            remaining=max(0, limit - counts.get(kind, 0)),
            limit=limit,
            cooldown_seconds=ghost_seconds if kind == "ghost" else 0,
        )
        for kind, limit in DAILY_LIMITS.items()
    }


def require_available(limit: GameLimit, locale: Locale) -> None:
    if not limit.remaining:
        raise HTTPException(
            429,
            say(
                locale,
                "今天的次数用完啦，明天再来玩吧！",
                "You’ve used today’s turns. Come back tomorrow!",
            ),
        )
    if limit.cooldown_seconds:
        raise HTTPException(
            429,
            say(
                locale,
                "小幽灵还在休息，等它回来再玩吧！",
                "The ghost is still resting. Come back when it’s ready!",
            ),
            headers={"Retry-After": str(limit.cooldown_seconds)},
        )


@router.get("/today")
def get_today(locale: RequestLocale) -> GamesToday:
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        return GamesToday(
            games=list(today_limits(session, character.user_id, now_utc()).values())
        )


@router.post("/start")
def start_round(request: StartRound, locale: RequestLocale) -> StartedRound:
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        now = now_utc()
        require_available(
            today_limits(session, character.user_id, now)[request.game_type], locale
        )

        request_id = request.request_id.hex if request.request_id else None
        if request_id:
            prior = session.scalar(select(GameRecord).where(
                GameRecord.user_id == character.user_id, GameRecord.request_id == request_id
            ))
            if prior:
                if request.game_type == "merge":
                    if prior.game_type != "merge" or prior.played_at:
                        raise merge_game.conflict(locale)
                    return started_round(prior, now)
                if (prior.game_type != request.game_type or prior.played_at or not prior.started_at
                        or utc(prior.started_at) <= now - ROUND_EXPIRY
                        or prior.details["difficulty"] != request.difficulty):
                    raise HTTPException(409, say(locale, "请重新选曲。", "Choose a new song."))
                return started_round(prior, now)
        record = session.scalar(
            select(GameRecord).where(
                GameRecord.user_id == character.user_id,
                GameRecord.game_type == request.game_type,
                GameRecord.started_at.is_not(None) if request.game_type == "merge"
                else GameRecord.started_at > now - ROUND_EXPIRY,
                GameRecord.played_at.is_(None),
            )
        )
        if record is None:
            round_id = uuid4().hex
            details = memory_game.deal() if request.game_type == "memory" else None
            if request.game_type == "merge":
                details = merge_game.deal()
            if request.difficulty:
                details = rhythm.compose(request.difficulty, round_id)
            record = GameRecord(
                user_id=character.user_id,
                game_type=request.game_type,
                round_id=round_id,
                request_id=request_id,
                started_at=now,
                details=details,
            )
            session.add(record)
        return started_round(record, now)


def get_round(session: Session, user_id: int, kind: GameType, round_id: str, locale: Locale) -> GameRecord:
    record = session.scalar(
        select(GameRecord).where(
            GameRecord.user_id == user_id,
            GameRecord.game_type == kind,
            GameRecord.round_id == round_id,
        )
    )
    if record is None or record.started_at is None:
        raise HTTPException(
            404, say(locale, "没找到这一局，重新开始吧。", "That round wasn’t found. Start a new one.")
        )
    return record


@router.post("/flip")
def flip_card(request: memory_game.Flip, locale: RequestLocale) -> StartedRound:
    with SessionLocal.begin() as session:
        user_id = game.lock_player(session)
        record = get_round(session, user_id, "memory", request.round_id, locale)
        now = now_utc()
        age = now - utc(record.started_at)
        if record.played_at is not None or age >= ROUND_EXPIRY:
            raise HTTPException(409, say(locale, "这一局已结束。", "This round has ended."))
        if age < timedelta(seconds=memory_game.SECONDS):
            record.details = memory_game.flip(record.details, request, locale)
        return started_round(record, now)


@router.post("/rhythm/tap")
def tap_note(tap: rhythm.Tap, locale: RequestLocale):
    with SessionLocal.begin() as session:
        uid = game.lock_player(session)
        record = get_round(session, uid, "rhythm", tap.round_id, locale)
        age = now_utc() - utc(record.started_at)
        if record.played_at is not None or age >= ROUND_EXPIRY:
            raise HTTPException(409, say(locale, "曲子已经结束啦。", "The song has ended."))
        details, grade = rhythm.register(record.details, tap, int(age.total_seconds() * 1000), locale)
        record.details = details
        return {"index": tap.index, "grade": grade}


@router.post("/merge")
def slide(request: merge_game.Slide, locale: RequestLocale) -> merge_game.Board:
    with SessionLocal.begin() as session:
        uid = game.lock_player(session)
        record = get_round(session, uid, "merge", request.round_id, locale)
        if record.played_at is not None:
            raise HTTPException(409, say(locale, "这一局已结束。", "This round has ended."))
        record.details = merge_game.advance(record.details, request, locale)
        return merge_game.board(record.details)


@router.post("/play")
def play_round(request: PlayRound, locale: RequestLocale) -> RoundResult:
    kind = request.game_type
    with SessionLocal.begin() as session:
        character = game.load_game(session)
        now = now_utc()
        other: Move | None = None
        if kind == "rps":
            assert request.move is not None and request.request_id is not None
            request_id = request.request_id.hex
            prior = session.scalar(
                select(GameRecord).where(
                    GameRecord.user_id == character.user_id,
                    GameRecord.request_id == request_id,
                )
            )
            if prior is not None:
                if prior.player_move != request.move or prior.hutao_move is None:
                    raise HTTPException(
                        409,
                        say(
                            locale,
                            "这局已经用另一个手势结算啦。",
                            "This round was already settled with a different move.",
                        ),
                    )
                return round_result(
                    kind,
                    prior,
                    resolve_rps(request.move, prior.hutao_move).outcome,
                    game.snapshot(session, character, locale=locale),
                    locale,
                    move=request.move,
                    hutao_move=prior.hutao_move,
                )
            require_available(
                today_limits(session, character.user_id, now)[kind], locale
            )
            other = choice(MOVES)
            rewards = resolve_rps(request.move, other)
            record = GameRecord(
                user_id=character.user_id,
                game_type=kind,
                request_id=request_id,
                player_move=request.move,
                hutao_move=other,
            )
            session.add(record)
        else:
            assert request.round_id is not None
            record = get_round(session, character.user_id, kind, request.round_id, locale)
            if kind == "merge" and request.revision != record.details["revision"]:
                raise merge_game.conflict(locale)
            if record.played_at is not None:
                return round_result(
                    kind,
                    record,
                    replay_outcome(record),
                    game.snapshot(session, character, locale=locale),
                    locale,
                )
            age = now - utc(record.started_at)
            board = memory_game.board(record.details) if kind == "memory" else None
            duration = duration_seconds(kind, record.details)
            if kind != "merge" and age < timedelta(seconds=duration) and not (board and board.finished):
                raise HTTPException(
                    409,
                    say(locale, "倒计时还没结束呢！", "The timer is still running!"),
                )
            if kind != "merge" and age >= ROUND_EXPIRY:
                raise HTTPException(
                    409,
                    say(
                        locale,
                        "这一局已经过期啦，重新开始吧。",
                        "This round has expired. Start a new one.",
                    ),
                )
            require_available(
                today_limits(session, character.user_id, now)[kind], locale
            )
            if kind == "merge":
                rewards = merge_rewards(record.details)
            elif kind == "rhythm":
                rewards = music_rewards(record.details)
                record.details = {**record.details, "best_combo": rewards.best_combo}
            elif board:
                rewards = memory_rewards(len(board.matched) // 2)
            else:
                try:
                    rewards = resolve_targets(
                        kind, target_schedule(kind, record.round_id), request.hits,
                        hunger=character.hunger,
                    )
                except ValueError as error:
                    raise HTTPException(
                        422, say(locale, "有目标不属于这一局。", "A target didn’t belong to this round."),
                    ) from error
                record.details = {"best_combo": rewards.best_combo}

        record.score = rewards.score
        record.coins_earned = rewards.coins
        record.exp_earned = rewards.exp
        record.hunger_earned = rewards.hunger
        record.played_at = now
        secret_awards.arcade(session, character, locale, record)
        participate(session, character.user_id, at=now)
        change_stats(character, {"coins": rewards.coins, "hunger": rewards.hunger})
        gain_experience(character, rewards.exp)
        day = local_date(now)
        track_quest(session, character.user_id, "game", kind, day=day)
        update_diary(session, character, day, DIARY_NOTES[kind])
        session.flush()
        return round_result(
            kind,
            record,
            rewards.outcome,
            game.snapshot(session, character, locale=locale),
            locale,
            move=request.move,
            hutao_move=other,
        )
