"""
Database session manager supporting PostgreSQL and SQLite fallback
"""

import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.config import settings
from app.db.models import Base

# Determine database URL: support sqlite+aiosqlite if postgres not ready during local dev
db_url = settings.DATABASE_URL
if "postgresql" in db_url and not os.environ.get("USE_POSTGRES", "1") == "1":
    db_url = "sqlite+aiosqlite:///./faqbot.db"

engine = create_async_engine(
    db_url,
    echo=False,
    future=True,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
