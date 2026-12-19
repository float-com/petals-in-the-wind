from alembic import context
from app import (  # noqa: F401  Register feature tables.
    albumstory,
    focus,
    gardenwork,
    life_records,
    minigames,
    models,
    quests,
    shop,
    story,
    trips,
    v2progress,
)
from app.db import database_url, engine


def run_offline_migrations() -> None:
    context.configure(
        url=database_url(), target_metadata=models.Base.metadata, literal_binds=True
    )
    with context.begin_transaction():
        context.run_migrations()


def run_online_migrations() -> None:
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=models.Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_offline_migrations()
else:
    run_online_migrations()
