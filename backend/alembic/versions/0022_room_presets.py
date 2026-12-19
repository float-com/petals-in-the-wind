"""Portable furniture plans with stable album references."""
import sqlalchemy as sa
from alembic import op

revision = "0022"
down_revision = "0021"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "room_presets",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("slot", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(16), nullable=False),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("design", sa.JSON, nullable=False),
        sa.CheckConstraint("slot BETWEEN 1 AND 3 AND revision > 0", name="room_preset_slot"),
    )


def downgrade():
    op.drop_table("room_presets")
