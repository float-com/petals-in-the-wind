from typing import Annotated, Literal

from fastapi import Depends, Header

Locale = Literal["en", "zh"]


def locale_from_header(value: str | None) -> Locale:
    best_locale: Locale = "en"
    best_quality = 0.0
    for entry in (value or "").split(","):
        tag, *parameters = entry.split(";")
        language = tag.strip().lower().split("-", 1)[0]
        if language not in {"en", "zh"}:
            continue
        quality = 1.0
        for parameter in parameters:
            name, _, raw_quality = parameter.strip().partition("=")
            if name.strip().lower() == "q":
                try:
                    quality = float(raw_quality)
                except ValueError:
                    quality = 0.0
                break
        if best_quality < quality <= 1:
            best_locale = "zh" if language == "zh" else "en"
            best_quality = quality
    return best_locale


def request_locale(
    accept_language: Annotated[str | None, Header(alias="Accept-Language")] = None,
) -> Locale:
    return locale_from_header(accept_language)


RequestLocale = Annotated[Locale, Depends(request_locale)]
