"""Persistent home visits, memories and bond progress. Import history on first use."""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def player():
    return sa.Column(
        "user_id",
        sa.Integer(),
        sa.ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )


def upgrade():
    op.create_table(
        "life_profiles",
        player(),
        sa.Column("nickname", sa.String(16), nullable=False),
        sa.Column("autonomy", sa.Boolean(), nullable=False),
        sa.Column("greetings", sa.Boolean(), nullable=False),
        sa.Column("stage", sa.Integer(), nullable=False),
        sa.Column("categories", sa.JSON(), nullable=False),
        sa.Column("last_seen", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_table(
        "life_visits",
        player(),
        sa.Column("visit_id", sa.String(36), primary_key=True),
        sa.Column("arrived_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("left_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("greeting", sa.String(12), nullable=True),
        sa.Column("choice", sa.String(8), nullable=True),
    )
    op.create_index(
        "ix_life_visits_user_arrived", "life_visits", ["user_id", "arrived_at"]
    )
    op.create_table(
        "life_memories",
        player(),
        sa.Column("kind", sa.String(16), primary_key=True),
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("count", sa.Integer(), nullable=False),
        sa.Column("first_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "bond_days",
        player(),
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("activities", sa.JSON(), nullable=False),
    )


def downgrade():
    op.drop_table("bond_days")
    op.drop_table("life_memories")
    op.drop_table("life_visits")
    op.drop_table("life_profiles")
