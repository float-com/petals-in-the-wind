"""Small, bounded transport for optional, operator-configured services only."""
import asyncio
import os
import re
from dataclasses import dataclass, field
from threading import BoundedSemaphore
from urllib.parse import urlsplit

import httpx2

SLOTS = BoundedSemaphore(8)
TIMEOUT = 8.0


@dataclass(frozen=True)
class Provider:
    url: str = field(repr=False)
    key: str = field(repr=False)
    model: str = field(repr=False)


def provider(url: str, key: str, model: str) -> Provider | None:
    """Never accept an endpoint, credential or model name from a player."""
    try:
        parts = urlsplit(url)
        if (not parts.hostname or parts.username is not None or parts.password is not None
                or parts.query or parts.fragment or parts.port == 0
                or len(url) > 512 or not re.fullmatch(r"[a-zA-Z0-9:/._\[\]~-]+", url)
                or not re.fullmatch(r"[!-~]{1,512}", key)
                or not re.fullmatch(r"[\w./:-]{1,96}", model)):
            return None
        if parts.scheme != "https" and not (
            parts.scheme == "http" and parts.hostname in {"127.0.0.1", "::1", "localhost"}
        ):
            return None
        if key in url or key in model:
            return None
    except ValueError:
        return None
    return Provider(url, key, model)


def sensitive(text: str) -> bool:
    return any(value and value.strip() and value.strip() in text for value in (
        os.getenv("DEEPSEEK_API_KEY"), os.getenv("TTS_API_KEY")
    )) or bool(re.search(r"(?i)authorization\s*:|\bbearer\s+\S+|\bsk-[a-z0-9_-]{12,}|"
                        r"-{5}BEGIN [A-Z ]*PRIVATE KEY|(?:api[_ -]?key|password)\s*[:=]", text))


def transport() -> httpx2.AsyncBaseTransport:
    # Use the transport directly. No redirects, cookies, environment proxy,
    # automatic retries, HTTP client access logging or response decompression.
    return httpx2.AsyncHTTPTransport(trust_env=False, retries=0, limits=httpx2.Limits(
        max_connections=1, max_keepalive_connections=0,
    ))


async def request(config: Provider, body: dict, accept: str, limit: int) -> bytes | None:
    if not SLOTS.acquire(blocking=False):
        return None
    try:
        async with asyncio.timeout(TIMEOUT):
            headers = {"Authorization": "Bearer " + config.key, "Accept": accept, "Accept-Encoding": "identity"}
            req = httpx2.Request("POST", config.url, json=body, headers=headers, extensions={
                "timeout": {"connect": 2.5, "read": TIMEOUT, "write": 3.0, "pool": 0.5},
            })
            async with transport() as client:
                response = await client.handle_async_request(req)
                try:
                    mime = response.headers.get("content-type", "").split(";")[0].strip().lower()
                    if (response.status_code != 200 or mime not in accept.split(", ")
                            or response.headers.get("content-encoding", "identity") != "identity"
                            or int(response.headers.get("content-length", 0)) > limit):
                        return None
                    if response.is_stream_consumed:  # Pre-buffered transports, including test doubles.
                        return response.content if len(response.content) <= limit else None
                    result = bytearray()
                    async for block in response.aiter_raw():
                        if len(result) + len(block) > limit:
                            return None
                        result.extend(block)
                    return bytes(result)
                finally:
                    await response.aclose()
    except Exception:
        # Never log or chain an exception with a request, response, URL or credential.
        return None
    finally:
        SLOTS.release()
