"""Add personal invite codes and persistent player sessions."""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade():
    op.drop_constraint("photos_token_key", "photos", type_="unique")
    op.create_unique_constraint("photos_user_token_key", "photos", ["user_id", "token"])
    op.create_table(
        "player_invites",
        sa.Column(
            "user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("code_hash", sa.String(64), nullable=False, unique=True),
    )
    op.create_table(
        "player_sessions",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column(
            "user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_player_sessions_user_id", "player_sessions", ["user_id"])


def downgrade():
    op.create_unique_constraint("photos_token_key", "photos", ["token"])
    op.drop_constraint("photos_user_token_key", "photos", type_="unique")
    op.drop_index("ix_player_sessions_user_id", table_name="player_sessions")
    op.drop_table("player_sessions")
    op.drop_table("player_invites")
