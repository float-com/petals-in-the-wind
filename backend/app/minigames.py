from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from math import ceil
from random import Random, choice
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import game, memory_game, merge_game, rhythm, secret_awards
from .db import SessionLocal
from .game_text import say
from .i18n import Locale, RequestLocale
from .life_records import participate
from .models import GameRecord, Move
from .quest_rules import track_quest
from .schemas import CharacterView

router = APIRouter(prefix="/api/games", tags=["minigames"])

GameType = Literal["ghost", "rps", "blossom", "memory", "rhythm", "merge"]
TimedGame = Literal["ghost", "blossom"]
Outcome = Literal["win", "loss", "draw"]

DAILY_LIMITS: dict[GameType, int] = {"ghost": 5, "rps": 10, "blossom": 5, "memory": 5, "rhythm": 3, "merge": 3}
GHOST_COOLDOWN = timedelta(hours=1)
ROUND_DURATION_SECONDS = 30
ROUND_EXPIRY = timedelta(minutes=2)
TARGET_COUNT = 20
MOVES: tuple[Move, ...] = ("rock", "paper", "scissors")
DIARY_NOTES = {
    "ghost": "完成了一局抓小幽灵",
    "rps": "和小胡桃猜了一局拳",
    "blossom": "完成了一局梅花收集",
    "memory": "完成了一局梅花记忆翻翻乐",
    "rhythm": "奏完一曲檐下节拍灯笼",
    "merge": "玩了一局往生幽幽合合成",
}


class GameLimit(BaseModel):
    game_type: GameType
    remaining: int
    limit: int
    cooldown_seconds: int


class GamesToday(BaseModel):
    games: list[GameLimit]


class Target(BaseModel):
    id: str
    offset_ms: int
    duration_ms: int
    x: int
    y: int


class StartRound(BaseModel, extra="forbid"):
    game_type: Literal["ghost", "blossom", "memory", "rhythm", "merge"]
    difficulty: rhythm.Difficulty | None = None
    request_id: UUID | None = None

    @model_validator(mode="after")
    def chart_options(self) -> "StartRound":
        music = self.game_type == "rhythm"
        needs_id = self.game_type in ("rhythm", "merge")
        if music != (self.difficulty is not None) or needs_id != (self.request_id is not None):
            raise ValueError("Unexpected or missing round options.")
        return self


class StartedRound(BaseModel):
    round_id: str
    duration_seconds: int
    elapsed_ms: int
    targets: list[Target]
    memory: memory_game.Board | None = None
    chart: rhythm.Chart | None = None
    merge: merge_game.Board | None = None


class PlayRound(BaseModel, extra="forbid"):
    game_type: GameType
    round_id: str | None = Field(default=None, min_length=32, max_length=32)
    revision: int | None = Field(None, strict=True, ge=1, le=merge_game.MOVES)
    hits: list[str] = Field(default_factory=list, max_length=TARGET_COUNT)
    move: Move | None = None
    request_id: UUID | None = None

    @model_validator(mode="after")
    def matches_game_type(self) -> "PlayRound":
        if (self.game_type == "merge") != (self.revision is not None):
            raise ValueError("Only Wisp Merge requires a board revision.")
        if self.game_type == "rps":
            if self.move is None or self.request_id is None or self.hits or self.round_id is not None:
                raise ValueError("This game requires a move and a request ID.")
        elif (
            self.round_id is None
            or (self.game_type in ("memory", "rhythm", "merge") and self.hits)
            or self.move is not None
            or self.request_id is not None
        ):
            raise ValueError("This game requires a round ID.")
        return self


class ReactionText(BaseModel):
    zh: str
    en: str


class RoundResult(BaseModel):
    game_type: GameType
    score: int
    best_combo: int
    coins_earned: int
    exp_earned: int
    hunger_earned: int
    outcome: Outcome
    move: Move | None = None
    hutao_move: Move | None = None
    message: str
    message_translations: ReactionText
    grades: rhythm.Score | None = None
    merge: merge_game.Board | None = None
    character: CharacterView


@dataclass(frozen=True)
class RoundRewards:
    outcome: Outcome
    score: int = 0
    coins: int = 0
    exp: int = 0
    hunger: int = 0
    best_combo: int = 0


