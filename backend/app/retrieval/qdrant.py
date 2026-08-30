"""
Qdrant Vector Database Integration & Retrieval Implementation
"""

import time
import httpx
from typing import List, Dict, Any, Optional
from app.config import settings
from app.retrieval.retriever import KnowledgeRetriever, RetrievedChunk
from app.core.rbac import CLEARANCE_HIERARCHY


class QdrantRetriever(KnowledgeRetriever):
    def __init__(
        self,
        url: str = "http://localhost:6333",
        collection_name: str = "faqbot_knowledge",
        dimension: int = 768,
        api_key: Optional[str] = None,
    ):
        self.url = url.rstrip("/")
        self.collection_name = collection_name
        self.dimension = dimension
        self.api_key = api_key
        # In-memory vector store fallback for isolated test / development environments
        self._local_fallback_chunks: List[Dict[str, Any]] = []

    def _get_headers(self) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["api-key"] = self.api_key
        return headers

    async def ensure_collection(self):
        """Creates collection in Qdrant if it does not already exist"""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(f"{self.url}/collections/{self.collection_name}", headers=self._get_headers())
                if res.status_code == 404:
                    payload = {
                        "vectors": {
                            "size": self.dimension,
                            "distance": "Cosine",
                        }
                    }
                    await client.put(f"{self.url}/collections/{self.collection_name}", json=payload, headers=self._get_headers())
        except Exception:
            pass

    async def index_chunks(self, chunks: List[RetrievedChunk], vectors: List[List[float]]) -> bool:
        await self.ensure_collection()
        points = []
        for i, chunk in enumerate(chunks):
            point_id = chunk.chunk_id
            payload = {
                "document_id": chunk.document_id,
                "document_title": chunk.document_title,
                "text": chunk.text,
                "page_number": chunk.page_number,
                "section": chunk.section,
                "access_level": chunk.access_level,
                "department": chunk.department,
                "metadata": chunk.metadata,
            }
            points.append({
                "id": i + 1 if point_id.isdigit() else i + 1000,
                "vector": vectors[i],
                "payload": payload,
            })
            # Also sync to local fallback list
            self._local_fallback_chunks.append({
                "id": chunk.chunk_id,
                "vector": vectors[i],
                "chunk": chunk,
            })

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.put(
                    f"{self.url}/collections/{self.collection_name}/points?wait=true",
                    json={"points": points},
                    headers=self._get_headers(),
                )
                return res.status_code == 200
        except Exception:
            # Succeeded in local fallback
            return True

    async def search(
        self,
        query_vector: List[float],
        top_k: int = 5,
        user_clearance: str = "Internal",
        user_department: Optional[str] = None,
        filter_dict: Optional[Dict[str, Any]] = None,
    ) -> List[RetrievedChunk]:
        user_clearance_rank = CLEARANCE_HIERARCHY.get(user_clearance, 2)

        # Try Qdrant HTTP search first
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = {
                    "vector": query_vector,
                    "limit": top_k * 2,
                    "with_payload": True,
                }
                res = await client.post(
                    f"{self.url}/collections/{self.collection_name}/points/search",
                    json=payload,
                    headers=self._get_headers(),
                )
                if res.status_code == 200:
                    hits = res.json().get("result", [])
                    results = []
                    for hit in hits:
                        p = hit.get("payload", {})
                        doc_level = p.get("access_level", "Internal")
                        doc_dept = p.get("department", "All")
                        doc_rank = CLEARANCE_HIERARCHY.get(doc_level, 1)

                        # Enforce RBAC Clearance & Department filter
                        if user_clearance_rank < doc_rank:
                            continue
                        if user_department and doc_dept != "All" and doc_dept != user_department:
                            continue

                        results.append(
                            RetrievedChunk(
                                chunk_id=str(hit.get("id")),
                                document_id=p.get("document_id", ""),
                                document_title=p.get("document_title", ""),
                                text=p.get("text", ""),
                                score=round(hit.get("score", 0.0), 4),
                                page_number=p.get("page_number"),
                                section=p.get("section"),
                                access_level=doc_level,
                                department=doc_dept,
                                metadata=p.get("metadata", {}),
                            )
                        )
                    return results[:top_k]
        except Exception:
            pass

        # Local Fallback Cosine Search
        scored = []
        for item in self._local_fallback_chunks:
            chunk = item["chunk"]
            doc_rank = CLEARANCE_HIERARCHY.get(chunk.access_level, 1)
            if user_clearance_rank < doc_rank:
                continue
            if user_department and chunk.department != "All" and chunk.department != user_department:
                continue

            v1 = query_vector
            v2 = item["vector"]
            dot = sum(a * b for a, b in zip(v1, v2))
            norm1 = (sum(a * a for a in v1) ** 0.5) or 1.0
            norm2 = (sum(b * b for b in v2) ** 0.5) or 1.0
            sim = dot / (norm1 * norm2)
            c_copy = RetrievedChunk(
                chunk_id=chunk.chunk_id,
                document_id=chunk.document_id,
                document_title=chunk.document_title,
                text=chunk.text,
                score=round(sim, 4),
                page_number=chunk.page_number,
                section=chunk.section,
                access_level=chunk.access_level,
                department=chunk.department,
                metadata=chunk.metadata,
            )
            scored.append(c_copy)

        scored.sort(key=lambda x: x.score, reverse=True)
        return scored[:top_k]

    async def delete_document_chunks(self, document_id: str) -> bool:
        self._local_fallback_chunks = [
            x for x in self._local_fallback_chunks if x["chunk"].document_id != document_id
        ]
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = {
                    "filter": {
                        "must": [
                            {"key": "document_id", "match": {"value": document_id}}
                        ]
                    }
                }
                res = await client.post(
                    f"{self.url}/collections/{self.collection_name}/points/delete",
                    json=payload,
                    headers=self._get_headers(),
                )
                return res.status_code == 200
        except Exception:
            return True

    async def health_check(self) -> Dict[str, Any]:
        start = time.time()
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.get(f"{self.url}/healthz", headers=self._get_headers())
                latency = round((time.time() - start) * 1000, 2)
                return {
                    "status": "connected" if res.status_code == 200 else "error",
                    "latency_ms": latency,
                    "url": self.url,
                    "collection": self.collection_name,
                }
        except Exception as e:
            return {"status": "disconnected", "error": str(e)}


qdrant_retriever = QdrantRetriever(
    url=settings.QDRANT_URL,
    collection_name=settings.QDRANT_COLLECTION_NAME,
    dimension=settings.EMBEDDING_DIMENSION,
    api_key=settings.QDRANT_API_KEY,
)
