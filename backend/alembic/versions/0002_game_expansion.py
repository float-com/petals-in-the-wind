"""Add minigames, daily quests, stories, the shop, and room layout.

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "daily_quests",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("quest_code", sa.String(length=32), nullable=False),
        sa.Column("progress", sa.Integer(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False),
        sa.Column("claimed", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "progress >= 0 AND (NOT claimed OR completed)",
            name="daily_quests_progress_valid",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "user_id", "date", "quest_code", name="daily_quests_unique"
        ),
    )
    op.create_table(
        "game_records",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("game_type", sa.String(length=16), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("coins_earned", sa.Integer(), nullable=False),
        sa.Column("exp_earned", sa.Integer(), nullable=False),
        sa.Column("hunger_earned", sa.Integer(), nullable=False),
        sa.Column("played_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("round_id", sa.String(length=32), nullable=True),
        sa.Column("request_id", sa.String(length=32), nullable=True),
        sa.Column("player_move", sa.String(length=8), nullable=True),
        sa.Column("hutao_move", sa.String(length=8), nullable=True),
        sa.CheckConstraint(
            "game_type IN ('ghost', 'rps', 'blossom')", name="game_records_type_valid"
        ),
        sa.CheckConstraint(
            "score >= 0 AND coins_earned >= 0 AND exp_earned >= 0 AND hunger_earned >= 0",
            name="game_records_reward_range",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("round_id"),
        sa.UniqueConstraint(
            "user_id", "request_id", name="game_records_request_unique"
        ),
    )
    op.create_index(
        "ix_game_records_user_game_played_at",
        "game_records",
        ["user_id", "game_type", "played_at"],
        unique=False,
    )
    op.create_table(
        "room_layout",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("furniture_code", sa.String(length=32), nullable=False),
        sa.Column("position", sa.String(length=32), nullable=False),
        sa.Column("placed", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "furniture_code", name="room_furniture_unique"),
        sa.UniqueConstraint("user_id", "position", name="room_position_unique"),
    )
    op.create_table(
        "shop_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("item_type", sa.String(length=16), nullable=False),
        sa.Column("item_code", sa.String(length=32), nullable=False),
        sa.Column("owned", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "item_type IN ('food', 'gift', 'furniture')", name="shop_item_type"
        ),
        sa.CheckConstraint(
            "owned >= 0 AND (item_type <> 'furniture' OR owned <= 1)",
            name="shop_item_owned_range",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "item_code", name="shop_item_unique"),
    )
    op.create_table(
        "story_progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("chapter", sa.Integer(), nullable=False),
        sa.Column("unlocked", sa.Boolean(), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("chapter BETWEEN 1 AND 3", name="story_chapter_range"),
        sa.CheckConstraint(
            "finished_at IS NULL OR unlocked", name="story_finish_unlocked"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "chapter", name="story_progress_unique"),
    )
    # Respect milestones reached before this version, including during older saves.
    op.execute("""
        INSERT INTO story_progress (user_id, chapter, unlocked)
        SELECT c.user_id, milestone.chapter, true
        FROM character AS c
        CROSS JOIN (VALUES (1, 20), (2, 50), (3, 80)) AS milestone(chapter, threshold)
        WHERE milestone.threshold <= GREATEST(
            c.intimacy,
            COALESCE((
                SELECT max(CAST(substring(d.content FROM '^亲密度 ([0-9]{1,3}) ·') AS integer))
                FROM diary AS d WHERE d.user_id = c.user_id
            ), 0),
            CASE WHEN EXISTS (
                SELECT 1 FROM achievements AS a
                WHERE a.user_id = c.user_id AND a.code = 'intimacy_50'
            ) THEN 50 ELSE 0 END
        )
    """)


def downgrade() -> None:
    op.drop_table("story_progress")
    op.drop_table("shop_items")
    op.drop_table("room_layout")
    op.drop_index("ix_game_records_user_game_played_at", table_name="game_records")
    op.drop_table("game_records")
    op.drop_table("daily_quests")
