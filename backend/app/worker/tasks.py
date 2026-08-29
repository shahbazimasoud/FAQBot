"""
Asynchronous Background Ingestion Worker
Processes documents without blocking HTTP request threads
"""

import asyncio
from typing import Optional
from sqlalchemy import select, update
from app.db.session import AsyncSessionLocal
from app.db.models import Document, DocumentChunk
from app.rag.extractor import DocumentExtractor
from app.rag.chunker import TextChunker
from app.providers.embeddings.manager import embedding_manager
from app.retrieval.retriever import RetrievedChunk
from app.retrieval.qdrant import qdrant_retriever


async def process_document_background(document_id: str):
    """
    Background worker pipeline:
    1. Fetch document record
    2. Update status -> 'Processing'
    3. Extract text segments
    4. Chunk text with metadata
    5. Compute embeddings
    6. Upsert points into Qdrant
    7. Save chunks in PostgreSQL
    8. Update status -> 'Indexed'
    """
    async with AsyncSessionLocal() as db:
        try:
            # 1. Fetch document
            stmt = select(Document).where(Document.id == document_id)
            res = await db.execute(stmt)
            doc = res.scalar_one_or_none()
            if not doc:
                return

            # 2. Update status to Processing
            doc.status = "Processing"
            await db.commit()

            # 3. Extract text
            segments = DocumentExtractor.extract_text(doc.file_path, doc.file_type)
            if not segments:
                raise ValueError("هیچ متنی از سند استخراج نشد.")

            # 4. Chunk
            chunker = TextChunker()
            chunk_data_list = chunker.chunk_segments(segments)
            if not chunk_data_list:
                raise ValueError("تقسیم‌بندی سند با شکست مواجه شد.")

            # 5. Embed & Prepare Chunks
            emb_provider = embedding_manager.get_provider()
            texts = [c["text"] for c in chunk_data_list]
            vectors = await emb_provider.embed_batch(texts)

            retrieved_chunks = []
            db_chunks = []
            for i, c in enumerate(chunk_data_list):
                c_id = f"{doc.id}_{c['chunk_index']}"
                retrieved_chunks.append(
                    RetrievedChunk(
                        chunk_id=c_id,
                        document_id=doc.id,
                        document_title=doc.title,
                        text=c["text"],
                        score=1.0,
                        page_number=c.get("page_number"),
                        section=c.get("section"),
                        access_level=doc.access_level,
                        department=doc.department,
                        metadata={"tags": doc.tags},
                    )
                )
                db_chunk = DocumentChunk(
                    document_id=doc.id,
                    chunk_index=c["chunk_index"],
                    text=c["text"],
                    page_number=c.get("page_number"),
                    section=c.get("section"),
                    metadata_json={"tags": doc.tags},
                    vector_id=c_id,
                )
                db_chunks.append(db_chunk)

            # 6. Index in Qdrant
            await qdrant_retriever.index_chunks(retrieved_chunks, vectors)

            # 7. Save Chunks in DB
            db.add_all(db_chunks)
            doc.chunk_count = len(db_chunks)
            doc.status = "Indexed"
            doc.error_message = None
            await db.commit()

        except Exception as e:
            await db.rollback()
            async with AsyncSessionLocal() as err_db:
                err_stmt = select(Document).where(Document.id == document_id)
                err_res = await err_db.execute(err_stmt)
                err_doc = err_res.scalar_one_or_none()
                if err_doc:
                    err_doc.status = "Failed"
                    err_doc.error_message = str(e)
                    await err_db.commit()


if __name__ == "__main__":
    # Standalone worker loop if started as independent process
    print("FAQBot Asynchronous Ingestion Worker Started...")
    loop = asyncio.get_event_loop()
    loop.run_forever()
