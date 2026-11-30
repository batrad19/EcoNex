"""SQLAlchemy declarative base and engine setup."""

from __future__ import annotations
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

logger = logging.getLogger(__name__)

db_url = settings.DATABASE_URL
engine_kwargs: dict = {"echo": settings.DEBUG}

if db_url.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
    logger.info("Using SQLite database: %s", db_url)
elif db_url.startswith("postgresql"):
    try:
        import psycopg2  # noqa: F401
        engine_kwargs.update({
            "pool_pre_ping": True,
            "pool_size": 10,
            "max_overflow": 20,
        })
        logger.info("Using PostgreSQL database.")
    except ImportError:
        # psycopg2 missing — only fall back for LOCAL dev (SQLite default URL)
        if "localhost" in db_url or "127.0.0.1" in db_url:
            logger.warning(
                "psycopg2 not installed and DATABASE_URL points to localhost. "
                "Falling back to SQLite (kabadiwala.db) for local development."
            )
            db_url = "sqlite:///./kabadiwala.db"
            engine_kwargs = {"echo": settings.DEBUG, "connect_args": {"check_same_thread": False}}
        else:
            # In Docker/production — fail loudly rather than silently losing data
            raise RuntimeError(
                "psycopg2 is required for PostgreSQL but is not installed. "
                "Add psycopg2-binary to requirements.txt."
            )

engine = create_engine(db_url, **engine_kwargs)


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
    pass
