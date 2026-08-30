"""
Chat & Grounded RAG Query API Endpoints
"""

from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.db.models import Conversation, Message, Citation, UnansweredQuestion, User
from app.core.rbac import get_current_user
from app.rag.pipeline import rag_pipeline
from app.core.audit import log_audit_event

router = APIRouter()


class ChatQueryRequest(BaseModel):
    query: str
    conversation_id: Optional[str] = None
    provider: Optional[str] = None
    clearance_override: Optional[str] = None


class FeedbackRequest(BaseModel):
    message_id: str
    rating: int  # 1 for thumbs up, -1 for thumbs down
    feedback_text: Optional[str] = None


@router.post("")
async def query_chat(
    req: ChatQueryRequest,
    current_user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="متن پرسش نمی‌تواند خالی باشد.")

    user_clearance = req.clearance_override or (current_user.access_level if current_user else "Public")
    user_dept = current_user.department if current_user else "All"

    # Execute RAG Pipeline
    result = await rag_pipeline.answer_question(
        query=req.query,
        user_clearance=user_clearance,
        user_department=user_dept,
        provider_name=req.provider,
    )

    # Save to Conversation if conversation_id provided or create new
    conv_id = req.conversation_id
    if not conv_id:
        conv = Conversation(
            user_id=current_user.id if current_user else None,
            title=req.query[:40] + ("..." if len(req.query) > 40 else ""),
        )
        db.add(conv)
        await db.commit()
        conv_id = conv.id

    # User message
    msg_user = Message(
        conversation_id=conv_id,
        role="user",
        content=req.query,
    )
    # Assistant message
    msg_assistant = Message(
        conversation_id=conv_id,
        role="assistant",
        content=result["answer"],
        confidence_score=result["confidence_score"],
        is_refused=result["is_refused"],
        latency_ms=result["latency_ms"],
    )
    db.add_all([msg_user, msg_assistant])
    await db.commit()

    # Save Citations
    for cit in result["citations"]:
        citation_entry = Citation(
            message_id=msg_assistant.id,
            document_id=cit["document_id"],
            document_title=cit["document_title"],
            page_number=cit["page_number"],
            section=cit["section"],
            chunk_id=cit["chunk_id"],
            relevance_score=cit["relevance_score"],
            snippet=cit["snippet"],
        )
        db.add(citation_entry)

    # If Refused / Low Confidence, optionally record in unanswered_questions table for review
    if result["is_refused"]:
        unanswered = UnansweredQuestion(
            question=req.query,
            user_id=current_user.id if current_user else None,
            user_identifier=current_user.username if current_user else "Anonymous/Widget",
            confidence_score=result["confidence_score"],
            status="New",
        )
        db.add(unanswered)

    await db.commit()

    return {
        "conversation_id": conv_id,
        "message_id": msg_assistant.id,
        "answer": result["answer"],
        "is_refused": result["is_refused"],
        "confidence_score": result["confidence_score"],
        "citations": result["citations"],
        "latency_ms": result["latency_ms"],
        "provider": result.get("provider", "Ollama"),
        "model": result.get("model", "qwen2.5:7b"),
    }


@router.get("/conversations")
async def list_conversations(
    current_user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Conversation).order_by(Conversation.updated_at.desc()).limit(20)
    if current_user:
        stmt = stmt.where(Conversation.user_id == current_user.id)
    res = await db.execute(stmt)
    convs = res.scalars().all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in convs
    ]


@router.get("/conversations/{conv_id}/messages")
async def get_conversation_messages(
    conv_id: str,
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Message).where(Message.conversation_id == conv_id).order_by(Message.created_at.asc())
    res = await db.execute(stmt)
    messages = res.scalars().all()

    output = []
    for m in messages:
        cits_stmt = select(Citation).where(Citation.message_id == m.id)
        cits_res = await db.execute(cits_stmt)
        citations = cits_res.scalars().all()
        output.append({
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "confidence_score": m.confidence_score,
            "is_refused": m.is_refused,
            "latency_ms": m.latency_ms,
            "created_at": m.created_at.isoformat() if m.created_at else None,
            "citations": [
                {
                    "document_id": c.document_id,
                    "document_title": c.document_title,
                    "page_number": c.page_number,
                    "section": c.section,
                    "relevance_score": c.relevance_score,
                    "snippet": c.snippet,
                }
                for c in citations
            ],
        })
    return output
