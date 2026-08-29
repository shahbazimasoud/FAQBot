"""
AI Providers Management Endpoints
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import Provider, User
from app.core.rbac import require_role, SystemRole
from app.providers.llm.manager import llm_manager
from app.core.audit import log_audit_event
from app.config import settings

router = APIRouter()


class ProviderUpdate(BaseModel):
    is_enabled: Optional[bool] = None
    is_default: Optional[bool] = None
    model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    base_url: Optional[str] = None


@router.get("")
async def list_providers(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER, SystemRole.AUDITOR])),
):
    providers = llm_manager.list_all_providers()
    return providers


@router.post("/{provider_id}/test")
async def test_provider_connection(
    provider_id: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
):
    prov = llm_manager.get_provider(provider_id)
    if not prov:
        raise HTTPException(status_code=404, detail="ارائه‌دهنده یافت نشد.")
    res = await prov.test_connection()
    return res


@router.post("/{provider_id}/set-default")
async def set_default_provider(
    provider_id: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
    db: AsyncSession = Depends(get_db),
):
    if settings.LOCAL_ONLY_MODE and provider_id.lower() != "ollama":
        raise HTTPException(
            status_code=400,
            detail="در حالت LOCAL_ONLY_MODE تنها مدل‌های محلی (Ollama) مجاز به انتخاب هستند."
        )

    llm_manager.set_default(provider_id)
    await log_audit_event(
        db=db,
        action="provider_default_changed",
        target=provider_id,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
    )
    return {"message": f"ارائه‌دهنده {provider_id} به عنوان پیش‌فرض تنظیم شد."}
