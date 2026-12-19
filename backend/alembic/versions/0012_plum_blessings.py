"""Share anonymous wishes while the author's invite remains active."""

import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "plum_blessings",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("player_invites.user_id", ondelete="CASCADE"), primary_key=True),
        sa.Column("request_id", sa.String(32), primary_key=True),
        sa.Column("motif", sa.String(12), nullable=False),
        sa.Column("wish", sa.String(12), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_plum_blessings_user_created", "plum_blessings", ["user_id", "created_at"])
    op.create_index("ix_plum_blessings_created", "plum_blessings", ["created_at"])


def downgrade():
    op.drop_table("plum_blessings")
