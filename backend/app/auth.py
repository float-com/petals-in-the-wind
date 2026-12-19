import argparse
from collections import OrderedDict, deque
from math import ceil
from threading import Lock
from time import monotonic
import hashlib
import os
import re
import secrets
from contextvars import ContextVar
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import urlsplit

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from .db import SessionLocal
from .i18n import locale_from_header
from .models import PlayerInvite, PlayerSession, User

LOCAL_USERNAME = "local-player"
COOKIE_NAME = "hutao_session"
SESSION_AGE = timedelta(days=30)
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9_-]{43}")
PUBLIC_ENDPOINTS = {
    ("GET", "/api/health"),
    ("GET", "/api/auth/status"),
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/logout"),
}
router = APIRouter(prefix="/api/auth", tags=["auth"])


@dataclass(frozen=True)
class Identity:
    user_id: int
    token_hash: str


def player_scope(user_id: int) -> str:
    return f"friend-{user_id}"


request_identity: ContextVar[Identity | None] = ContextVar(
    "request_identity", default=None
)


def invite_required() -> bool:
    mode = os.getenv("HUTAO_MODE", "local")
    if mode not in {"local", "invite"}:
        raise RuntimeError("HUTAO_MODE must be local or invite")
    return mode == "invite"


def secure_cookie() -> bool:
    value = os.getenv("HUTAO_COOKIE_SECURE", "true").lower()
    if value not in {"true", "false"}:
        raise RuntimeError("HUTAO_COOKIE_SECURE must be true or false")
    return value == "true"


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("ascii")).hexdigest()


def token_hash(value: object) -> str | None:
    if isinstance(value, str) and TOKEN_PATTERN.fullmatch(value):
        return digest(value)
    return None


def valid_session(session: Session, hashed_token: str) -> int | None:
    return session.scalar(
        select(PlayerSession.user_id)
        .join(PlayerInvite, PlayerInvite.user_id == PlayerSession.user_id)
        .join(User, User.id == PlayerSession.user_id)
        .where(
            PlayerSession.token_hash == hashed_token,
            PlayerSession.expires_at > datetime.now(UTC),
            User.username != LOCAL_USERNAME,
        )
    )


def resolve_identity(hashed_token: str | None) -> Identity | None:
    if hashed_token is not None:
        with SessionLocal() as session:
            user_id = valid_session(session, hashed_token)
            if user_id is not None:
                return Identity(user_id, hashed_token)
    return None


def same_origin_write(request: Request) -> bool:
    origin = request.headers.get("origin")
    if origin is None:
        return request.headers.get("sec-fetch-site") not in {"cross-site", "same-site"}
    try:
        source = urlsplit(origin)
        target = request.url
        if source.scheme not in {"http", "https"}:
            return False
        default_port = 443 if source.scheme == "https" else 80
        source_port = default_port if source.port is None else source.port
        target_port = default_port if target.port is None else target.port
        return (
            source.scheme == target.scheme
            and source.hostname == target.hostname
            and 0 < source_port == target_port
            and source.username is None
            and not (source.path or source.query or source.fragment)
        )
    except ValueError:
        return False


async def authenticate(request: Request, call_next):
    required = invite_required()
    endpoint = (request.method, request.url.path)
    identity = None
    if required:
        if request.method not in {"GET", "HEAD", "OPTIONS"} and not same_origin_write(request):
            return auth_error(403, "Request origin is not allowed.")
        needs_identity = endpoint not in PUBLIC_ENDPOINTS or endpoint == (
            "GET", "/api/auth/status"
        )
        if needs_identity:
            hashed_token = token_hash(request.cookies.get(COOKIE_NAME))
            identity = await run_in_threadpool(resolve_identity, hashed_token)
        if endpoint not in PUBLIC_ENDPOINTS:
            if identity is None:
                return auth_error(401, "An access code is required.")
            expected_player = request.headers.get("X-Hutao-Player")
            if expected_player is not None and expected_player != player_scope(identity.user_id):
                return auth_error(401, "The active player has changed.")
    context = request_identity.set(identity)
    try:
        response = await call_next(request)
    finally:
        request_identity.reset(context)
    if required or request.url.path.startswith(("/api/auth/", "/api/save/")):
        response.headers["Cache-Control"] = "no-store"
    return response


def auth_error(status: int, detail: str) -> JSONResponse:
    return JSONResponse(
        status_code=status, content={"detail": detail},
        headers={"Cache-Control": "no-store"},
    )


def auth_status(required: bool, user_id: int | None = None) -> dict:
    return {
        "required": required,
        "authenticated": not required or user_id is not None,
        "player": player_scope(user_id) if user_id is not None else None,
    }


@router.get("/status")
def status() -> dict:
    identity = request_identity.get()
    return auth_status(invite_required(), identity.user_id if identity else None)


def start_session(code_hash: str, previous_hash: str | None) -> tuple[int, str] | None:
    with SessionLocal.begin() as session:
        invite_owner = select(PlayerInvite.user_id).where(PlayerInvite.code_hash == code_hash)
        user_id = session.scalar(invite_owner)
        if user_id is None:
            return None
        user = session.scalar(select(User).where(User.id == user_id).with_for_update())
        if user is None or user.username == LOCAL_USERNAME or session.scalar(invite_owner) != user_id:
            return None
        now = datetime.now(UTC)
        session.execute(
            delete(PlayerSession).where(
                PlayerSession.user_id == user_id, PlayerSession.expires_at <= now
            )
        )
        if previous_hash is not None:
            session.execute(delete(PlayerSession).where(PlayerSession.token_hash == previous_hash))
        token = secrets.token_urlsafe(32)
        session.add(
            PlayerSession(token_hash=digest(token), user_id=user_id, expires_at=now + SESSION_AGE)
        )
    return user_id, token


