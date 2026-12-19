"""Hang two owned photos and keep flowers, bouquet and gift receipts per save."""

import sqlalchemy as sa
from alembic import op

revision = "0014"
down_revision = "0013"
branch_labels = None
depends_on = None


def upgrade():
    op.create_unique_constraint("photos_owner_id", "photos", ["user_id", "id"])
    op.create_table(
        "wall_galleries",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("left_photo_id", sa.Integer()),
        sa.Column("right_photo_id", sa.Integer()),
        sa.Column("rail", sa.String(8), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("edited_day", sa.Date()),
        sa.Column("edits", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["user_id", "left_photo_id"], ["photos.user_id", "photos.id"],
                                name="wall_owner_left", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id", "right_photo_id"], ["photos.user_id", "photos.id"],
                                name="wall_owner_right", ondelete="CASCADE"),
        sa.CheckConstraint("left_photo_id <> right_photo_id", name="distinct_frames"),
        sa.CheckConstraint("rail IN ('sides','beam')", name="known_rail"),
    )
    op.add_column("garden_plots", sa.Column("rare", sa.String(8)))
    op.create_table(
        "flower_boxes",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("snow", sa.Integer(), nullable=False),
        sa.Column("ink", sa.Integer(), nullable=False),
        sa.Column("pair", sa.String(16)),
        sa.Column("displayed_on", sa.String(16)),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("rare_day", sa.Date()),
        sa.Column("rare_count", sa.Integer(), nullable=False),
        sa.Column("gift_day", sa.Date()),
        sa.CheckConstraint("snow >= 0 AND ink >= 0", name="flower_counts"),
        sa.CheckConstraint("pair IN ('red_snow','red_ink','snow_ink')", name="bouquet_pair"),
        sa.CheckConstraint("displayed_on IS NULL OR (pair IS NOT NULL AND displayed_on IN ('tea_table','wooden_table'))",
                           name="bouquet_table"),
    )


def downgrade():
    op.drop_table("flower_boxes")
    op.drop_column("garden_plots", "rare")
    op.drop_table("wall_galleries")
    op.drop_constraint("photos_owner_id", "photos", type_="unique")
