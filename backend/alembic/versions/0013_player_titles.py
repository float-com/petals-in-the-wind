"""Allow one earned title per save, including unequipped revision history."""

import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "player_titles",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("code", sa.String(32)),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id", "code"], ["achievements.user_id", "achievements.code"],
            name="fk_title_achievement", ondelete="CASCADE",
        ),
    )


def downgrade():
    op.drop_table("player_titles")
