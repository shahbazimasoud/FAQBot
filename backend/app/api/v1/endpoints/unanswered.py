"""
Unanswered Questions Review & Feedback Loop Endpoints
"""

from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import UnansweredQuestion, User
from app.core.rbac import require_role, SystemRole
from app.core.audit import log_audit_event

router = APIRouter()


class StatusUpdateRequest(BaseModel):
    status: str  # New, Reviewed, Resolved, Ignored
    notes: Optional[str] = None


@router.get("")
async def list_unanswered_questions(
    status_filter: Optional[str] = None,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER, SystemRole.AUDITOR])),
    db: AsyncSession = Depends(get_db),
):
    query = select(UnansweredQuestion).order_by(UnansweredQuestion.created_at.desc())
    if status_filter:
        query = query.where(UnansweredQuestion.status == status_filter)
    res = await db.execute(query)
    items = res.scalars().all()
    return [
        {
            "id": item.id,
            "question": item.question,
            "user_identifier": item.user_identifier,
            "confidence_score": item.confidence_score,
            "status": item.status,
            "notes": item.notes,
            "created_at": item.created_at.isoformat() if item.created_at else None,
            "resolved_at": item.resolved_at.isoformat() if item.resolved_at else None,
        }
        for item in items
    ]


@router.put("/{question_id}/status")
async def update_question_status(
    question_id: str,
    req: StatusUpdateRequest,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER])),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(UnansweredQuestion).where(UnansweredQuestion.id == question_id)
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="سؤال یافت نشد.")

    item.status = req.status
    if req.notes is not None:
        item.notes = req.notes
    if req.status == "Resolved":
        item.resolved_at = datetime.utcnow()

    await db.commit()
    await log_audit_event(
        db=db,
        action="unanswered_question_status_updated",
        target=item.question[:30],
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
        details={"new_status": req.status},
    )

    return {"message": "وضعیت سؤال با موفقیت به‌روزرسانی شد."}
