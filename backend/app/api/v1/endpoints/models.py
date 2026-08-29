"""
AI Models & Ollama Management Endpoints
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.core.rbac import require_role, SystemRole, User
from app.providers.llm.manager import llm_manager
from app.providers.llm.ollama import OllamaProvider

router = APIRouter()


class PullModelRequest(BaseModel):
    model_name: str


@router.get("/ollama/status")
async def get_ollama_status(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER, SystemRole.AUDITOR])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")
    conn = await ollama.test_connection()
    models = await ollama.list_models()
    return {
        "status": conn.get("status"),
        "latency_ms": conn.get("latency_ms"),
        "url": ollama.base_url,
        "selected_model": ollama.model,
        "available_models": models,
        "version": conn.get("version", "N/A"),
    }


@router.post("/ollama/pull")
async def pull_ollama_model(
    req: PullModelRequest,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")
    success = await ollama.pull_model(req.model_name)
    if not success:
        raise HTTPException(status_code=500, detail="خطا در دریافت مدل از مخزن Ollama.")
    return {"message": f"مدل {req.model_name} با موفقیت دریافت و آماده استفاده شد."}


@router.post("/ollama/select")
async def select_ollama_model(
    req: PullModelRequest,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")
    ollama.model = req.model_name
    return {"message": f"مدل پیش‌فرض Ollama به {req.model_name} تغییر یافت."}
