"""Only a saved assistant reply belonging to the current player can be voiced."""
import os
import re
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Response
from pydantic import BaseModel, StrictBool
from sqlalchemy import select
from starlette.concurrency import run_in_threadpool

from . import provider_http as http, voice_cache as cache
from .auth import invite_required
from .chat import reply_locale
from .db import SessionLocal
from .game import lock_player
from .game_clock import local_date, utc
from .game_text import say
from .i18n import RequestLocale
from .models import Chat, VoiceBudget

router = APIRouter(prefix="/api/voice", tags=["voice"])
MAX_REQUESTS = 30


class Speak(BaseModel, extra="forbid"):
    consent: StrictBool


def daily_limit() -> int:
    raw = os.getenv("TTS_DAILY_LIMIT", "").strip()
    if not raw:
        return 30 if invite_required() else 120
    return min(1000, int(raw)) if re.fullmatch("[0-9]{1,5}", raw) else 0


def configuration() -> tuple[http.Provider, str] | None:
    endpoint = os.getenv("TTS_ENDPOINT", "").strip()
    voice = os.getenv("TTS_VOICE", "").strip()
    model = os.getenv("TTS_MODEL", "").strip() or "tts-1"
    key = os.getenv("TTS_API_KEY", "").strip()
    cfg = http.provider(endpoint, key, model)
    if (cfg and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_:.-]{0,79}", voice)
            and ".." not in voice and not http.sensitive(voice) and daily_limit()):
        return cfg, voice
    return None


@router.get("")
def status() -> dict:
    with SessionLocal.begin() as db:
        row = db.get(VoiceBudget, lock_player(db))
        used = row.used if row and row.day == local_date() else 0
        limit = daily_limit() if configuration() else 0
        return {"available": limit > 0, "remaining": max(0, limit - used), "limit": limit}


def throttled(locale: str) -> HTTPException:
    return HTTPException(429, say(locale, "语音先歇一会儿，仍可用轻音拟声。",
                                 "Voice is taking a break. Chimes are still available."))


def lookup(message_id: int, locale: str) -> tuple[int, str]:
    with SessionLocal.begin() as db:
        uid = lock_player(db)
        line = db.scalar(select(Chat.content).where(
            Chat.user_id == uid, Chat.id == message_id, Chat.role == "assistant"))
        if not line or len(line) > 500 or http.sensitive(line) or any(ord(c) < 32 and c != "\n" for c in line):
            raise HTTPException(404, say(locale, "这句回复无法播放。", "This reply is unavailable."))
        row = db.get(VoiceBudget, uid)
        now = datetime.now(UTC)
        if row is None:
            row = VoiceBudget(user_id=uid, day=local_date(now), used=0, window=now, requests=0)
            db.add(row)
        if utc(row.window) + timedelta(minutes=1) <= now:
            row.window, row.requests = now, 0
        if row.requests >= MAX_REQUESTS:
            raise throttled(locale)
        row.requests += 1
        return uid, line


def reserve(uid: int, message_id: int, line: str, locale: str) -> None:
    with SessionLocal.begin() as db:
        if (lock_player(db) != uid or line != db.scalar(select(Chat.content).where(
                Chat.user_id == uid, Chat.id == message_id, Chat.role == "assistant"))):
            raise cache.Unavailable
        row = db.get(VoiceBudget, uid)
        now = datetime.now(UTC)
        if not row:
            raise cache.Unavailable
        if row.day != local_date(now):
            row.day, row.used = local_date(now), 0
        if row.used >= daily_limit() or row.attempted and utc(row.attempted) + timedelta(seconds=2) > now:
            raise throttled(locale)
        row.used += 1
        row.attempted = now


async def synthesize(config: http.Provider, voice: str, line: str) -> bytes:
    # Compatible speech endpoint. No nickname, account metadata, prompts or context.
    raw = await http.request(config, {
        "input": line, "voice": voice, "model": config.model, "response_format": "wav",
    }, "audio/wav, audio/x-wav, audio/wave, application/octet-stream", cache.MAX_AUDIO)
    if not raw or any(k and k.encode() in raw for k in (config.key, os.getenv("DEEPSEEK_API_KEY", "").strip())):
        raise cache.Unavailable
    return await run_in_threadpool(cache.canonical, raw)


@router.post("/{message_id}", response_class=Response, responses={200: {"content": {"audio/wav": {}}}})
async def speak(message_id: Annotated[int, Path(gt=0, le=2147483647)], body: Speak, locale: RequestLocale):
    if not body.consent:
        raise HTTPException(403, say(locale, "语音已关闭。", "Speech is off."))
    try:
        service = configuration()
        if not service:
            raise cache.Unavailable
        cfg, voice = service
        uid, line = await run_in_threadpool(lookup, message_id, locale)
        root = await run_in_threadpool(cache.directory)
        key = cache.digest(reply_locale(line, locale), voice, line)
        async with cache.exclusive(root, key):
            audio = await run_in_threadpool(cache.read, root, key)
            if audio is None:
                await run_in_threadpool(reserve, uid, message_id, line, locale)
                audio = await synthesize(cfg, voice, line)
                async with cache.exclusive(root):
                    await run_in_threadpool(cache.commit, root, key, audio)
        return Response(audio, media_type="audio/wav", headers={
            "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
        })
    except HTTPException:
        raise
    except Exception:
        # External responses, file paths and SQL values are never included in logs or errors.
        raise HTTPException(503, say(locale, "语音暂不可用。", "Voice is unavailable.")) from None
