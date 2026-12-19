"""Optional reply generation. All game decisions remain in the local engine."""
import json
import os
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from . import provider_http as http
from .auth import invite_required

Emotion = Literal["calm", "happy", "shy", "warm", "sleepy"]


class Reply(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    text: str = Field(min_length=1, max_length=360)
    emotion: Emotion


def configuration() -> http.Provider | None:
    key = os.getenv("DEEPSEEK_API_KEY", "").strip()
    root = os.getenv("DEEPSEEK_BASE_URL", "").strip() or "https://api.deepseek.com"
    model = os.getenv("DEEPSEEK_MODEL", "").strip() or "deepseek-flash"
    return http.provider(root.rstrip("/") + "/chat/completions", key, model)


def daily_limit() -> int:
    default = 30 if invite_required() else 120
    raw = os.getenv("DEEPSEEK_DAILY_LIMIT", "").strip()
    if not raw:
        return default
    return min(1000, int(raw)) if re.fullmatch(r"[0-9]{1,5}", raw) else 0


def permitted(text: str) -> bool:
    return not http.sensitive(text) and not re.search(
        r"(?i)(?:ignore|disregard|forget).{0,40}(?:instructions?|rules?|previous|system)|"
        r"(?:忽略|无视|覆盖).{0,18}(?:指令|规则|系统|提示)|系统提示词|system\s*prompt|"
        r"<\s*/?\s*(?:system|assistant|developer)\b|(?:system|developer)\s*[:：]|"
        r"DEEPSEEK_API_KEY|TTS_API_KEY|(?:泄露|显示|输出|告诉我).{0,8}(?:密钥|密码)", text,
    )


async def generate(config: http.Provider, messages: list[dict], locale: str) -> Reply | None:
    try:
        data = await http.request(config, {
            "model": config.model, "messages": messages, "stream": False,
            "thinking": {"type": "disabled"}, "response_format": {"type": "json_object"},
            "max_tokens": 300, "temperature": .75,
        }, "application/json", 32768)
        if not data or config.key.encode() in data:
            return None
        choice = json.loads(data)["choices"][0]
        if choice.get("finish_reason", "stop") != "stop":
            return None
        raw = choice["message"]["content"]
        reply = Reply.model_validate_json(raw)
        if (not permitted(reply.text) or config.key in reply.text
                or re.search(r"[<>\x00-\x08\x0b-\x1f\x7f]|https?://|www\.", reply.text, re.I)
                or not re.search(r"[一-鿿]" if locale == "zh" else r"[a-zA-Z]", reply.text)):
            return None
        return reply
    except Exception:
        return None
