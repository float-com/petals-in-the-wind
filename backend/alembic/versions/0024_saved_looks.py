"""Independent personal adornments, six outfit slots and permanent photo styling."""
import sqlalchemy as sa
from alembic import op

revision = "0024"
down_revision = "0023"
branch_labels = depends_on = None


def upgrade():
    for table in ("character", "photos"):
        op.add_column(table, sa.Column("accessory", sa.String(16)))
        op.add_column(table, sa.Column("aura", sa.String(16)))
    op.add_column("character", sa.Column("style_revision", sa.Integer, nullable=False, server_default="0"))
    op.create_table(
        "look_presets",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("slot", sa.Integer, primary_key=True),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("name", sa.String(16), nullable=False),
        sa.Column("outfit", sa.String(32), nullable=False),
        sa.Column("background", sa.String(32), nullable=False),
        sa.Column("accessory", sa.String(16)),
        sa.Column("aura", sa.String(16)),
        sa.Column("carry", sa.String(16)),
        sa.CheckConstraint("slot BETWEEN 1 AND 6 AND revision > 0", name="look_preset_slot"),
    )


def downgrade():
    op.drop_table("look_presets")
    op.drop_column("character", "style_revision")
    for table in ("character", "photos"):
        op.drop_column(table, "aura")
        op.drop_column(table, "accessory")
