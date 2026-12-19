"""Immutable room photos. Callers hold the player and photo locks for writes."""

import os
from contextlib import contextmanager
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import HTTPException, Request
from PIL import Image

from .v2data import bundle

IMAGE_LIMIT = 1024 * 1024
PLAYER_LIMIT = 128 * IMAGE_LIMIT
MAX_SIDE = 2048


async def read_upload(request: Request, locale: str) -> bytes:
    ui = bundle(locale)["albumUI"]
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "image/webp":
        raise HTTPException(415, ui["invalidImage"])
    # Bound chunked uploads too, without holding a player lock over the network.
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > IMAGE_LIMIT:
            raise HTTPException(413, ui["tooLarge"])
        data.extend(chunk)
    return bytes(data)


def _bounded_canvas(data: bytes) -> bool:
    # Inspect dimensions before Pillow allocates a canvas. Extended WebP may
    # include transparency and colour profiles, but still needs one still frame.
    offset = 12
    canvas = frame = None
    seen = set()
    while offset < len(data):
        if len(data) - offset < 8:
            return False
        kind = data[offset:offset + 4]
        length = int.from_bytes(data[offset + 4:offset + 8], "little")
        start = offset + 8
        offset = start + length + (length & 1)
        if offset > len(data) or kind in seen:
            return False
        header = data[start:start + min(length, 10)]
        if kind == b"VP8X":
            if seen or length != 10 or header[0] & 2:
                return False
            canvas = (int.from_bytes(header[4:7], "little") + 1,
                      int.from_bytes(header[7:10], "little") + 1)
        elif kind == b"VP8 " and length >= 10 and frame is None:
            frame = (int.from_bytes(header[6:8], "little") & 0x3FFF,
                     int.from_bytes(header[8:10], "little") & 0x3FFF)
        elif kind == b"VP8L" and length >= 5 and frame is None:
            packed = int.from_bytes(header[1:5], "little")
            frame = ((packed & 0x3FFF) + 1, ((packed >> 14) & 0x3FFF) + 1)
        elif not canvas or kind not in {b"ICCP", b"ALPH", b"EXIF", b"XMP "}:
            return False
        seen.add(kind)
    return frame is not None and (not canvas or canvas == frame) and min(frame) > 0 and max(frame) <= MAX_SIDE


def validate_webp(data: bytes, locale: str):
    invalid = HTTPException(422, bundle(locale)["albumUI"]["invalidImage"])
    if (len(data) > IMAGE_LIMIT or data[:4] != b"RIFF" or data[8:12] != b"WEBP"
            or int.from_bytes(data[4:8], "little") + 8 != len(data)
            or not _bounded_canvas(data)):
        raise invalid
    try:
        with Image.open(BytesIO(data), formats=["WEBP"]) as image:
            if max(image.size) > MAX_SIDE or image.is_animated:
                raise invalid
            image.load()
    except (OSError, EOFError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
        raise invalid from exc


@contextmanager
def storage_errors(locale: str):
    try:
        yield
    except OSError as exc:
        raise HTTPException(503, bundle(locale)["albumUI"]["storage"]) from exc


def photo_path(row) -> Path:
    # Neither a filename nor a directory is ever taken from an upload.
    root = Path(os.getenv("HUTAO_PHOTO_DIR", "var/photos")).resolve()
    path = root / str(row.user_id) / f"{row.id}.webp"
    if path.is_symlink() or path.parent.is_symlink() or path.resolve() != path:
        raise OSError("Unexpected link in photo storage")
    return path


def has_image(row) -> bool:
    try:
        return photo_path(row).is_file()
    except OSError:
        return False


def store_image(row, data: bytes, locale: str):
    ui = bundle(locale)["albumUI"]
    with storage_errors(locale):
        path = photo_path(row)
        if path.exists():
            if path.read_bytes() != data:
                raise HTTPException(409, ui["conflict"])
            return
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        used = sum(p.lstat().st_size for p in path.parent.glob("*.webp"))
        if used + len(data) > PLAYER_LIMIT:
            raise HTTPException(413, ui["quota"])
        # Publish only complete images. The same player lock serializes quota checks.
        temp = NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False)
        try:
            with temp:
                temp.write(data)
                temp.flush()
                os.fsync(temp.fileno())
            os.replace(temp.name, path)
        finally:
            Path(temp.name).unlink(missing_ok=True)
