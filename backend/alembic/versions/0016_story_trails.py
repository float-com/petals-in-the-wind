"""Keep replayable side-story choices separate from the durable first-read marks."""

import sqlalchemy as sa
from alembic import op

revision = "0016"
down_revision = "0015"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "story_trails",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("book", sa.String(20), primary_key=True),
        sa.Column("choices", sa.String(3), nullable=False),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("day", sa.Date, nullable=False),
        sa.Column("changes", sa.Integer, nullable=False),
        sa.CheckConstraint("revision >= 0 AND changes BETWEEN 0 AND 48", name="story_trail_limits"),
    )


def downgrade():
    op.drop_table("story_trails")
