import json
import logging
from time import perf_counter

from fastapi import HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi_offline import FastAPIOffline
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from . import room_plans, save_archive, voice, curios, events, local_docs, side_stories, wardrobe, weekly
from . import bootstrap, albumstory, blessings, auth, feedback, focus, gardenwork, letters, life, poetry, seasons, titles, trips, almanac
from .chat import router as chat_router
from .db import engine
from .game import router as game_router
from .i18n import RequestLocale, locale_from_header
from .minigames import router as minigames_router
from .quests import router as quests_router
from .shop import router as shop_router
from .story import router as story_router

if auth.invite_required():
    auth.secure_cookie()

app = FastAPIOffline(
    title="Little Hu Tao / 小胡桃养成所",
    description="A cozy single-player virtual pet game. / 单人陪伴养成游戏。",
    version="5.8.0",
    redoc_url=None,
    swagger_ui_parameters={"validatorUrl": None, "queryConfigEnabled": False},
)
app.middleware("http")(auth.authenticate)
app.include_router(local_docs.router)
app.include_router(auth.router)
app.include_router(game_router)
app.include_router(wardrobe.router)
app.include_router(events.router)
app.include_router(chat_router)
app.include_router(minigames_router)
app.include_router(quests_router)
app.include_router(story_router)
app.include_router(shop_router)
for feature in (room_plans, save_archive, voice, curios, weekly, side_stories, bootstrap, albumstory, blessings, feedback, focus, gardenwork, letters, life, poetry, seasons, titles, trips, almanac):
    app.include_router(feature.router)


logger = logging.getLogger("uvicorn.error")


@app.middleware("http")
async def request_log(request: Request, call_next):
    start = perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        return response
    finally:
        # Route templates exclude invitation codes, capture tokens and query data.
        logger.info(json.dumps({
            "method": request.method,
            "route": getattr(request.scope.get("route"), "path", "-"),
            "status": status,
            "ms": round((perf_counter() - start) * 1000, 1),
        }))


VALIDATION_MESSAGES = {
    "missing": ("This field is required.", "请填写此项。"),
    "string_type": ("Enter text for this field.", "请为此项输入文字。"),
    "string_too_short": ("Enter at least one character.", "请输入至少一个字符。"),
    "string_too_long": ("The message is too long.", "消息太长了。"),
    "json_invalid": ("The request is not valid JSON.", "请求的 JSON 格式有误。"),
}


@app.exception_handler(RequestValidationError)
async def localized_validation(
    request: Request, error: RequestValidationError
) -> JSONResponse:
    locale_index = int(
        locale_from_header(request.headers.get("accept-language")) == "zh"
    )
    details = []
    for issue in error.errors():
        if issue["type"] == "value_error" and request.url.path == "/api/outfits/equip":
            messages = (
                "Choose an outfit or a background.",
                "请选择一件衣服或一个背景。",
            )
        else:
            messages = VALIDATION_MESSAGES.get(
                issue["type"],
                ("A request field is invalid.", "有一项请求内容不符合要求。"),
            )
        # Keep invalid input, unknown key names and raw exceptions out of the response.
        location = issue["loc"][0] if issue["loc"] else "body"
        details.append({
            "type": issue["type"],
            "loc": [location if location in {"path", "query", "header", "cookie"} else "body"],
            "msg": messages[locale_index],
        })
    return JSONResponse(status_code=422, content={"detail": jsonable_encoder(details)})


@app.get("/api/health", tags=["health"])
def health(locale: RequestLocale) -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as error:
        message = (
            "数据库暂时无法连接。"
            if locale == "zh"
            else "The database is temporarily unavailable."
        )
        raise HTTPException(503, message) from error
    return {"status": "ok"}
