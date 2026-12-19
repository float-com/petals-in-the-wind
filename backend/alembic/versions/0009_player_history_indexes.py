"""Cascade all player history and index active saves' most frequent reads."""

from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


# These three unnamed references were created by PostgreSQL in 0003.
PLAYER_TABLES = ("almanac", "calendar_days", "collections")
INDEXES = (
    ("ix_photos_user_date", "photos", ["user_id", "date"]),
    ("ix_photos_album", "photos", ["user_id", "deleted", "favorite", "created_at", "id"]),
    ("ix_garden_plots_user_harvested", "garden_plots", ["user_id", "harvested_at"]),
    ("ix_kitchen_recipes_user_finished", "kitchen_recipes", ["user_id", "finished"]),
    ("ix_outings_user_date", "outings", ["user_id", "date"]),
    ("ix_game_records_user_played", "game_records", ["user_id", "played_at"]),
)


def player_references(ondelete):
    for table in PLAYER_TABLES:
        name = f"{table}_user_id_fkey"
        op.drop_constraint(name, table, type_="foreignkey")
        op.create_foreign_key(name, table, "users", ["user_id"], ["id"], ondelete=ondelete)


def upgrade():
    player_references("CASCADE")
    for name, table, columns in INDEXES:
        op.create_index(name, table, columns)
    # The compound index now covers lookups by user alone as well.
    op.drop_index("ix_outings_user_id", table_name="outings")


def downgrade():
    op.create_index("ix_outings_user_id", "outings", ["user_id"])
    for name, table, _ in reversed(INDEXES):
        op.drop_index(name, table_name=table)
    player_references(None)
