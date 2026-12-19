"""Allow server-authored lantern charts in game records."""

from alembic import op

revision = "0015"
down_revision = "0014"
branch_labels = None
depends_on = None


def kinds(types):
    op.drop_constraint("game_records_type_valid", "game_records", type_="check")
    op.create_check_constraint("game_records_type_valid", "game_records", f"game_type IN ({types})")


def upgrade():
    kinds("'ghost', 'rps', 'blossom', 'memory', 'rhythm'")


def downgrade():
    # Do not silently discard played rounds on a downgrade.
    kinds("'ghost', 'rps', 'blossom', 'memory'")
