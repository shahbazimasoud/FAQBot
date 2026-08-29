"""
System & RAG Settings Endpoints
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import SystemSetting, User
from app.core.rbac import require_role, SystemRole
from app.core.audit import log_audit_event
from app.config import settings
from app.rag.pipeline import rag_pipeline

router = APIRouter()


class SystemSettingsUpdate(BaseModel):
    similarity_threshold: Optional[float] = None
    chunk_size: Optional[int] = None
    chunk_overlap: Optional[int] = None
    top_k: Optional[int] = None
    refusal_message: Optional[str] = None
    local_only_mode: Optional[bool] = None
    reranking_enabled: Optional[bool] = None
    max_context_size: Optional[int] = None


@router.get("")
async def get_settings(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER, SystemRole.AUDITOR])),
):
    return {
        "rag": {
            "similarity_threshold": rag_pipeline.similarity_threshold,
            "chunk_size": settings.RAG_CHUNK_SIZE,
            "chunk_overlap": settings.RAG_CHUNK_OVERLAP,
            "top_k": rag_pipeline.top_k,
            "refusal_message": rag_pipeline.refusal_message,
            "reranking_enabled": settings.RAG_RERANKING_ENABLED,
            "max_context_size": settings.RAG_MAX_CONTEXT_SIZE,
        },
        "security": {
            "local_only_mode": settings.LOCAL_ONLY_MODE,
            "access_token_expire_minutes": settings.ACCESS_TOKEN_EXPIRE_MINUTES,
            "rate_limit_per_minute": settings.RATE_LIMIT_PER_MINUTE,
        },
        "ai": {
            "default_llm_provider": settings.DEFAULT_LLM_PROVIDER,
            "ollama_model": settings.OLLAMA_MODEL,
            "embedding_model": settings.EMBEDDING_MODEL,
        }
    }


@router.post("")
async def update_settings(
    req: SystemSettingsUpdate,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
    db: AsyncSession = Depends(get_db),
):
    if req.similarity_threshold is not None:
        rag_pipeline.similarity_threshold = req.similarity_threshold
        settings.RAG_SIMILARITY_THRESHOLD = req.similarity_threshold
    if req.top_k is not None:
        rag_pipeline.top_k = req.top_k
        settings.RAG_TOP_K = req.top_k
    if req.refusal_message is not None:
        rag_pipeline.refusal_message = req.refusal_message
        settings.RAG_REFUSAL_MESSAGE = req.refusal_message
    if req.chunk_size is not None:
        settings.RAG_CHUNK_SIZE = req.chunk_size
    if req.chunk_overlap is not None:
        settings.RAG_CHUNK_OVERLAP = req.chunk_overlap
    if req.local_only_mode is not None:
        settings.LOCAL_ONLY_MODE = req.local_only_mode

    await log_audit_event(
        db=db,
        action="settings_updated",
        target="system_settings",
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
        details=req.model_dump(exclude_unset=True),
    )

    return {"message": "تنظیمات با موفقیت به‌روزرسانی شدند."}
