import os
import json
from typing import Optional

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine


load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
_engine: Optional[Engine] = None


def get_engine() -> Optional[Engine]:
    global _engine

    if not DATABASE_URL:
        return None

    if _engine is None:
        _engine = create_engine(DATABASE_URL, pool_pre_ping=True)
    return _engine


def initialize_database() -> None:
    engine = get_engine()
    if engine is None:
        return

    with engine.begin() as connection:
        connection.execute(text(
            "CREATE TABLE IF NOT EXISTS jivaka_app_state "
            "(id INTEGER PRIMARY KEY, data TEXT NOT NULL)"
        ))


def load_vault_from_database() -> Optional[dict]:
    engine = get_engine()
    if engine is None:
        return None

    initialize_database()
    with engine.connect() as connection:
        row = connection.execute(
            text("SELECT data FROM jivaka_app_state WHERE id = 1")
        ).mappings().first()

    if row is None:
        return None
    return json.loads(row["data"])


def save_vault_to_database(data: dict) -> bool:
    engine = get_engine()
    if engine is None:
        return False

    initialize_database()
    serialized = json.dumps(data)
    with engine.begin() as connection:
        existing = connection.execute(
            text("SELECT id FROM jivaka_app_state WHERE id = 1")
        ).first()
        if existing is None:
            connection.execute(
                text("INSERT INTO jivaka_app_state (id, data) VALUES (1, :data)"),
                {"data": serialized},
            )
        else:
            connection.execute(
                text("UPDATE jivaka_app_state SET data = :data WHERE id = 1"),
                {"data": serialized},
            )
    return True
