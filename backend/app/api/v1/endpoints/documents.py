"""
Document Management Endpoints
"""

import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.db.session import get_db
from app.db.models import Document, DocumentChunk, User
from app.core.rbac import require_role, SystemRole
from app.core.audit import log_audit_event
from app.providers.storage.local import storage_provider
from app.worker.tasks import process_document_background
from app.retrieval.qdrant import qdrant_retriever

router = APIRouter()

ALLOWED_EXTENSIONS = {"pdf", "docx", "doc", "md", "markdown", "txt"}


@router.get("")
async def list_documents(
    department: Optional[str] = None,
    access_level: Optional[str] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER, SystemRole.AUDITOR])),
    db: AsyncSession = Depends(get_db)
):
    query = select(Document).order_by(Document.created_at.desc())
    if department:
        query = query.where(Document.department == department)
    if access_level:
        query = query.where(Document.access_level == access_level)
    if status_filter:
        query = query.where(Document.status == status_filter)

    res = await db.execute(query)
    docs = res.scalars().all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "filename": d.filename,
            "file_type": d.file_type,
            "file_size_bytes": d.file_size_bytes,
            "access_level": d.access_level,
            "department": d.department,
            "tags": d.tags,
            "version": d.version,
            "status": d.status,
            "error_message": d.error_message,
            "chunk_count": d.chunk_count,
            "created_by": d.created_by,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "updated_at": d.updated_at.isoformat() if d.updated_at else None,
        }
        for d in docs
    ]


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    access_level: str = Form("Internal"),
    department: str = Form("General"),
    tags: Optional[str] = Form(""),
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"فرمت فایل نامعتبر است. فرمت‌های مجاز: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="حجم فایل بیش از حد مجاز (۵۰ مگابایت) است.")

    unique_filename = f"{uuid.uuid4().hex[:8]}_{file.filename}"
    saved_path = await storage_provider.save_file(unique_filename, content)

    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []

    doc = Document(
        title=title or file.filename,
        filename=file.filename,
        file_path=saved_path,
        file_type=ext,
        file_size_bytes=len(content),
        access_level=access_level,
        department=department,
        tags=tag_list,
        version=1,
        status="Pending",
        chunk_count=0,
        created_by=current_user.username,
    )
    db.add(doc)
    await db.commit()

    # Trigger Async Document Processing Task
    background_tasks.add_task(process_document_background, doc.id)

    await log_audit_event(
        db=db,
        action="document_uploaded",
        target=doc.title,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
        details={"file_type": ext, "size": len(content), "access_level": access_level},
    )

    return {
        "id": doc.id,
        "title": doc.title,
        "status": "Pending",
        "message": "سند با موفقیت بارگذاری شد و در حال نمایه‌سازی ناهمگام در پس‌زمینه است.",
    }


@router.get("/{document_id}/chunks")
async def get_document_chunks(
    document_id: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER, SystemRole.AUDITOR])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(DocumentChunk).where(DocumentChunk.document_id == document_id).order_by(DocumentChunk.chunk_index.asc())
    res = await db.execute(stmt)
    chunks = res.scalars().all()
    return [
        {
            "id": c.id,
            "chunk_index": c.chunk_index,
            "text": c.text,
            "page_number": c.page_number,
            "section": c.section,
        }
        for c in chunks
    ]


@router.post("/{document_id}/reindex")
async def reindex_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Document).where(Document.id == document_id)
    res = await db.execute(stmt)
    doc = res.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="سند یافت نشد.")

    # Delete existing points from vector DB and DB chunks
    await qdrant_retriever.delete_document_chunks(document_id)
    await db.execute(delete(DocumentChunk).where(DocumentChunk.document_id == document_id))
    doc.status = "Pending"
    await db.commit()

    background_tasks.add_task(process_document_background, doc.id)

    await log_audit_event(
        db=db,
        action="document_reindexed",
        target=doc.title,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
    )

    return {"message": "فرایند بازنمایه‌سازی سند آغاز شد."}


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    current_user: User = Depends(require_role([SystemRole.SUPER_ADMIN, SystemRole.KNOWLEDGE_MANAGER])),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Document).where(Document.id == document_id)
    res = await db.execute(stmt)
    doc = res.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="سند یافت نشد.")

    # Delete vectors from Qdrant
    await qdrant_retriever.delete_document_chunks(document_id)
    # Delete file from storage
    await storage_provider.delete_file(doc.file_path)
    # Delete from DB
    await db.delete(doc)
    await db.commit()

    await log_audit_event(
        db=db,
        action="document_deleted",
        target=doc.title,
        result="Success",
        actor_name=current_user.username,
        actor_id=current_user.id,
    )

    return {"message": f"سند {doc.title} و تمام قطعات نمایه‌شده با موفقیت حذف گردید."}
