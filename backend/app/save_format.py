"""The portable save is a small, uncompressed ZIP dialect, never extracted to disk."""

import hashlib
import json
import math
import re
import stat
import struct
from datetime import UTC, datetime
from zipfile import ZIP_STORED, ZipFile

from .photo_store import IMAGE_LIMIT, PLAYER_LIMIT, validate_webp

VERSION = "5.9.0"
SCHEMA = "0024"
SUPPORTED = {"5.5.0": "0021", "5.6.0": "0022", "5.7.0": "0023", "5.8.0": "0023", VERSION: SCHEMA}
FORMAT = "petals-local-2"
MAX_IMAGES = 4096
STATE_LIMIT = 16 * IMAGE_LIMIT
MANIFEST_LIMIT = 512 * 1024
PACKAGE_LIMIT = PLAYER_LIMIT + STATE_LIMIT + 2 * IMAGE_LIMIT
MAX_ROWS = 100_000
PHOTO = re.compile(r"photos/([1-9][0-9]{0,9})\.webp")


def require(ok):
    if not ok:
        raise ValueError("Invalid save")


def encode(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"),
                      allow_nan=False, default=lambda d: d.isoformat()).encode("utf-8")


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs))
    return result


def safe_tree(value, depth=0):
    require(depth <= 12)
    if isinstance(value, dict):
        for key, item in value.items():
            require(len(key) <= 100 and key not in {"__proto__", "prototype", "constructor"})
            safe_tree(key, depth + 1)
            safe_tree(item, depth + 1)
    elif isinstance(value, list):
        for item in value:
            safe_tree(item, depth + 1)
    elif isinstance(value, str):
        require("\0" not in value and len(value.encode("utf-8")) <= 1024 * 1024)
    elif type(value) in (int, float):
        require(math.isfinite(value) and abs(value) <= 2**53 - 1)


def decode(data):
    value = json.loads(data.decode("utf-8"), object_pairs_hook=unique)
    require(isinstance(value, dict))
    safe_tree(value)
    return value


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_package(stream, state, photos):
    files = {}
    with ZipFile(stream, "w", compression=ZIP_STORED, allowZip64=False) as package:
        payload = encode(state)
        require(len(payload) <= STATE_LIMIT)
        files["save.json"] = digest(payload)
        package.writestr("save.json", payload)
        total = 0
        for photo_id, data in photos:
            name = f"photos/{photo_id}.webp"
            total += len(data)
            require(total <= PLAYER_LIMIT and len(files) <= MAX_IMAGES)
            require(name not in files and PHOTO.fullmatch(name) and 0 < len(data) <= IMAGE_LIMIT)
            files[name] = digest(data)
            package.writestr(name, data)
        manifest = encode(dict(format=FORMAT, version=VERSION, schema=SCHEMA,
                               created_at=datetime.now(UTC).isoformat(), files=files))
        require(len(manifest) <= MANIFEST_LIMIT)
        package.writestr("manifest.json", manifest)
    require(stream.tell() <= PACKAGE_LIMIT)
    stream.seek(0)


def check_directory(stream):
    # Bound ZipFile's central directory allocation before parsing any entry.
    size = stream.seek(0, 2)
    require(22 <= size <= PACKAGE_LIMIT)
    stream.seek(-22, 2)
    magic, disk, start, count, total, length, offset, comment = struct.unpack(
        "<4s4H2LH", stream.read(22)
    )
    require(magic == b"PK\x05\x06" and disk == start == comment == 0)
    require(2 <= count == total <= MAX_IMAGES + 2)
    require(length <= count * 90 and offset + length == size - 22)
    stream.seek(0)
    return count, offset


def read_package(stream, locale, validate):
    count, end = check_directory(stream)
    with ZipFile(stream) as package:
        require(len(package.infolist()) == count)
        cursor, names, photos, total = 0, set(), {}, 0
        for entry in package.infolist():
            name = entry.filename
            require(name == entry.orig_filename and name not in names)
            require(not entry.extra and not entry.comment and not entry.flag_bits)
            require(entry.compress_type == ZIP_STORED and entry.file_size == entry.compress_size)
            require(stat.S_IFMT(entry.external_attr >> 16) in (0, stat.S_IFREG))
            require(entry.header_offset == cursor)
            # No gaps, alternate local names, hidden extras or data descriptors.
            stream.seek(cursor)
            header = struct.unpack("<4s5H3L2H", stream.read(30))
            require(header[0] == b"PK\x03\x04" and header[2:4] == (0, 0))
            require(header[6:] == (entry.CRC, entry.file_size, entry.file_size, len(name), 0))
            cursor += 30 + len(name) + entry.file_size
            if name == "manifest.json":
                require(0 < entry.file_size <= MANIFEST_LIMIT)
            elif name == "save.json":
                require(0 < entry.file_size <= STATE_LIMIT)
            else:
                match = PHOTO.fullmatch(name)
                require(match and 0 < entry.file_size <= IMAGE_LIMIT)
                total += entry.file_size
                require(total <= PLAYER_LIMIT)
                photos[int(match[1])] = name
            names.add(name)
        require(cursor == end and {"manifest.json", "save.json"} <= names)
        manifest = decode(package.read("manifest.json"))
        require(manifest.keys() == {"format", "version", "schema", "created_at", "files"})
        version = manifest["version"]
        require(isinstance(version, str) and version in SUPPORTED and SUPPORTED[version] == manifest["schema"])
        require(manifest["format"] == (FORMAT if version == VERSION else "petals-local-1"))
        require(datetime.fromisoformat(manifest["created_at"]).tzinfo is not None)
        hashes = manifest["files"]
        require(isinstance(hashes, dict) and hashes.keys() == names - {"manifest.json"})
        data = package.read("save.json")
        require(digest(data) == hashes["save.json"])
        state = decode(data)
        # Verify the original bytes first. Upgrade only known predecessor shapes in memory.
        if version == "5.5.0":
            require("room_presets" not in state)
            state["room_presets"] = []
        if version in ("5.5.0", "5.6.0"):
            for row in state["curio_cabinets"]:
                require(not (row.keys() & {"secondary", "care_days", "polished_on"}))
                row.update(secondary=None, care_days=0, polished_on=None)
        if version != VERSION:
            require("look_presets" not in state)
            state["look_presets"] = []
            for table in ("character", "photos"):
                for row in state[table]:
                    require(not (row.keys() & {"accessory", "aura", "style_revision"}))
                    row.update(accessory=None, aura=None)
                    if table == "character":
                        row["style_revision"] = 0
            require(all(row["item_type"] != "adornment" for row in state["items"]))
        validate(state)
        cards = {row["id"] for row in state["photos"] if not row["deleted"]}
        require(photos.keys() <= cards)
        for name in photos.values():
            image = package.read(name)
            require(digest(image) == hashes[name])
            validate_webp(image, locale)
        return state, photos, {
            "version": version, "created_at": manifest["created_at"],
            "level": state["character"][0]["level"], "diaries": len(state["diary"]),
            "chats": len(state["chats"]), "photos": len(cards), "originals": len(photos),
        }
