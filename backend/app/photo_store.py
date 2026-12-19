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
    # The decoder can allocate its whole canvas during Image.open. Reject huge
    # dimensions early, including single-frame animations in extended WebP.
    chunk = data[12:16]
    if chunk == b"VP8 " and len(data) >= 30:
        width = int.from_bytes(data[26:28], "little") & 0x3FFF
        height = int.from_bytes(data[28:30], "little") & 0x3FFF
    elif chunk == b"VP8L" and len(data) >= 25:
        packed = int.from_bytes(data[21:25], "little")
        width, height = (packed & 0x3FFF) + 1, ((packed >> 14) & 0x3FFF) + 1
    elif chunk == b"VP8X" and len(data) >= 30 and not (data[20] & 2):
        width = int.from_bytes(data[24:27], "little") + 1
        height = int.from_bytes(data[27:30], "little") + 1
    else:
        return False
    return 0 < width <= MAX_SIDE and 0 < height <= MAX_SIDE


def validate_webp(data: bytes, locale: str):
    invalid = HTTPException(422, bundle(locale)["albumUI"]["invalidImage"])
    if (data[:4] != b"RIFF" or data[8:12] != b"WEBP"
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