class LoginWindow:
    """Limit attempts per peer, including concurrent requests still being checked."""

    def __init__(self):
        self.windows: OrderedDict[str, deque[float]] = OrderedDict()
        self.lock = Lock()

    def reserve(self, peer: str) -> tuple[float, int]:
        with self.lock:
            now = monotonic()
            window = self.windows.setdefault(peer, deque())
            self.windows.move_to_end(peer)
            if len(self.windows) > 4096:
                self.windows.popitem(last=False)
            while window and now - window[0] >= 60:
                window.popleft()
            if len(window) >= 10:
                return now, ceil(60 - (now - window[0]))
            window.append(now)
            return now, 0

    def release(self, peer: str, timestamp: float) -> None:
        with self.lock:
            window = self.windows.get(peer)
            if window and timestamp in window:
                window.remove(timestamp)


login_window = LoginWindow()


@router.post("/login")
async def login(request: Request) -> JSONResponse:
    if not invite_required():
        return JSONResponse(auth_status(False))
    peer = request.client.host if request.client else "unknown"
    timestamp, wait = login_window.reserve(peer)
    if wait:
        zh = locale_from_header(request.headers.get("accept-language")) == "zh"
        response = auth_error(429, "尝试过于频繁，请稍后再试。" if zh else "Too many attempts. Try again shortly.")
        response.headers["Retry-After"] = str(wait)
        return response
    media_type = request.headers.get("content-type", "").partition(";")[0].strip().lower()
    if media_type != "application/json":
        return auth_error(415, "Use application/json to submit an access code.")
    try:
        body = await request.json()
    except ValueError:
        return auth_error(400, "The request is not valid JSON.")
    code_hash = token_hash(body.get("code")) if isinstance(body, dict) else None
    if code_hash is None:
        return auth_error(401, "This access code is invalid.")
    result = await run_in_threadpool(
        start_session, code_hash, token_hash(request.cookies.get(COOKIE_NAME))
    )
    if result is None:
        return auth_error(401, "This access code is invalid.")
    login_window.release(peer, timestamp)
    user_id, token = result
    response = JSONResponse(auth_status(True, user_id))
    response.set_cookie(
        COOKIE_NAME, token, max_age=int(SESSION_AGE.total_seconds()),
        path="/", httponly=True, samesite="lax", secure=secure_cookie(),
    )
    return response


@router.post("/logout")
def logout(request: Request) -> JSONResponse:
    required = invite_required()
    hashed_token = token_hash(request.cookies.get(COOKIE_NAME))
    expected_player = request.headers.get("X-Hutao-Player")
    if required:
        with SessionLocal.begin() as session:
            user_id = valid_session(session, hashed_token) if hashed_token else None
            if user_id is not None:
                session.scalar(select(User.id).where(User.id == user_id).with_for_update())
                user_id = valid_session(session, hashed_token)
            if expected_player is not None and (
                user_id is None or expected_player != player_scope(user_id)
            ):
                return auth_error(401, "The active player has changed.")
            if user_id is not None:
                session.execute(delete(PlayerSession).where(PlayerSession.token_hash == hashed_token))
    response = JSONResponse(auth_status(required))
    response.delete_cookie(COOKIE_NAME, path="/", httponly=True, samesite="lax", secure=secure_cookie())
    return response


def manage_invite(action: str, name: str) -> str | None:
    name = name.strip()
    if not name or len(name) > 64 or name == LOCAL_USERNAME:
        raise ValueError("Use a player name of 1–64 characters other than local-player.")
    if action not in {"issue", "rotate", "revoke"}:
        raise ValueError("Unknown invitation action.")
    with SessionLocal.begin() as session:
        if action == "issue":
            session.execute(
                insert(User).values(username=name)
                .on_conflict_do_nothing(index_elements=[User.username])
            )
        user = session.scalar(select(User).where(User.username == name).with_for_update())
        if user is None:
            raise ValueError("No such player.")
        invite = session.get(PlayerInvite, user.id)
        if action == "issue" and invite is not None:
            raise ValueError("This player already has an access code. Use rotate to replace it.")
        session.execute(delete(PlayerSession).where(PlayerSession.user_id == user.id))
        if action == "revoke":
            if invite is not None:
                session.delete(invite)
            return None
        code = secrets.token_urlsafe(32)
        if invite is None:
            session.add(PlayerInvite(user_id=user.id, code_hash=digest(code)))
        else:
            invite.code_hash = digest(code)
        return code


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage personal friend access codes.")
    parser.add_argument("action", choices=("issue", "rotate", "revoke"))
    parser.add_argument("name", help="Stable name of the player save")
    args = parser.parse_args()
    try:
        code = manage_invite(args.action, args.name)
    except ValueError as error:
        parser.exit(1, f"{error}\n")
    if code is not None:
        print(code)


if __name__ == "__main__":
    main()
