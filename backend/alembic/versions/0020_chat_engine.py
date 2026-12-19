"""Per-save inference budget, expiring reservation and chat provenance."""
import sqlalchemy as sa
from alembic import op

revision = "0020"
down_revision = "0019"
branch_labels = depends_on = None


def upgrade():
    op.add_column("chats", sa.Column("engine", sa.String(12)))
    op.add_column("chats", sa.Column("emotion", sa.String(12)))
    op.add_column("chats", sa.Column("client_ref", sa.String(32)))
    op.create_unique_constraint("chat_once", "chats", ["user_id", "client_ref"])
    op.create_table(
        "chat_budgets",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("day", sa.Date, nullable=False),
        sa.Column("used", sa.Integer, nullable=False),
        sa.Column("reservation", sa.String(32)),
        sa.Column("expires", sa.DateTime(timezone=True)),
        sa.CheckConstraint("used >= 0", name="chat_usage_positive"),
    )


def downgrade():
    op.drop_table("chat_budgets")
    op.drop_constraint("chat_once", "chats", type_="unique")
    for key in ("client_ref", "emotion", "engine"):
        op.drop_column("chats", key)
