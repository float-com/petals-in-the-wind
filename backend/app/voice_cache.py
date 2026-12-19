"""A private, bounded cache of canonical PCM WAV files. No public file routes."""
import asyncio
import io
import os
import re
import stat
import tempfile
import time
import wave
from contextlib import asynccontextmanager
from hashlib import sha256
from pathlib import Path

MAX_AUDIO = 2 * 1024 * 1024
MAX_SECONDS = 40
CACHE_FILE = re.compile(r"[a-f0-9]{64}\.wav")


class Unavailable(Exception):
    pass


def capacity() -> int:
    raw = os.environ.get("TTS_CACHE_MB", "").strip() or "64"
    return min(512, max(2, int(raw))) * 1024 * 1024 if re.fullmatch("[0-9]{1,4}", raw) else 64 * 1024 * 1024


def directory() -> Path:
    setting = os.getenv("HUTAO_TTS_CACHE_DIR", "").strip()
    root = Path(setting) if setting else Path.home() / ".petals" / "tts"
    if not root.is_absolute() or ".." in root.parts or root == root.parent:
        raise Unavailable
    for part in (root, *root.parents):
        if part.is_symlink() or (hasattr(part, "is_junction") and part.is_junction()):
            raise Unavailable
    root.mkdir(parents=True, mode=0o700, exist_ok=True)
    return root


def digest(locale: str, voice: str, text: str) -> str:
    words = sha256(text.encode()).hexdigest()
    return sha256(f"{locale}\0{voice}\0{words}".encode()).hexdigest()


def target(root: Path, key: str) -> Path:
    if not re.fullmatch("[a-f0-9]{64}", key):
        raise Unavailable
    return root / (key + ".wav")


def canonical(data: bytes) -> bytes:
    if (not 44 < len(data) <= MAX_AUDIO or data[:4] != b"RIFF" or data[8:12] != b"WAVE"
            or int.from_bytes(data[4:8], "little") != len(data) - 8):
        raise Unavailable
    try:
        with wave.open(io.BytesIO(data), "rb") as sound:
            channels, width, rate, frames, fmt, _ = sound.getparams()
            if (channels not in (1, 2) or width != 2 or not 8000 <= rate <= 48000 or fmt != "NONE"
                    or not rate // 20 <= frames <= rate * MAX_SECONDS):
                raise Unavailable
            samples = sound.readframes(frames)
            if len(samples) != frames * channels * width:
                raise Unavailable
        # Strip optional chunks (comments, artwork, vendor metadata) before saving or serving.
        output = io.BytesIO()
        with wave.open(output, "wb") as dest:
            dest.setparams((channels, width, rate, frames, "NONE", ""))
            dest.writeframes(samples)
        return output.getvalue()
    except (EOFError, ValueError, wave.Error, OSError) as exc:
        raise Unavailable from exc


def regular(path: Path) -> bool:
    st = path.lstat()
    return stat.S_ISREG(st.st_mode) and st.st_nlink == 1


def read(root: Path, key: str) -> bytes | None:
    path = target(root, key)
    try:
        if not regular(path):
            raise Unavailable
        fd = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0))
        with os.fdopen(fd, "rb") as src:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                raise Unavailable
            data = src.read(MAX_AUDIO + 1)
        try:
            return canonical(data)
        except Unavailable:
            return None
    except FileNotFoundError:
        return None


def commit(root: Path, key: str, data: bytes) -> None:
    """Caller holds the store mutex. Evict oldest entries before the atomic rename."""
    path = target(root, key)
    entries = []
    try:
        for item in root.iterdir():
            if CACHE_FILE.fullmatch(item.name):
                if not regular(item):
                    raise Unavailable
                info = item.stat()
                if item != path:
                    entries.append((info.st_mtime_ns, item, info.st_size))
            elif re.fullmatch(r"\.voice-[a-zA-Z0-9_-]+\.part", item.name) and regular(item):
                # A writer that died while holding the exclusive store lock.
                item.unlink()
        total = sum(x[2] for x in entries) + len(data)
        maximum = capacity()
        for _, item, size in sorted(entries):
            if total <= maximum:
                break
            item.unlink()
            total -= size
        if total > maximum:
            raise Unavailable
        if path.exists():
            path.unlink()  # A corrupt entry, already checked above.
        temp = tempfile.NamedTemporaryFile(dir=root, prefix=".voice-", suffix=".part", delete=False)
        try:
            with temp:
                temp.write(data)
                temp.flush()
                os.fsync(temp.fileno())
            os.replace(temp.name, path)
        finally:
            Path(temp.name).unlink(missing_ok=True)
    except OSError as exc:
        raise Unavailable from exc


def try_lock(fd: int) -> bool:
    try:
        if os.name == "nt":
            import msvcrt
            os.lseek(fd, 0, os.SEEK_SET)
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except (BlockingIOError, PermissionError):
        return False


@asynccontextmanager
async def exclusive(root: Path, key: str | None = None):
    # Fixed number of lock files, released by the OS even after a worker crash.
    slot = "store" if key is None else str(int(key[:2], 16) % 64)
    path = root / (".lock-" + slot)
    if path.is_symlink() or path.exists() and not regular(path):
        raise Unavailable
    fd = os.open(path, os.O_RDWR | os.O_CREAT | getattr(os, "O_NOFOLLOW", 0), 0o600)
    try:
        deadline = time.monotonic() + 10
        while not try_lock(fd):
            if time.monotonic() >= deadline:
                raise Unavailable
            await asyncio.sleep(.05)
        yield
    finally:
        os.close(fd)
