"""Persist study sessions, garden care and server-issued memory games."""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def game_types(types):
    op.drop_constraint("game_records_type_valid", "game_records", type_="check")
    op.create_check_constraint("game_records_type_valid", "game_records", f"game_type IN ({types})")


def upgrade():
    op.create_table(
        "study_sessions",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("token", sa.String(36), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("state", sa.String(10), nullable=False),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("remaining", sa.Integer(), nullable=False),
        sa.Column("reward_day", sa.String(10), nullable=False),
        sa.Column("rewards", sa.Integer(), nullable=False),
        sa.Column("rewarded", sa.Boolean(), nullable=False),
    )
    for name in ("watered_steps", "growth_seconds"):
        op.add_column("garden_plots", sa.Column(name, sa.Integer(), nullable=False, server_default="0"))
    op.add_column("game_records", sa.Column("details", sa.JSON(), nullable=True))
    game_types("'ghost', 'rps', 'blossom', 'memory'")


def downgrade():
    # Refuse a lossy rollback if a player has saved a memory game.
    game_types("'ghost', 'rps', 'blossom'")
    op.drop_column("game_records", "details")
    op.drop_column("garden_plots", "growth_seconds")
    op.drop_column("garden_plots", "watered_steps")
    op.drop_table("study_sessions")
