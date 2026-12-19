"""Build localized views for new, resumed and previously settled rounds."""

from datetime import datetime

from . import memory_game, merge_game, rhythm
from .arcade_rules import (
    GameType, Outcome, ReactionText, RoundResult, StartedRound, duration_seconds,
    memory_rewards, merge_rewards, music_rewards, target_schedule,
)
from .game_clock import utc
from .game_text import say
from .i18n import Locale
from .models import GameRecord, Move
from .schemas import CharacterView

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


def replay_outcome(record: GameRecord) -> Outcome:
    if record.game_type == "rhythm":
        return music_rewards(record.details).outcome
    if record.game_type == "merge":
        return merge_rewards(record.details).outcome
    if record.game_type == "memory":
        return memory_rewards(record.score).outcome
    return "win" if record.score else "loss"


def started_round(record: GameRecord, now: datetime) -> StartedRound:
    assert record.round_id is not None and record.started_at is not None
    kind, details = record.game_type, record.details
    elapsed = int((now - utc(record.started_at)).total_seconds() * 1000)
    return StartedRound(
        round_id=record.round_id,
        duration_seconds=duration_seconds(kind, details),
        elapsed_ms=0 if kind == "merge" else max(0, elapsed),
        targets=target_schedule(kind, record.round_id) if kind in ("ghost", "blossom") else [],
        chart=rhythm.view(details) if kind == "rhythm" else None,
        memory=memory_game.board(details) if kind == "memory" else None,
        merge=merge_game.board(details) if kind == "merge" else None,
    )
