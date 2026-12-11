"""Remember furniture placement and facing, preserving existing preset locations."""

from alembic import op
import sqlalchemy as sa

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("room_layout", sa.Column("x", sa.Integer(), nullable=True))
    op.add_column("room_layout", sa.Column("y", sa.Integer(), nullable=True))
    op.add_column(
        "room_layout",
        sa.Column("flipped", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade():
    op.drop_column("room_layout", "flipped")
    op.drop_column("room_layout", "y")
    op.drop_column("room_layout", "x")
