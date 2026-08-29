"""
Knowledge Base & Direct Vector Search Endpoints
"""

from typing import Optional, List
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.session import get_db
from app.db.models import Document, DocumentChunk, User
from app.core.rbac import require_role, SystemRole, require_authenticated_user
from app.providers.embeddings.manager import embedding_manager
from app.retrieval.qdrant import qdrant_retriever

router = APIRouter()


class SearchKnowledgeRequest(BaseModel):
    query: str
    top_k: int = 5
    clearance_level: Optional[str] = "Internal"
    department: Optional[str] = None


@router.post("/search")
async def search_knowledge(
    req: SearchKnowledgeRequest,
    current_user: User = Depends(require_authenticated_user),
    db: AsyncSession = Depends(get_db)
):
    emb_provider = embedding_manager.get_provider()
    query_vector = await emb_provider.embed_text(req.query)

    chunks = await qdrant_retriever.search(
        query_vector=query_vector,
        top_k=req.top_k,
        user_clearance=req.clearance_level or current_user.access_level,
        user_department=req.department or current_user.department,
    )

    return [
        {
            "chunk_id": c.chunk_id,
            "document_id": c.document_id,
            "document_title": c.document_title,
            "text": c.text,
            "score": c.score,
            "page_number": c.page_number,
            "section": c.section,
            "access_level": c.access_level,
            "department": c.department,
        }
        for c in chunks
    ]


@router.get("/summary")
async def get_knowledge_summary(
    current_user: User = Depends(require_authenticated_user),
    db: AsyncSession = Depends(get_db)
):
    total_docs = await db.scalar(select(func.count(Document.id)))
    indexed_docs = await db.scalar(select(func.count(Document.id)).where(Document.status == "Indexed"))
    failed_docs = await db.scalar(select(func.count(Document.id)).where(Document.status == "Failed"))
    total_chunks = await db.scalar(select(func.count(DocumentChunk.id)))

    return {
        "total_documents": total_docs or 0,
        "indexed_documents": indexed_docs or 0,
        "failed_documents": failed_docs or 0,
        "total_chunks": total_chunks or 0,
    }
