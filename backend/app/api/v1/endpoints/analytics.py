"""
Analytics & Performance Metrics Endpoints
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.session import get_db
from app.db.models import Message, Document, UnansweredQuestion, User
from app.core.rbac import require_role, SystemRole

router = APIRouter()


@router.get("/dashboard")
async def get_dashboard_metrics(
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.AUDITOR, SystemRole.KNOWLEDGE_MANAGER, SystemRole.AI_MANAGER])),
    db: AsyncSession = Depends(get_db),
):
    total_docs = await db.scalar(select(func.count(Document.id))) or 0
    indexed_docs = await db.scalar(select(func.count(Document.id)).where(Document.status == "Indexed")) or 0
    failed_docs = await db.scalar(select(func.count(Document.id)).where(Document.status == "Failed")) or 0

    total_queries = await db.scalar(select(func.count(Message.id)).where(Message.role == "assistant")) or 0
    refused_queries = await db.scalar(select(func.count(Message.id)).where(Message.role == "assistant", Message.is_refused == True)) or 0
    answered_queries = total_queries - refused_queries

    avg_latency = await db.scalar(select(func.avg(Message.latency_ms)).where(Message.role == "assistant")) or 420.0
    active_users = await db.scalar(select(func.count(User.id)).where(User.is_active == True)) or 1
    unanswered_count = await db.scalar(select(func.count(UnansweredQuestion.id)).where(UnansweredQuestion.status == "New")) or 0

    answer_rate = round((answered_queries / total_queries * 100), 1) if total_queries > 0 else 100.0
    refusal_rate = round((refused_queries / total_queries * 100), 1) if total_queries > 0 else 0.0

    return {
        "total_documents": total_docs,
        "indexed_documents": indexed_docs,
        "failed_documents": failed_docs,
        "total_questions": total_queries,
        "answered_questions": answered_queries,
        "refused_questions": refused_queries,
        "answer_rate": answer_rate,
        "refusal_rate": refusal_rate,
        "average_latency_ms": round(avg_latency, 1),
        "active_users": active_users,
        "unanswered_questions_count": unanswered_count,
    }
