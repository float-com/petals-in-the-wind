"""The sole source of new dialogue and interface translations."""

import json
from pathlib import Path

DATA = json.loads(
    (Path(__file__).parent / "data/hutao_lines_2.json").read_text(encoding="utf-8")
)

LINE_COUNTS = {
    **{f"time.{key}": 5 for key in ("morning", "afternoon", "evening", "late")},
    **{f"weather.{key}": 4 for key in ("sun", "rain", "snow", "petals")},
    **{f"season.{key}": 10 for key in ("spring", "summer", "autumn", "winter")},
    **{f"outing.{key}": 8 for key in ("gate", "market", "trail", "river", "inn", "terraces", "cliffs", "pool")},
    **{f"encounter.{key}": 4 for key in ("granny", "lost", "petal", "friend", "windbell", "heron", "conch", "lotus")},
    **{f"homemade.{key}": 3 for key in ("plum_cake", "plum_tea", "tanghulu", "snow_plum")},
    **{f"work.{key}": 6 for key in ("welcome", "books", "patrol")},
    "ghost.daily": 20,
    "ghost.level": 5,
    "ghost.play": 6,
    "anniversary": 3,
    "story4": 20,
    "story5": 20,
}


def bundle(locale):
    return DATA[locale]


def lookup(locale, path, index=None):
    result = bundle(locale)
    for key in path.split("."):
        result = result[key]
    return result if index is None else result[index]


def note_key(path, index=None):
    # Validate at the point where a durable reference is written.
    if not isinstance(lookup("en", path, index), str):
        raise TypeError(f"Expected one text line at {path} index {index}")
    return f"@v2/{path}" + ("" if index is None else f"/{index}")


def render_note(note, locale):
    _, path, *index = note.split("/")
    return lookup(locale, path, int(index[0]) if index else None)


def validate_pair(en, zh, path=""):
    if type(en) is not type(zh):
        raise ValueError(f"Language type mismatch at {path}")
    if isinstance(en, dict):
        if en.keys() != zh.keys():
            raise ValueError(f"Language keys differ at {path}")
        for key in en:
            validate_pair(en[key], zh[key], f"{path}.{key}")
    elif isinstance(en, list):
        if len(en) != len(zh):
            raise ValueError(f"Language lengths differ at {path}")
        for i, (a, b) in enumerate(zip(en, zh)):
            validate_pair(a, b, f"{path}[{i}]")
    elif not isinstance(en, str) or not en.strip() or not zh.strip():
        raise ValueError(f"Empty or invalid text at {path}")


UI_KEYS = {
    "common2": "seasonNames weatherNames periodNames seasonCard nav categories collection seasonEvents awards",
    "gardenUI": "garden kitchen work gardenTip kitchenTip workTip ingredient seed sugar water hawthorn plum seedInfo sugarInfo waterInfo hawthornInfo plum_cake plum_tea tanghulu plum_cakeInfo plum_teaInfo tanghuluInfo welcome books patrol welcomeInfo booksInfo patrolInfo plant harvest cook start claim done busy finished plot empty sprout bud ripe dry buy feed need invalid inUse early missing unavailable cooking plantQuest harvestQuest cookQuest homemadeQuest workQuest wait retry loading stove collected store",
    "tripsUI": "title preview browse back hint gate market trail river inn terraces cliffs pool innEvent terracesEvent cliffsEvent poolEvent innAction terracesAction cliffsAction poolAction windbell heron conch lotus gateEvent marketEvent trailEvent riverEvent gateAction marketAction trailAction riverAction replay granny lost petal friend go left wait empty energy today choose ghost name rename save close feed cookie cake fed full money missing play lock done rules won continue finish invalid expired retry bonus",
    "albumUI": "title camera remaining saved empty favorite unstar remove confirm close full stars missing local storage moods chapters choices names wall locked blocked medal collect trueLine finished again unknown",
}

UI_LENGTHS = {
    "common2.seasonNames": 4,
    "common2.weatherNames": 5,
    "common2.periodNames": 4,
    "common2.seasonCard": 2,
    "common2.nav": 7,
    "common2.categories": 4,
    "common2.collection": 6,
    "common2.seasonEvents": 24,
    "common2.awards": 18,
    "albumUI.moods": 3,
    "albumUI.chapters": 2,
    "albumUI.choices": 4,
    "albumUI.names": 5,
    "albumUI.finished": 3,
}


def validate_catalog():
    validate_pair(DATA["en"], DATA["zh"])
    for section, required in UI_KEYS.items():
        for key in required.split():
            lookup("en", f"{section}.{key}")
    for key, count in (LINE_COUNTS | UI_LENGTHS).items():
        if len(lookup("en", key)) != count:
            raise ValueError(f"Expected {count} entries at {key}")


validate_catalog()
