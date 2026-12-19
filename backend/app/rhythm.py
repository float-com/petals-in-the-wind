"""Server-authored, monophonic pentatonic charts and one receipt per beat."""

from random import Random
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

from .game_text import say

Difficulty = Literal["calm", "flurry"]
Grade = Literal["perfect", "good", "miss"]
# Milliseconds from issuing the round. Even the fastest windows never overlap.
WINDOWS = {"calm": (68, 148), "flurry": (48, 108)}
LAG_MS = 1800
EARLY_MS = 100

# Four phrases. Ornament the off-beats of the second arrangement with passing notes.
MELODY = (
    (0, 1, 2, 4, 3, 2, 1, 0),
    (2, 4, 5, 6, 5, 4, 2, 3),
    (4, 5, 7, 6, 4, 3, 4, 2),
    (1, 3, 4, 3, 2, 1, 0, 5),
)
LANES = (
    (0, 1, 2, 3, 2, 1, 0, 1),
    (1, 2, 3, 2, 3, 1, 0, 2),
    (2, 0, 3, 1, 3, 0, 1, 2),
    (0, 2, 3, 1, 2, 1, 0, 3),
)


class Note(BaseModel):
    at: int
    lane: int
    pitch: int


class Chart(BaseModel):
    difficulty: Difficulty
    bpm: int
    perfect_ms: int
    good_ms: int
    notes: list[Note]
    grades: dict[int, Grade]


class Score(BaseModel):
    difficulty: Difficulty
    perfect: int
    good: int
    miss: int
    combo: int


class Tap(BaseModel):
    model_config = ConfigDict(extra="forbid")
    round_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    index: int = Field(ge=0, lt=48, strict=True)
    lane: int = Field(ge=0, le=3, strict=True)
    offset_ms: int = Field(ge=0, le=23000, strict=True)


def compose(difficulty: Difficulty, round_id: str) -> dict:
    fast = difficulty == "flurry"
    beat = 500 if fast else 625
    rng = Random(round_id)
    notes = []
    for phrase, melody in enumerate(MELODY):
        mirror = rng.randrange(2)
        for i, pitch in enumerate(melody):
            at = (4 + phrase * 8 + i) * beat
            lane = LANES[phrase][i]
            lane = 3 - lane if mirror else lane
            notes.append({"at": at, "lane": lane, "pitch": pitch})
            if fast and i in (0, 2, 3, 6):
                direction = 1 if pitch < melody[i + 1] else -1
                notes.append({"at": at + beat // 2, "lane": 3 - lane,
                              "pitch": max(0, min(7, pitch + direction))})
    perfect, good = WINDOWS[difficulty]
    return {"difficulty": difficulty, "bpm": 120 if fast else 96, "notes": notes, "taps": {},
            "perfect_ms": perfect, "good_ms": good, "duration": 19 if fast else 23}


def classify(chart, note, lane, offset) -> Grade:
    gap = abs(offset - note["at"])
    if lane != note["lane"] or gap > chart["good_ms"]:
        return "miss"
    return "perfect" if gap <= chart["perfect_ms"] else "good"


def view(details: dict) -> Chart:
    grades = {int(i): classify(details, details["notes"][int(i)], *tap)
              for i, tap in details["taps"].items()}
    return Chart(**details, grades=grades)


def register(details: dict, tap: Tap, elapsed_ms: int, locale) -> tuple[dict, Grade]:
    if tap.index >= len(details["notes"]):
        raise HTTPException(422, say(locale, "谱子上没有这一拍。", "That beat is not in this song."))
    note = details["notes"][tap.index]
    value = [tap.lane, tap.offset_ms]
    key = str(tap.index)
    previous = details["taps"].get(key)
    grade = classify(details, note, *value)
    if previous is not None:
        if previous != value:
            raise HTTPException(409, say(locale, "这一拍已落定。", "That beat has already been judged."))
        return details, grade
    if abs(tap.offset_ms - note["at"]) > details["good_ms"]:
        raise HTTPException(422, say(locale, "落点超出了这一拍的范围。", "Offset outside this beat’s window."))
    if not -EARLY_MS <= elapsed_ms - tap.offset_ms <= LAG_MS:
        raise HTTPException(409, say(locale, "这一拍没能及时送达。", "This beat arrived outside the song clock."))
    # A wrong lane consumes the same window as a hit. Retries cannot upgrade a grade.
    return {**details, "taps": {**details["taps"], key: value}}, grade


def score(details: dict) -> Score:
    chart = view(details)
    perfect = good = combo = best = 0
    for i in range(len(chart.notes)):
        grade = chart.grades.get(i, "miss")
        perfect += int(grade == "perfect")
        good += int(grade == "good")
        combo = 0 if grade == "miss" else combo + 1
        best = max(combo, best)
    return Score(difficulty=chart.difficulty, perfect=perfect, good=good,
                 miss=len(chart.notes) - perfect - good, combo=best)
