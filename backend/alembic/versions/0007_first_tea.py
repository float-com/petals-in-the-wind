"""Keep first tea pending only for newly created saves."""

import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "life_profiles",
        sa.Column("first_tea_pending", sa.Boolean(), server_default=sa.false(), nullable=False),
    )


def downgrade():
    op.drop_column("life_profiles", "first_tea_pending")