REACTIONS: dict[Outcome, tuple[tuple[str, str], ...]] = {
    "win": (
        (
            "好利落！今晚的巡逻队长就定你啦。",
            "Quick work! You’re captain of tonight’s patrol.",
        ),
        (
            "哎呀，你这双手是跟梅花学过功夫吗？",
            "Ooh, did the plum blossoms teach your fingers kung fu?",
        ),
        (
            "得给你鼓掌！小幽灵也鼓了，就是听不见。",
            "Bravo! The ghost clapped too. Hard to hear, though.",
        ),
        (
            "好身手！下回我得把我的绝招从枕头底下翻出来。",
            "Nice moves! Next time I’m digging my secret trick out from under my pillow.",
        ),
    ),
    "loss": (
        (
            "嘿嘿，差一点！我把那一点藏在袖子里了。",
            "Hehe, so close! I hid that last little bit up my sleeve.",
        ),
        (
            "输一局怎么啦？我的帽子也总输给大风。",
            "One loss? My hat loses to a strong breeze all the time.",
        ),
        (
            "这局先记在小幽灵账上。下局再来讨回来！",
            "Put this one on the ghost’s tab. You can collect next round!",
        ),
        (
            "别愣着呀，我连笑话都还攒着等你翻盘呢。",
            "Chin up! I’m saving my best joke for your comeback.",
        ),
    ),
    "draw": (
        (
            "这么有默契？下回咱俩一起吓小幽灵！",
            "That in sync? Next time let’s sneak up on the ghost together!",
        ),
        (
            "平局！我宣布，双方各得半个梅花糕的荣誉。",
            "A draw! I award each side half a plum cake’s worth of glory.",
        ),
    ),
}


def now_utc() -> datetime:
    return datetime.now(UTC)


def as_utc(value: datetime) -> datetime:
    return value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)


def today_limits(
    session: Session, user_id: int, now: datetime
) -> dict[GameType, GameLimit]:
    day = game.local_date(now)
    start = datetime.combine(day, time.min, game.LOCAL_ZONE).astimezone(UTC)
    end = datetime.combine(
        day + timedelta(days=1), time.min, game.LOCAL_ZONE
    ).astimezone(UTC)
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
        max(0, ceil((as_utc(latest_ghost) + GHOST_COOLDOWN - now).total_seconds()))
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


def target_schedule(kind: TimedGame, round_id: str) -> list[Target]:
    rng = Random(round_id)
    return [
        Target(
            id=f"{round_id}-{index}",
            offset_ms=550 + index * 1410 + rng.randrange(220),
            duration_ms=rng.randrange(800, 1200)
            if kind == "ghost"
            else rng.randrange(1100, 1450),
            x=rng.randrange(9, 92),
            y=rng.randrange(12, 80),
        )
        for index in range(TARGET_COUNT)
    ]


def resolve_targets(
    kind: TimedGame, targets: list[Target], hits: list[str], *, hunger: int
) -> RoundRewards:
    unique_hits = set(hits)
    if not unique_hits <= {target.id for target in targets}:
        raise ValueError("Unknown target.")
    score = len(unique_hits)
    outcome: Outcome = "win" if score else "loss"
    # Use server-scheduled order. Repeated or shuffled hit IDs can't inflate
    # a streak, and every skipped target breaks the chain.
    combo = best = bonus = 0
    for target in targets:
        combo = combo + 1 if target.id in unique_hits else 0
        best = max(best, combo)
        bonus += int(combo >= 3)
    if kind == "ghost":
        return RoundRewards(
            outcome=outcome, score=score, coins=(score + bonus) * 5, exp=score * 2,
            best_combo=best,
        )
    return RoundRewards(
        outcome=outcome, score=score, coins=(score + bonus) * 3,
        hunger=min(score, 100 - hunger), best_combo=best,
    )


def resolve_rps(move: Move, hutao_move: Move) -> RoundRewards:
    if move == hutao_move:
        return RoundRewards(outcome="draw", coins=5)
    if (MOVES.index(move) - MOVES.index(hutao_move)) % len(MOVES) == 1:
        return RoundRewards(outcome="win", score=1, coins=10, exp=3)
    return RoundRewards(outcome="loss", exp=1)


