"""Persistent calendars, outings, pets, crafting, work, album and endings."""

from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "character",
        sa.Column("language", sa.String(2), nullable=False, server_default="en"),
    )
    op.drop_constraint("shop_item_type", "shop_items", type_="check")
    op.create_check_constraint(
        "shop_item_type",
        "shop_items",
        "item_type IN ('food','gift','furniture','ingredient')",
    )
    op.execute("""
CREATE TABLE almanac (
	user_id INTEGER NOT NULL, 
	milestones JSON NOT NULL, 
	counts JSON NOT NULL, 
	last_season VARCHAR(12) NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
)
""")
    op.execute("""
CREATE TABLE calendar_days (
	user_id INTEGER NOT NULL, 
	day DATE NOT NULL, 
	weather VARCHAR(12) NOT NULL, 
	morning_bonus BOOLEAN NOT NULL, 
	anniversaries JSON NOT NULL, 
	PRIMARY KEY (user_id, day), 
	FOREIGN KEY(user_id) REFERENCES users (id)
)
""")
    op.execute("""
CREATE TABLE collections (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	type VARCHAR(16) NOT NULL, 
	key VARCHAR(40) NOT NULL, 
	unlocked_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, type, key), 
	FOREIGN KEY(user_id) REFERENCES users (id)
)
""")
    op.execute("""
CREATE TABLE outings (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	date DATE NOT NULL, 
	location VARCHAR NOT NULL, 
	line INTEGER NOT NULL, 
	encounter VARCHAR, 
	encounter_line INTEGER, 
	coins_delta INTEGER NOT NULL, 
	intimacy_delta INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")
    op.execute("""
CREATE INDEX ix_outings_user_id ON outings (user_id)
""")
    op.execute("""
CREATE TABLE ghost_pet (
	user_id INTEGER NOT NULL, 
	name VARCHAR(16), 
	level INTEGER NOT NULL, 
	exp INTEGER NOT NULL, 
	mood INTEGER NOT NULL, 
	hunger INTEGER NOT NULL, 
	last_fed_at TIMESTAMP WITH TIME ZONE, 
	feed_count INTEGER NOT NULL, 
	played_at TIMESTAMP WITH TIME ZONE, 
	hits INTEGER NOT NULL, 
	target VARCHAR, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")
    op.execute("""
CREATE TABLE garden_plots (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	plot INTEGER NOT NULL, 
	planted_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	harvested_at TIMESTAMP WITH TIME ZONE, 
	quantity INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")
    op.execute("""
CREATE TABLE kitchen_recipes (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	recipe VARCHAR NOT NULL, 
	ends_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	finished BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")
    op.execute("""
CREATE TABLE work_orders (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	day DATE NOT NULL, 
	type VARCHAR NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	ends_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	claimed BOOLEAN NOT NULL, 
	reward_coins INTEGER NOT NULL, 
	line INTEGER, 
	PRIMARY KEY (id), 
	CONSTRAINT one_order_daily UNIQUE (user_id, day), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")
    op.execute("""
CREATE TABLE photos (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	token VARCHAR NOT NULL, 
	date DATE NOT NULL, 
	outfit VARCHAR NOT NULL, 
	background VARCHAR NOT NULL, 
	weather VARCHAR NOT NULL, 
	line_id INTEGER NOT NULL, 
	favorite BOOLEAN NOT NULL, 
	deleted BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	UNIQUE (token)
)
""")
    op.execute("""
CREATE TABLE story_endings (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	chapter INTEGER NOT NULL, 
	branch VARCHAR NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id, chapter, branch), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)
""")


def downgrade():
    op.drop_table("story_endings")
    op.drop_table("photos")
    op.drop_table("work_orders")
    op.drop_table("kitchen_recipes")
    op.drop_table("garden_plots")
    op.drop_table("ghost_pet")
    op.drop_table("outings")
    op.drop_table("collections")
    op.drop_table("calendar_days")
    op.drop_table("almanac")
    op.execute(
        "DELETE FROM shop_items WHERE item_type='ingredient' OR item_code LIKE 'homemade_%'"
    )
    op.drop_constraint("shop_item_type", "shop_items", type_="check")
    op.create_check_constraint(
        "shop_item_type", "shop_items", "item_type IN ('food','gift','furniture')"
    )
    op.drop_column("character", "language")
