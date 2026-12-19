"""A private cabinet, independent of movable furniture and photo slots."""
import sqlalchemy as sa
from alembic import op

revision = "0019"
down_revision = "0018"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "curio_cabinets",
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("owned", sa.JSON, nullable=False),
        sa.Column("display", sa.String(16)),
        sa.Column("carry", sa.String(16)),
        sa.Column("revision", sa.Integer, nullable=False),
        sa.Column("edited_on", sa.Date, nullable=False),
        sa.Column("edits", sa.Integer, nullable=False),
        sa.CheckConstraint("revision >= 0 AND edits BETWEEN 0 AND 100", name="cabinet_limits"),
    )


def downgrade():
    op.drop_table("curio_cabinets")