def round_result(
    kind: GameType,
    record: GameRecord,
    outcome: Outcome,
    character: CharacterView,
    locale: Locale,
    *,
    move: Move | None = None,
    hutao_move: Move | None = None,
) -> RoundResult:
    lines = REACTIONS[outcome]
    zh, en = lines[record.id % len(lines)]
    return RoundResult(
        game_type=kind,
        score=record.score,
        best_combo=(record.details or {}).get("best_combo", 0),
        coins_earned=record.coins_earned,
        exp_earned=record.exp_earned,
        hunger_earned=record.hunger_earned,
        outcome=outcome,
        move=move,
        hutao_move=hutao_move,
        message=say(locale, zh, en),
        message_translations=ReactionText(zh=zh, en=en),
        grades=rhythm.score(record.details) if kind == "rhythm" else None,
        merge=merge_game.board(record.details) if kind == "merge" else None,
        character=character,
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
                        or as_utc(prior.started_at) <= now - ROUND_EXPIRY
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


def started_round(record: GameRecord, now: datetime) -> StartedRound:
    assert record.round_id is not None and record.started_at is not None
    if record.game_type == "merge":
        return StartedRound(
            round_id=record.round_id, duration_seconds=0, elapsed_ms=0, targets=[],
            merge=merge_game.board(record.details),
        )
    memory = record.game_type == "memory"
    chart = rhythm.view(record.details) if record.game_type == "rhythm" else None
    duration = memory_game.SECONDS if memory else ROUND_DURATION_SECONDS
    return StartedRound(
        round_id=record.round_id,
        duration_seconds=record.details["duration"] if chart else duration,
        chart=chart,
        elapsed_ms=int((now - as_utc(record.started_at)).total_seconds() * 1000),
        targets=[] if memory or chart else target_schedule(record.game_type, record.round_id),
        memory=memory_game.board(record.details) if memory else None,
    )


def get_round(session, user_id: int, kind: GameType, round_id: str, locale: Locale) -> GameRecord:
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
        age = now - as_utc(record.started_at)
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
        age = now_utc() - as_utc(record.started_at)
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


def merge_rewards(details) -> RoundRewards:
    board = merge_game.board(details)
    return RoundRewards(
        outcome="win" if board.highest >= 64 else "draw" if board.highest >= 8 else "loss",
        score=board.score, coins=board.coins, exp=board.exp,
    )


def music_rewards(details) -> RoundRewards:
    result = rhythm.score(details)
    hits = result.perfect + result.good
    return RoundRewards(
        outcome="win" if hits > result.miss else "draw" if hits == result.miss else "loss",
        score=result.perfect * 100 + result.good * 60,
        coins=hits + (5 if not result.miss else 0),
        exp=result.perfect // 4, best_combo=result.combo,
    )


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
                win = record.score == memory_game.PAIRS if kind == "memory" else bool(record.score)
                outcome = music_rewards(record.details).outcome if kind == "rhythm" else ("win" if win else "loss")
                if kind == "merge":
                    outcome = merge_rewards(record.details).outcome
                return round_result(
                    kind,
                    record,
                    outcome,
                    game.snapshot(session, character, locale=locale),
                    locale,
                )
            age = now - as_utc(record.started_at)
            board = memory_game.board(record.details) if kind == "memory" else None
            duration = memory_game.SECONDS if board else ROUND_DURATION_SECONDS
            if kind == "rhythm":
                duration = record.details["duration"]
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
                pairs = len(board.matched) // 2
                rewards = RoundRewards(
                    outcome="win" if pairs == memory_game.PAIRS else "loss",
                    score=pairs, coins=pairs * 4, exp=pairs,
                )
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
        game.change_stats(character, {"coins": rewards.coins, "hunger": rewards.hunger})
        game.gain_experience(character, rewards.exp)
        day = game.local_date(now)
        track_quest(session, character.user_id, "game", kind, day=day)
        game.update_diary(session, character, day, DIARY_NOTES[kind])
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
