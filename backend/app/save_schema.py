"""Only game-owned rows can cross machines. Account and quota rows never do."""

import re
from collections import Counter
from datetime import date, datetime
from typing import get_args
from uuid import UUID

from sqlalchemy import JSON, Boolean, Date, DateTime, Integer, String, UniqueConstraint

from . import (
    catalog, curios, styling, focus, gallery, gardenwork, memory_game, merge_game, poetry, rhythm, v2progress,
)
from .db import Base
from .game_text import localized_diary
from .inventory import PRODUCTS
from .life_records import Category, STAGES
from .life_text import label, PROMISES
from .quest_rules import QUESTS
from .save_format import MAX_ROWS, require
from .v2data import bundle, render_note

# Gifted bouquets share the collection table, outside the stamp catalogue.
BOUQUETS = get_args(gardenwork.Tie.model_fields["pair"].annotation)
COLLECTIBLES = {**v2progress.COLLECTION, "bouquet": BOUQUETS}

# Explicit opt-in, including for future migrations. Parent rows precede their dependants.
NAMES = """
achievements almanac bond_days calendar_days character chats collections curio_cabinets
daily_quests diary events flower_boxes game_records garden_plots ghost_pet items
kitchen_recipes life_memories life_profiles life_visits look_presets outings photos poetry_books
return_promises room_layout room_presets season_keepsakes shop_items spend_receipts story_endings
story_progress story_trails study_sessions work_orders player_titles wall_galleries
""".split()


def tables():
    return [Base.metadata.tables[name] for name in NAMES]


def fields(table):
    # The photo number is just a reference inside the archive. Never insert it.
    return [c for c in table.c if c.name != "user_id" and (c.name != "id" or table.name == "photos")]


def timestamp(value):
    dt = datetime.fromisoformat(value)
    require(dt.tzinfo is not None and 2000 <= dt.year <= 2200)
    return dt


def day(value):
    d = date.fromisoformat(value)
    require(2000 <= d.year <= 2200 and d.isoformat() == value)
    return d


def value_for(column, value):
    kind = column.type
    if value is None:
        require(column.nullable)
    elif isinstance(kind, DateTime):
        return timestamp(value)
    elif isinstance(kind, Date):
        return day(value)
    elif isinstance(kind, Boolean):
        require(type(value) is bool)
    elif isinstance(kind, Integer):
        require(type(value) is int and -2**31 <= value < 2**31)
    elif isinstance(kind, String):
        require(type(value) is str and len(value) <= (kind.length or 1048576))
    elif isinstance(kind, JSON):
        if column.name in {"activities", "anniversaries", "notes", "categories"}:
            require(type(value) is list and all(type(item) is str for item in value))
        else:
            require(type(value) is dict)
    else:
        raise ValueError("Unsupported save field")
    return value


