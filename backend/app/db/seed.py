"""
Initial Data Seeder for FAQBot Enterprise
Seeds default Super Admin owner, default settings, and sample knowledge documents.
"""

import os
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.db.models import User, Provider, SystemSetting, WidgetSetting
from app.core.security import get_password_hash
from app.config import settings


async def seed_initial_data():
    async with AsyncSessionLocal() as db:
        # 1. Check if Super Admin exists
        admin_username = os.environ.get("INITIAL_OWNER_USER", "admin")
        admin_email = os.environ.get("INITIAL_OWNER_EMAIL", "admin@company.local")
        admin_password = os.environ.get("INITIAL_OWNER_PASSWORD", "admin")

        stmt = select(User).where(User.username == admin_username)
        res = await db.execute(stmt)
        user = res.scalar_one_or_none()

        if not user:
            super_admin = User(
                username=admin_username,
                email=admin_email,
                hashed_password=get_password_hash(admin_password),
                full_name="مدیر ارشد سازمان (Super Admin)",
                role="Super Admin",
                department="Management",
                access_level="Confidential",
                is_active=True,
            )
            db.add(super_admin)

        # 2. Seed Default Providers
        stmt_prov = select(Provider).where(Provider.name == "Ollama")
        prov_res = await db.execute(stmt_prov)
        if not prov_res.scalar_one_or_none():
            ollama_prov = Provider(
                name="Ollama",
                provider_type="local",
                base_url=settings.OLLAMA_URL,
                model=settings.OLLAMA_MODEL,
                temperature=settings.OLLAMA_TEMPERATURE,
                max_tokens=settings.OLLAMA_MAX_TOKENS,
                timeout=settings.OLLAMA_TIMEOUT,
                is_enabled=True,
                is_default=True,
            )
            db.add(ollama_prov)

        # 3. Seed Default Widget Settings
        stmt_widget = select(WidgetSetting).where(WidgetSetting.id == "default")
        widget_res = await db.execute(stmt_widget)
        if not widget_res.scalar_one_or_none():
            widget = WidgetSetting(
                id="default",
                title="پایگاه دانش هوشمند سازمان",
                subtitle="پاسخ‌گویی مستند و دقیق به سؤالات سازمانی",
                primary_color="#0284c7",
                position="bottom-right",
                placeholder="سؤال خود را درباره آیین‌نامه‌ها و مدارک بنویسید...",
                welcome_message="سلام! من دستیار هوشمند سازمانی FAQBot هستم. آماده پاسخ‌گویی به پرسش‌های شما بر اساس اسناد رسمی هستم.",
                allowed_domains="*",
                is_active=True,
            )
            db.add(widget)

        await db.commit()


if __name__ == "__main__":
    import asyncio
    asyncio.run(seed_initial_data())
