"""Keep one open promise per player, poetry progress and seasonal keepsakes."""

import sqlalchemy as sa
from alembic import op

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None


def player():
    return sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)


def upgrade():
    op.create_table(
        "return_promises",
        player(),
        sa.Column("request_id", sa.String(36), primary_key=True),
        sa.Column("kind", sa.String(12), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("fulfilled_at", sa.DateTime(timezone=True)),
    )
    pending = sa.text("fulfilled_at IS NULL")
    op.create_index(
        "uq_return_promises_open", "return_promises", ["user_id"],
        unique=True, postgresql_where=pending, sqlite_where=pending,
    )
    op.create_table(
        "poetry_books",
        player(),
        sa.Column("progress", sa.JSON(), nullable=False),
    )
    op.create_table(
        "season_keepsakes",
        player(),
        sa.Column("unlocked", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("ornament", sa.String(12), nullable=False, server_default=""),
        sa.Column("forecast_day", sa.Date()),
        sa.Column("forecast", sa.String(12)),
        sa.Column("draw_day", sa.Date()),
        sa.Column("fortune", sa.Integer()),
        sa.Column("gift_day", sa.Date()),
    )


def downgrade():
    op.drop_table("season_keepsakes")
    op.drop_table("poetry_books")
    op.drop_table("return_promises")