def validate_game(row):
    kind, data = row["game_type"], row["details"]
    require(kind in {"merge", "memory", "rhythm", "ghost", "blossom", "rps"})
    require(row["round_id"] is None or re.fullmatch("[a-f0-9]{32}", row["round_id"]))
    require(all(row[k] >= 0 for k in ("score", "coins_earned", "hunger_earned", "exp_earned")))
    if data is None:
        require(kind not in {"merge", "memory", "rhythm"})
        return
    require(type(data.get("best_combo", 0)) is int)
    if kind == "merge":
        cells = data["cells"]
        require(isinstance(cells, list) and len(cells) == 16 and any(cells))
        require(data.keys() <= {"cells", "score", "revision", "destinations", "last"})
        require(type(data["score"]) is int and 0 <= data["score"] < 2**31)
        require(data.get("last") in (None, "up", "down", "left", "right"))
        require(all(type(n) is int and n in (0, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048)
                    for n in cells))
        require(type(data["revision"]) is int and 0 <= data["revision"] <= merge_game.MOVES)
        require(isinstance(data["destinations"], list) and len(data["destinations"]) in (0, 16))
        require(all(type(i) is int and -1 <= i < 16 for i in data["destinations"]))
        merge_game.board(data)
    elif kind == "memory":
        deck, flips = data["deck"], data["flips"]
        require(type(deck) is list and type(flips) is list and data.keys() == {"deck", "flips"})
        require(len(deck) == 12 and set(Counter(deck).values()) == {2})
        require(len(flips) <= memory_game.MAX_FLIPS and all(type(i) is int and 0 <= i < 12 for i in flips))
        for face in deck:
            memory_game.face(face)
        memory_game.board(data)
    elif kind == "rhythm":
        require(data["difficulty"] in rhythm.WINDOWS and row["round_id"])
        chart = rhythm.compose(data["difficulty"], row["round_id"])
        require(all(data[k] == v for k, v in chart.items() if k != "taps"))
        require(data.keys() <= chart.keys() | {"best_combo"} and isinstance(data["taps"], dict))
        for key, tap in data["taps"].items():
            require(key == str(int(key)) and 0 <= int(key) < len(chart["notes"]))
            require(len(tap) == 2 and all(type(n) is int for n in tap))
            require(0 <= tap[0] <= 3 and 0 <= tap[1] <= 23000)
        rhythm.score(data)
    else:
        require(data.keys() <= {"best_combo"})


def validate_stories(state):
    for row in state["story_progress"]:
        require(row["chapter"] in (1, 2, 3))
        require(row["finished_at"] is None or row["unlocked"])
    for row in state["story_endings"]:
        n, branch = row["chapter"], row["branch"]
        if n in (4, 5):
            require(branch in ("open", "a", "b") or (n == 5 and branch == "true"))
        elif n in (9, 13, 17):
            require(branch == "finish" or (n != 9 and branch == "hidden"))
        else:
            require(6 <= n < 17)
            require(branch in ("a", "b", "secret") or (n < 9 and branch in ("latest:a", "latest:b")))
    for row in state["story_trails"]:
        require(row["revision"] >= 0 and 0 <= row["changes"] <= 48)
        require(row["book"] in ("fireflies", "lanterns") and re.fullmatch("[ab]{0,3}", row["choices"]))
    for row in state["return_promises"]:
        require(row["kind"] in PROMISES)


def validate_diary(state):
    for row in state["diary"]:
        # Old entries may have plain text only. Newer ones use durable paths
        # into both translation packs. Check them before replacing a save.
        for locale in ("zh", "en"):
            for note in row["notes"]:
                if note.startswith("@v2/"):
                    require(isinstance(render_note(note, locale), str))
            localized_diary(row["content"], row["notes"], locale)
    for row in state["life_profiles"]:
        require(row["nickname"].isprintable())
        require(1 <= row["stage"] <= len(STAGES))
        require(set(row["categories"]) <= set(get_args(Category)))
    for row in state["bond_days"]:
        require(set(row["activities"]) <= set(get_args(Category)))
    for row in state["life_memories"]:
        require(row["count"] > 0 and row["first_at"] <= row["last_at"])
        for locale in ("zh", "en"):
            require(type(label(row["kind"], row["key"], locale)) is str)


def validate_activities(state):
    for row in state["daily_quests"]:
        require(row["quest_code"] in QUESTS and row["progress"] >= 0)
        require(not row["claimed"] or row["completed"])
    for row in state["ghost_pet"]:
        require(row["level"] >= 1 and 0 <= row["exp"] < 100 and 0 <= row["feed_count"] <= 3)
        require(0 <= row["mood"] <= 100 and 0 <= row["hunger"] <= 100)
    for row in state["flower_boxes"]:
        require(row["snow"] >= 0 and row["ink"] >= 0 and row["revision"] >= 0)
        require(0 <= row["rare_count"] <= gardenwork.RARE_LIMIT)
        require(row["pair"] in (None, *BOUQUETS))
        require(row["displayed_on"] is None or
                (row["pair"] is not None and row["displayed_on"] in gardenwork.TABLES))
    for row in state["study_sessions"]:
        require(row["state"] in ("paused", "running", "finished", "stopped"))
        require(str(UUID(row["token"])) == row["token"] and row["revision"] >= 0)
        require(0 <= row["remaining"] <= focus.DURATION and 0 <= row["rewards"] <= focus.LIMIT)
        if row["reward_day"]:
            day(row["reward_day"])
    for row in state["outings"]:
        require(row["location"] in bundle("en")["outing"] and 0 <= row["line"] < 8)
        if row["encounter"] is None:
            require(row["encounter_line"] is None)
        else:
            # Seasonal stamps share the collection category, but have no outing text.
            require(row["encounter"] in bundle("en")["encounter"] and 0 <= row["encounter_line"] < 4)


