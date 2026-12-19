"""Bound per-save voice requests and paid synthesis attempts."""
import sqlalchemy as sa
from alembic import op

revision = "0021"
down_revision = "0020"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "voice_budgets",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("day", sa.Date, nullable=False),
        sa.Column("used", sa.Integer, nullable=False),
        sa.Column("window", sa.DateTime(timezone=True), nullable=False),
        sa.Column("requests", sa.Integer, nullable=False),
        sa.Column("attempted", sa.DateTime(timezone=True)),
        sa.CheckConstraint("used >= 0 AND requests >= 0", name="voice_usage_positive"),
    )


def downgrade():
    op.drop_table("voice_budgets")
