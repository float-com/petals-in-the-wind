"""Self-host ReDoc, including the small attribution at the bottom of its menu."""

from functools import cache
from importlib.resources import files

from fastapi import APIRouter, Request
from fastapi.openapi.docs import get_redoc_html
from fastapi.responses import HTMLResponse, Response

router = APIRouter(include_in_schema=False)


@router.get("/redoc")
def reference(request: Request) -> HTMLResponse:
    root = request.scope.get("root_path", "")
    page = get_redoc_html(
        openapi_url=f"{root}{request.app.openapi_url}",
        title=f"{request.app.title} - ReDoc",
        redoc_js_url=f"{root}/redoc/renderer.js",
        redoc_favicon_url=f"{root}/static-offline-docs/favicon.png",
        with_google_fonts=False,
    )
    page.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
        "worker-src 'self' blob:; object-src 'none'; base-uri 'none'"
    )
    return page


@cache
def renderer() -> bytes:
    # The pinned renderer adds a remote logo after mounting. Keep the visible
    # attribution and link, without fetching that optional image. Only this
    # in-memory response changes, never the installed package.
    source = files("fastapi_offline").joinpath("static", "redoc.standalone.js").read_bytes()
    return source.replace(b'src:"https://cdn.redoc.ly/redoc/logo-mini.svg"', b'hidden:true')


@router.get("/redoc/renderer.js")
def script() -> Response:
    return Response(renderer(), media_type="text/javascript")