def validate_progress(state):
    require(len(state["character"]) == 1)
    player = state["character"][0]
    require(player["outfit"] in catalog.OUTFITS and player["background"] in catalog.BACKGROUNDS)
    require(player["language"] in {"zh", "en"} and 1 <= player["level"] < 2**31 - 1)
    require(0 <= player["exp"] <= 99 and player["coins"] >= 0 and player["streak"] >= 0)
    require(all(0 <= player[key] <= 100 for key in ("mood", "energy", "hunger", "intimacy")))
    for expiry in player["cooldown_until"].values():
        timestamp(expiry)
    for row in state["curio_cabinets"]:
        require(row["revision"] >= 0 and 0 <= row["edits"] <= 100)
        owned = row["owned"]
        require(owned.keys() <= curios.PRICES.keys())
        require(all(row[key] is None or row[key] in owned for key in ("carry", "display", "secondary")))
        require(row["secondary"] is None or row["display"] != row["secondary"])
        require(0 <= row["care_days"] <= 100000 and (row["care_days"] == 0) == (row["polished_on"] is None))
        for when in owned.values():
            timestamp(when)
    for row in state["almanac"]:
        for value in row["milestones"].values():
            day(value)
        for key, value in row["counts"].items():
            if key == "last_work":
                day(value)
            else:
                require(type(value) is int and value >= 0)
    for row in state["season_keepsakes"]:
        require(0 <= row["unlocked"] < (1 << len(v2progress.SEASONS)))
        require(row["ornament"] in ("", *v2progress.SEASONS))
        require(row["forecast"] in (None, *v2progress.WEATHER))
        require(row["fortune"] is None or 0 <= row["fortune"] < 8)
    for row in state["calendar_days"]:
        require(row["weather"] in v2progress.WEATHER)
    for row in state["chats"]:
        require(row["role"] in ("user", "assistant") and row["engine"] in (None, "deepseek", "local"))
        require(row["emotion"] in (None, "warm", "calm", "shy", "happy", "sleepy"))
    validate_diary(state)
    validate_stories(state)
    for row in state["events"]:
        require(row["event_code"] in catalog.EVENTS)
        require(row["choice"] is None or row["choice"] in catalog.EVENTS[row["event_code"]].choices)
    validate_activities(state)
    for row in state["collections"]:
        require(row["key"] in COLLECTIBLES[row["type"]])
    for row in state["shop_items"]:
        item = row["item_code"]
        expected = "ingredient" if item == "plum" else PRODUCTS[item].item_type
        require(row["item_type"] == expected and row["owned"] >= 0)
        require(expected != "furniture" or row["owned"] <= 1)
    from .room_plans import validate_design
    furniture = {r["item_code"] for r in state["shop_items"] if r["item_type"] == "furniture" and r["owned"]}
    originals = {row["token"] for row in state["photos"] if not row["deleted"]}
    curios_owned = state["curio_cabinets"][0]["owned"] if state["curio_cabinets"] else {}
    outfits = {r["name"] for r in state["items"] if r["item_type"] == "outfit" and r["owned"]}
    purchases = [r for r in state["items"] if r["item_type"] == "adornment"]
    require(all(r["name"] in styling.PRICES and r["owned"] for r in purchases))
    available = styling.unlocked((r["name"] for r in purchases), {r["code"] for r in state["achievements"]})
    require(0 <= player["style_revision"] < 2**31 - 1)
    require(styling.wearable(player["accessory"], player["aura"], available))
    for plan in state["look_presets"]:
        require(1 <= plan["slot"] <= 6 and 0 < plan["revision"] < 2**31 - 1)
        require(plan["name"].isprintable() and plan["name"].strip())
        require(styling.valid_look(plan, outfits, available, curios_owned))
    for plan in state["room_presets"]:
        require(1 <= plan["slot"] <= 3 and 0 < plan["revision"] < 2**31 - 1)
        require(plan["name"].isprintable() and plan["name"].strip())
        validate_design(plan["design"], furniture, originals, curios_owned)
    for row in state["room_layout"]:
        from .shop import PLACEMENTS
        require(PLACEMENTS[row["furniture_code"]].position == row["position"])
        require(all(row[axis] is None or 0 <= row[axis] <= 100 for axis in ("x", "y")))
    for row in state["garden_plots"]:
        require(1 <= row["plot"] <= 3 and 0 <= row["watered_steps"] <= 7)
        require(row["rare"] in (None, "snow", "ink") and row["quantity"] >= 0)
    for row in state["kitchen_recipes"]:
        require(row["recipe"] in gardenwork.RECIPES)
    for row in state["work_orders"]:
        require(row["type"] in gardenwork.SHIFTS)
        require(row["line"] is None or 0 <= row["line"] < 6)
    for row in state["game_records"]:
        validate_game(row)
    for row in state["poetry_books"]:
        p = row["progress"]
        poetry.book(p)
        require(all(type(n) in (float, int) for n in p.get("recent", [])))
        for k in poetry.PAGES.keys() & p.keys():
            require(type(p[k]["turn"]) is int and type(p[k]["solved"]) is int)
            require(0 <= p[k]["choice"] <= 2 and isinstance(p[k]["result"], dict))
    for row in state["photos"]:
        # Older photo cards can carry a short, non-UUID browser storage key.
        require(row["id"] > 0 and re.fullmatch("[A-Za-z0-9_-]{1,64}", row["token"]))
        require(row["outfit"] in catalog.OUTFITS and row["background"] in catalog.BACKGROUNDS)
        require(styling.wearable(row["accessory"], row["aura"], available))
        require(row["weather"] in v2progress.WEATHER and row["line_id"] in (0, 1, 2))
    active = {row["id"] for row in state["photos"] if not row["deleted"]}
    for row in state["wall_galleries"]:
        require(row["revision"] >= 0 and 0 <= row["edits"] <= gallery.DAILY_CHANGES)
        left, right = row["left_photo_id"], row["right_photo_id"]
        require(left in active | {None} and right in active | {None})
        require((left is None or left != right) and row["rail"] in ("sides", "beam"))
    earned = {row["code"] for row in state["achievements"]}
    require(earned <= catalog.ACHIEVEMENTS.keys())
    for row in state["player_titles"]:
        require(row["code"] is None or row["code"] in earned)


def validate(state):
    require(state.keys() == set(NAMES))
    require(sum(len(rows) for rows in state.values()) <= MAX_ROWS)
    for table in tables():
        rows = state[table.name]
        columns = fields(table)
        keys = {col.name for col in columns}
        require(isinstance(rows, list))
        for row in rows:
            require(type(row) is dict and row.keys() == keys)
            for column in columns:
                row[column.name] = value_for(column, row[column.name])
        # PostgreSQL permits multiple NULLs under a unique constraint.
        for rule in (table.primary_key, *(c for c in table.constraints if isinstance(c, UniqueConstraint))):
            names = [col.name for col in rule.columns if col.name != "user_id"]
            if not set(names) <= keys:
                continue
            seen = set()
            for row in rows:
                key = tuple(row[name] for name in names)
                if None not in key:
                    require(key not in seen)
                    seen.add(key)
    validate_progress(state)
