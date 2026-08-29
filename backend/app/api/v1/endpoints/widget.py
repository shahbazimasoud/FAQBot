"""
Embeddable Chatbot Widget Endpoints
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import WidgetSetting, User
from app.core.rbac import require_role, SystemRole
from app.rag.pipeline import rag_pipeline

router = APIRouter()


class WidgetConfigUpdate(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    primary_color: Optional[str] = None
    position: Optional[str] = None
    placeholder: Optional[str] = None
    welcome_message: Optional[str] = None
    allowed_domains: Optional[str] = None
    is_active: Optional[bool] = None


class WidgetChatQuery(BaseModel):
    query: str
    conversation_id: Optional[str] = None


@router.get("/config")
async def get_widget_config(db: AsyncSession = Depends(get_db)):
    stmt = select(WidgetSetting).where(WidgetSetting.id == "default")
    res = await db.execute(stmt)
    widget = res.scalar_one_or_none()
    if not widget:
        return {
            "title": "پشتیبانی هوشمند سازمان",
            "subtitle": "پاسخگویی بر اساس مستندات رسمی",
            "primary_color": "#0284c7",
            "position": "bottom-right",
            "placeholder": "سؤال خود را بپرسید...",
            "welcome_message": "سلام! من دستیار هوش مصنوعی سازمان هستم. چگونه می‌توانم کمکتان کنم؟",
            "is_active": True,
        }
    return {
        "title": widget.title,
        "subtitle": widget.subtitle,
        "primary_color": widget.primary_color,
        "position": widget.position,
        "placeholder": widget.placeholder,
        "welcome_message": widget.welcome_message,
        "is_active": widget.is_active,
        "allowed_domains": widget.allowed_domains,
    }


@router.post("/config")
async def update_widget_config(
    req: WidgetConfigUpdate,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AI_MANAGER])),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(WidgetSetting).where(WidgetSetting.id == "default")
    res = await db.execute(stmt)
    widget = res.scalar_one_or_none()
    if not widget:
        widget = WidgetSetting(id="default")
        db.add(widget)

    for field, val in req.model_dump(exclude_unset=True).items():
        setattr(widget, field, val)

    await db.commit()
    return {"message": "تنظیمات ویجت با موفقیت ذخیره شد."}


@router.post("/query")
async def widget_query(req: WidgetChatQuery, request: Request):
    """
    Public query endpoint for embeddable widget.
    Filters exclusively on Public clearance documents.
    """
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="متن سؤال خالی است.")

    result = await rag_pipeline.answer_question(
        query=req.query,
        user_clearance="Public",
        user_department="All",
    )

    return {
        "answer": result["answer"],
        "is_refused": result["is_refused"],
        "citations": result["citations"],
        "confidence_score": result["confidence_score"],
    }
