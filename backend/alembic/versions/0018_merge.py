"""Allow plum puzzles and index the local weekly chat window."""

from alembic import op

revision = "0018"
down_revision = "0017"
branch_labels = None
depends_on = None


def kinds(types):
    op.drop_constraint("game_records_type_valid", "game_records", type_="check")
    op.create_check_constraint("game_records_type_valid", "game_records", f"game_type IN ({types})")


def upgrade():
    kinds("'ghost', 'rps', 'blossom', 'memory', 'rhythm', 'merge'")
    op.create_index("ix_chats_user_created", "chats", ["user_id", "created_at"])


def downgrade():
    # A database with saved puzzles cannot be downgraded by silently deleting them.
    kinds("'ghost', 'rps', 'blossom', 'memory', 'rhythm'")
    op.drop_index("ix_chats_user_created", table_name="chats")
