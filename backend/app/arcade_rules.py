"""Request contracts and deterministic arcade rules. No database queries."""

from dataclasses import dataclass
from datetime import timedelta
from random import Random
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from . import memory_game, merge_game, rhythm
from .models import Move
from .schemas import CharacterView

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


def memory_rewards(pairs: int) -> RoundRewards:
    return RoundRewards(
        outcome="win" if pairs == memory_game.PAIRS else "loss",
        score=pairs, coins=pairs * 4, exp=pairs,
    )


def duration_seconds(kind: GameType, details: dict | None) -> int:
    if kind == "merge":
        return 0
    if kind == "memory":
        return memory_game.SECONDS
    if kind == "rhythm":
        return details["duration"]
    return ROUND_DURATION_SECONDS
