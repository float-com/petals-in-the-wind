from datetime import date, datetime
from typing import Literal

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class PlayerInvite(Base):
    __tablename__ = "player_invites"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    code_hash: Mapped[str] = mapped_column(String(64), unique=True)


class PlayerSession(Base):
    __tablename__ = "player_sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PlayerFeedback(Base):
    __tablename__ = "player_feedback"
    __table_args__ = (
        UniqueConstraint("user_id", "request_id", name="uq_player_feedback_request"),
        Index("ix_player_feedback_user_created", "user_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    category: Mapped[str] = mapped_column(String(5))
    message: Mapped[str] = mapped_column(Text)
    page: Mapped[str] = mapped_column(String(16))
    version: Mapped[str] = mapped_column(String(16))
    request_id: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Character(Base):
    __tablename__ = "character"
    __table_args__ = (
        CheckConstraint("mood BETWEEN 0 AND 100", name="character_mood_range"),
        CheckConstraint("hunger BETWEEN 0 AND 100", name="character_hunger_range"),
        CheckConstraint("energy BETWEEN 0 AND 100", name="character_energy_range"),
        CheckConstraint("intimacy BETWEEN 0 AND 100", name="character_intimacy_range"),
        CheckConstraint("exp BETWEEN 0 AND 99", name="character_exp_range"),
        CheckConstraint(
            "level >= 1 AND coins >= 0 AND streak >= 0", name="character_progress_range"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    name: Mapped[str] = mapped_column(String(64), default="小胡桃")
    language: Mapped[str] = mapped_column(String(2), default="en", server_default="en")
    level: Mapped[int] = mapped_column(default=1)
    exp: Mapped[int] = mapped_column(default=0)
    coins: Mapped[int] = mapped_column(default=80)
    mood: Mapped[int] = mapped_column(default=70)
    hunger: Mapped[int] = mapped_column(default=65)
    energy: Mapped[int] = mapped_column(default=75)
    intimacy: Mapped[int] = mapped_column(default=20)
    outfit: Mapped[str] = mapped_column(String(32), default="default")
    background: Mapped[str] = mapped_column(String(32), default="hall")
    accessory: Mapped[str | None] = mapped_column(String(16))
    aura: Mapped[str | None] = mapped_column(String(16))
    style_revision: Mapped[int] = mapped_column(default=0, server_default="0")
    last_sign_in: Mapped[date | None] = mapped_column(Date)
    streak: Mapped[int] = mapped_column(default=0)
    cooldown_until: Mapped[dict[str, str]] = mapped_column(JSON, default=dict)
    last_decay_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    last_intimacy_decay_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Chat(Base):
    __tablename__ = "chats"
    __table_args__ = (
        CheckConstraint("role IN ('user', 'assistant')", name="chat_role_valid"),
        Index("ix_chats_user_id_id", "user_id", "id"),
        Index("ix_chats_user_created", "user_id", "created_at"),
        UniqueConstraint("user_id", "client_ref", name="chat_once"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    role: Mapped[str] = mapped_column(String(16))
    engine: Mapped[str | None] = mapped_column(String(12))
    emotion: Mapped[str | None] = mapped_column(String(12))
    client_ref: Mapped[str | None] = mapped_column(String(32))
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Item(Base):
    __tablename__ = "items"
    __table_args__ = (
        UniqueConstraint("user_id", "item_type", "name", name="item_unique"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    item_type: Mapped[str] = mapped_column(String(32))
    name: Mapped[str] = mapped_column(String(64))
    owned: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Achievement(Base):
    __tablename__ = "achievements"
    __table_args__ = (UniqueConstraint("user_id", "code", name="achievement_unique"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    code: Mapped[str] = mapped_column(String(32))
    name: Mapped[str] = mapped_column(String(64))
    unlocked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Diary(Base):
    __tablename__ = "diary"
    __table_args__ = (UniqueConstraint("user_id", "date", name="diary_unique"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    date: Mapped[date] = mapped_column(Date)
    content: Mapped[str] = mapped_column(Text)
    notes: Mapped[list[str]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (UniqueConstraint("user_id", "day", name="event_daily_unique"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    event_code: Mapped[str] = mapped_column(String(32))
    day: Mapped[date] = mapped_column(Date)
    choice: Mapped[str | None] = mapped_column(String(32))
    result: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Photo(Base):
    __tablename__ = "photos"
    __table_args__ = (
        UniqueConstraint("user_id", "token", name="photos_user_token_key"),
        UniqueConstraint("user_id", "id", name="photos_owner_id"),
        Index("ix_photos_user_date", "user_id", "date"),
        Index("ix_photos_album", "user_id", "deleted", "favorite", "created_at", "id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    token: Mapped[str]
    date: Mapped[date]
    outfit: Mapped[str]
    background: Mapped[str]
    accessory: Mapped[str | None] = mapped_column(String(16))
    aura: Mapped[str | None] = mapped_column(String(16))
    weather: Mapped[str]
    line_id: Mapped[int]
    favorite: Mapped[bool] = mapped_column(default=False)
    deleted: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class LookPreset(Base):
    __tablename__ = "look_presets"
    __table_args__ = (CheckConstraint("slot BETWEEN 1 AND 6 AND revision > 0", name="look_preset_slot"),)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    slot: Mapped[int] = mapped_column(primary_key=True)
    revision: Mapped[int]
    name: Mapped[str] = mapped_column(String(16))
    outfit: Mapped[str] = mapped_column(String(32))
    background: Mapped[str] = mapped_column(String(32))
    accessory: Mapped[str | None] = mapped_column(String(16))
    aura: Mapped[str | None] = mapped_column(String(16))
    carry: Mapped[str | None] = mapped_column(String(16))


class RoomPreset(Base):
    __tablename__ = "room_presets"
    __table_args__ = (CheckConstraint("slot BETWEEN 1 AND 3 AND revision > 0", name="room_preset_slot"),)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    slot: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(16))
    revision: Mapped[int]
    design: Mapped[dict] = mapped_column(JSON)


class WallGallery(Base):
    __tablename__ = "wall_galleries"
    __table_args__ = (
        ForeignKeyConstraint(["user_id", "left_photo_id"], ["photos.user_id", "photos.id"],
                             name="wall_owner_left", ondelete="CASCADE"),
        ForeignKeyConstraint(["user_id", "right_photo_id"], ["photos.user_id", "photos.id"],
                             name="wall_owner_right", ondelete="CASCADE"),
        CheckConstraint("left_photo_id <> right_photo_id", name="distinct_frames"),
        CheckConstraint("rail IN ('sides','beam')", name="known_rail"),
    )
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    left_photo_id: Mapped[int | None]
    right_photo_id: Mapped[int | None]
    rail: Mapped[str] = mapped_column(String(8), default="sides")
    revision: Mapped[int] = mapped_column(default=0)
    edited_day: Mapped[date | None]
    edits: Mapped[int] = mapped_column(default=0)


class SpendReceipt(Base):
    __tablename__ = "spend_receipts"
    __table_args__ = (Index("spends_recent", "user_id", "created_at"),)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    request_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    operation: Mapped[str] = mapped_column(String(16))
    item: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class StoryTrail(Base):
    __tablename__ = "story_trails"
    __table_args__ = (CheckConstraint(
        "revision >= 0 AND changes BETWEEN 0 AND 48", name="story_trail_limits"
    ),)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    book: Mapped[str] = mapped_column(String(20), primary_key=True)
    choices: Mapped[str] = mapped_column(String(3))
    revision: Mapped[int]
    day: Mapped[date]
    changes: Mapped[int]


class StoryEnding(Base):
    __tablename__ = "story_endings"
    __table_args__ = (UniqueConstraint("user_id", "chapter", "branch"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    chapter: Mapped[int]
    branch: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class GardenPlot(Base):
    __tablename__ = "garden_plots"
    __table_args__ = (Index("ix_garden_plots_user_harvested", "user_id", "harvested_at"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    plot: Mapped[int]
    planted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    watered_steps: Mapped[int] = mapped_column(default=0, server_default="0")
    growth_seconds: Mapped[int] = mapped_column(default=0, server_default="0")
    harvested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    quantity: Mapped[int] = mapped_column(default=0)
    rare: Mapped[str | None] = mapped_column(String(8))


class FlowerBox(Base):
    __tablename__ = "flower_boxes"
    __table_args__ = (
        CheckConstraint("snow >= 0 AND ink >= 0", name="flower_counts"),
        CheckConstraint("pair IN ('red_snow','red_ink','snow_ink')", name="bouquet_pair"),
        CheckConstraint("displayed_on IS NULL OR (pair IS NOT NULL AND displayed_on IN ('tea_table','wooden_table'))",
                        name="bouquet_table"),
    )
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    snow: Mapped[int] = mapped_column(default=0)
    ink: Mapped[int] = mapped_column(default=0)
    pair: Mapped[str | None] = mapped_column(String(16))
    displayed_on: Mapped[str | None] = mapped_column(String(16))
    revision: Mapped[int] = mapped_column(default=0)
    rare_day: Mapped[date | None]
    rare_count: Mapped[int] = mapped_column(default=0)
    gift_day: Mapped[date | None]


class Cooking(Base):
    __tablename__ = "kitchen_recipes"
    __table_args__ = (Index("ix_kitchen_recipes_user_finished", "user_id", "finished"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    recipe: Mapped[str]
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    finished: Mapped[bool] = mapped_column(default=False)


class WorkOrder(Base):
    __tablename__ = "work_orders"
    __table_args__ = (UniqueConstraint("user_id", "day", name="one_order_daily"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    day: Mapped[date]
    type: Mapped[str]
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    claimed: Mapped[bool] = mapped_column(default=False)
    reward_coins: Mapped[int]
    line: Mapped[int | None]


class Outing(Base):
    __tablename__ = "outings"
    __table_args__ = (Index("ix_outings_user_date", "user_id", "date"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    date: Mapped[date]
    location: Mapped[str]
    line: Mapped[int]
    encounter: Mapped[str | None]
    encounter_line: Mapped[int | None]
    coins_delta: Mapped[int]
    intimacy_delta: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


Move = Literal["rock", "paper", "scissors"]


class GameRecord(Base):
    __tablename__ = "game_records"
    __table_args__ = (
        Index(
            "ix_game_records_user_game_played_at", "user_id", "game_type", "played_at"
        ),
        Index("ix_game_records_user_played", "user_id", "played_at"),
        CheckConstraint(
            "game_type IN ('ghost', 'rps', 'blossom', 'memory', 'rhythm', 'merge')", name="game_records_type_valid"
        ),
        CheckConstraint(
            "score >= 0 AND coins_earned >= 0 AND exp_earned >= 0 AND hunger_earned >= 0",
            name="game_records_reward_range",
        ),
        UniqueConstraint("user_id", "request_id", name="game_records_request_unique"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    game_type: Mapped[str] = mapped_column(String(16))
    score: Mapped[int] = mapped_column(default=0)
    coins_earned: Mapped[int] = mapped_column(default=0)
    exp_earned: Mapped[int] = mapped_column(default=0)
    hunger_earned: Mapped[int] = mapped_column(default=0)
    played_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    round_id: Mapped[str | None] = mapped_column(String(32), unique=True)
    request_id: Mapped[str | None] = mapped_column(String(32))
    player_move: Mapped[Move | None] = mapped_column(String(8))
    hutao_move: Mapped[Move | None] = mapped_column(String(8))
    details: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))


class Cabinet(Base):
    __tablename__ = "curio_cabinets"
    __table_args__ = (
        CheckConstraint("revision >= 0 AND edits BETWEEN 0 AND 100", name="cabinet_limits"),
        CheckConstraint("care_days >= 0 AND (display IS NULL OR secondary IS NULL OR display <> secondary)",
                        name="cabinet_care"),
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    owned: Mapped[dict] = mapped_column(JSON)
    display: Mapped[str | None] = mapped_column(String(16))
    carry: Mapped[str | None] = mapped_column(String(16))
    secondary: Mapped[str | None] = mapped_column(String(16))
    polished_on: Mapped[date | None]
    care_days: Mapped[int] = mapped_column(default=0, server_default="0")
    revision: Mapped[int]
    edited_on: Mapped[date]
    edits: Mapped[int]


class ChatBudget(Base):
    __tablename__ = "chat_budgets"
    __table_args__ = (CheckConstraint("used >= 0", name="chat_usage_positive"),)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    day: Mapped[date]
    used: Mapped[int]
    reservation: Mapped[str | None] = mapped_column(String(32))
    expires: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class VoiceBudget(Base):
    __tablename__ = "voice_budgets"
    __table_args__ = (CheckConstraint("used >= 0 AND requests >= 0", name="voice_usage_positive"),)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    day: Mapped[date]
    used: Mapped[int]
    window: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    requests: Mapped[int]
    attempted: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
