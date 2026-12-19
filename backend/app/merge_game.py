"""Untimed plum puzzle. Only the server moves, spawns and values tiles."""

from random import choice, randrange
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, Field

from .game_text import say
from .i18n import Locale

Direction = Literal["left", "right", "up", "down"]
MOVES = 4096
COINS = (0, 0, 0, 1, 3, 5, 9, 15, 22, 32, 45, 64)


class Slide(BaseModel, extra="forbid"):
    round_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    revision: int = Field(strict=True, ge=0, lt=MOVES)
    direction: Direction


class Board(BaseModel):
    cells: list[int]
    revision: int
    score: int
    highest: int
    state: Literal["playing", "full", "won", "limit"]
    coins: int
    exp: int
    # Destination of each original tile, -1 for a previously empty cell.
    destinations: list[int]


def lines(direction: Direction):
    for i in range(4):
        row = [4 * i + j if direction in ("left", "right") else 4 * j + i for j in range(4)]
        yield row[::-1] if direction in ("right", "down") else row


def shift(cells: list[int], direction: Direction) -> tuple[list[int], int, list[int]]:
    result, destinations = [0] * 16, [-1] * 16
    points = 0
    for row in lines(direction):
        sources = [i for i in row if cells[i]]
        source = 0
        for dest in row:
            if source >= len(sources):
                break
            first = sources[source]
            value = cells[first]
            destinations[first] = dest
            source += 1
            if source < len(sources) and cells[sources[source]] == value:
                destinations[sources[source]] = dest
                value *= 2
                points += value
                source += 1
            result[dest] = value
    return result, points, destinations


def spawn(cells: list[int]) -> None:
    empty = [i for i, cell in enumerate(cells) if not cell]
    cells[choice(empty)] = 4 if randrange(10) == 0 else 2


def deal() -> dict:
    cells = [0] * 16
    spawn(cells)
    spawn(cells)
    return {"cells": cells, "revision": 0, "score": 0, "destinations": []}


def board(details: dict) -> Board:
    cells = details["cells"]
    highest = max(cells)
    rank = highest.bit_length() - 1
    state = "playing"
    if highest >= 2048:
        state = "won"
    elif details["revision"] >= MOVES:
        state = "limit"
    elif 0 not in cells and not any(
        cells[a] == cells[b]
        for direction in ("left", "up")
        for row in lines(direction) for a, b in zip(row, row[1:])
    ):
        state = "full"
    return Board(
        cells=cells, highest=highest, score=details["score"], revision=details["revision"],
        state=state, coins=COINS[rank], exp=max(0, rank - 3),
        destinations=details["destinations"],
    )


def conflict(locale: Locale) -> HTTPException:
    return HTTPException(409, say(locale, "棋盘有新变化，请重新进入。", "The board changed. Reopen the puzzle."))


def advance(details: dict, slide: Slide, locale: Locale) -> dict:
    revision = details["revision"]
    if slide.revision != revision:
        if revision == slide.revision + 1 and details.get("last") == slide.direction:
            return details
        raise conflict(locale)
    if board(details).state != "playing":
        raise HTTPException(409, say(locale, "可以结算这局啦。", "Time to collect this round."))
    cells, points, destinations = shift(details["cells"], slide.direction)
    if cells == details["cells"]:
        return details
    if max(cells) < 2048:
        spawn(cells)
    return {
        "cells": cells, "revision": revision + 1, "score": details["score"] + points,
        "last": slide.direction, "destinations": destinations,
    }
