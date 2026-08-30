"""
AI Models & Ollama Management Endpoints
"""

import json
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.core.rbac import require_role, SystemRole, User
from app.providers.llm.manager import llm_manager
from app.providers.llm.ollama import OllamaProvider

router = APIRouter()


class PullModelRequest(BaseModel):
    model_name: str


RECOMMENDED_MODELS = [
    {
        "name": "nomic-embed-text",
        "tag": "nomic-embed-text",
        "category": "embedding",
        "title": "Nomic Embed Text (پیش‌فرض RAG)",
        "description": "مدل برداری سریع و سبک با ابعاد ۷۶۸ برای تبدیل متن اسناد به بردار و جستجوی معنایی فوق‌العاده در Qdrant.",
        "size": "274 MB",
        "ram": "حداقل ۵۱۲ مگابایت رم",
        "is_required": True,
        "badge": "موتور پایه‌ای امبدینگ",
    },
    {
        "name": "bge-m3",
        "tag": "bge-m3",
        "category": "embedding",
        "title": "BAAI BGE-M3 (چندزبانه)",
        "description": "مدل قدرتمند برداری با پشتیبانی از چندزبانه (فارسی، انگلیسی و ...) و طول کانتکست تا ۸۱۹۲ توکن.",
        "size": "1.2 GB",
        "ram": "حداقل ۲ گیگابایت رم",
        "is_required": False,
        "badge": "امبدینگ پیشرفته",
    },
    {
        "name": "qwen2.5:7b",
        "tag": "qwen2.5:7b",
        "category": "llm",
        "title": "Qwen 2.5 (7B Instruct - پیش‌فرض پیشنهادی)",
        "description": "بهترین مدل محلی برای پشتیبانی از زبان فارسی، دقت بالا در پایبندی به متن اسناد RAG و استدلال روان.",
        "size": "4.7 GB",
        "ram": "حداقل ۸ گیگابایت رم (یا GPU)",
        "is_required": False,
        "badge": "پیشنهادی سازمان",
    },
    {
        "name": "llama3.2:3b",
        "tag": "llama3.2:3b",
        "category": "llm",
        "title": "Llama 3.2 (3B - فوق‌العاده پرسرعت)",
        "description": "مدل سبک و سریع متا، ایده‌آل برای سرورهای با منابع پردازشی کمتر یا زمان پاسخ‌گویی میلی‌ثانیه‌ای.",
        "size": "2.0 GB",
        "ram": "حداقل ۴ گیگابایت رم",
        "is_required": False,
        "badge": "سبک و سریع",
    },
    {
        "name": "deepseek-r1:8b",
        "tag": "deepseek-r1:8b",
        "category": "llm",
        "title": "DeepSeek R1 (8B - موتور استنتاج عمیق)",
        "description": "مدل تخصصی استدلال زنجیره‌ای تفکر (Chain-of-Thought) برای تحلیل مسائل پیچیده و تصمیم‌گیری دقیق سازمانی.",
        "size": "4.9 GB",
        "ram": "حداقل ۸ گیگابایت رم",
        "is_required": False,
        "badge": "استنتاج عمیق R1",
    },
    {
        "name": "mistral:7b",
        "tag": "mistral:7b",
        "category": "llm",
        "title": "Mistral 7B Instruct",
        "description": "مدل محبوب و پایدار اروپایی برای تولید محتوا، خلاصه‌سازی و پردازش دستورالعمل‌ها.",
        "size": "4.1 GB",
        "ram": "حداقل ۸ گیگابایت رم",
        "is_required": False,
        "badge": "پایدار و استاندارد",
    },
]


@router.get("/ollama/status")
async def get_ollama_status(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER, SystemRole.AUDITOR])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")
    conn = await ollama.test_connection()
    detailed_models = await ollama.list_models_detailed()
    model_names = [m["name"] for m in detailed_models]
    return {
        "status": conn.get("status"),
        "latency_ms": conn.get("latency_ms"),
        "url": ollama.base_url,
        "selected_model": ollama.model,
        "available_models": model_names if model_names else ["qwen2.5:7b", "llama3.2:3b", "nomic-embed-text"],
        "detailed_models": detailed_models,
        "recommended_models": RECOMMENDED_MODELS,
        "version": conn.get("version", "N/A"),
    }


@router.get("/ollama/pull-stream")
async def pull_ollama_model_stream(
    model_name: str = Query(..., description="Name of the model to pull"),
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")

    async def event_generator():
        async for chunk in ollama.pull_model_stream(model_name):
            yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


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


@router.delete("/ollama/delete/{model_name:path}")
async def delete_ollama_model(
    model_name: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
):
    ollama: OllamaProvider = llm_manager.get_provider("ollama")
    success = await ollama.delete_model(model_name)
    if not success:
        raise HTTPException(status_code=500, detail=f"خطا در حذف مدل {model_name} از Ollama.")
    return {"message": f"مدل {model_name} با موفقیت از حافظه Ollama حذف شد."}
