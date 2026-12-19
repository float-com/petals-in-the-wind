from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator


class AchievementView(BaseModel):
    secret: bool = False
    code: str
    name: str
    description: str
    reward: int
    unlocked_at: datetime | None = None


class CharacterView(BaseModel):
    curios: dict = Field(default_factory=dict)
    style: dict = Field(default_factory=dict)
    atmosphere: dict = Field(default_factory=dict)
    name: str
    level: int
    exp: int
    coins: int
    mood: int
    hunger: int
    energy: int
    intimacy: int
    outfit: str
    background: str
    last_sign_in: date | None
    streak: int
    signed_in_today: bool
    game_date: date
    timezone: str
    cooldowns: dict[str, int]
    achievements: list[AchievementView] = Field(default_factory=list)
    message: str | None = None


class OutfitView(BaseModel):
    id: str
    name: str
    description: str
    price: int
    level: int
    owned: bool


class BackgroundView(BaseModel):
    id: str
    name: str
    description: str


class WardrobeView(BaseModel):
    outfits: list[OutfitView]
    backgrounds: list[BackgroundView]


class EquipRequest(BaseModel):
    outfit: str | None = None
    background: str | None = None

    @model_validator(mode="after")
    def requires_selection(self):
        if self.outfit is None and self.background is None:
            raise ValueError("请选择一件衣服或一个背景。")
        return self


class UnlockRequest(BaseModel):
    outfit: str


class DiaryView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    date: date
    content: str
    activities: list[str] = Field(default_factory=list)


class EventOptionView(BaseModel):
    id: str
    label: str


class EventView(BaseModel):
    event_code: str
    title: str
    description: str
    choices: list[EventOptionView]
    choice: str | None
    result: str | None


class EventChoiceRequest(BaseModel):
    choice: str
