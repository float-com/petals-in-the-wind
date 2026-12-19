"""Independent second hook and a once-per-game-day polish."""
import sqlalchemy as sa
from alembic import op

revision = "0023"
down_revision = "0022"
branch_labels = depends_on = None


def upgrade():
    op.add_column("curio_cabinets", sa.Column("secondary", sa.String(16)))
    op.add_column("curio_cabinets", sa.Column("polished_on", sa.Date()))
    op.add_column("curio_cabinets", sa.Column("care_days", sa.Integer(), nullable=False, server_default="0"))
    op.create_check_constraint("cabinet_care", "curio_cabinets",
                               "care_days >= 0 AND (display IS NULL OR secondary IS NULL OR display <> secondary)")


def downgrade():
    op.drop_constraint("cabinet_care", "curio_cabinets", type_="check")
    for field in ("care_days", "polished_on", "secondary"):
        op.drop_column("curio_cabinets", field)
