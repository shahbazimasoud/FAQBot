"""
Knowledge Retriever Interface & Data Models
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional


@dataclass
class RetrievedChunk:
    chunk_id: str
    document_id: str
    document_title: str
    text: str
    score: float
    page_number: Optional[int] = None
    section: Optional[str] = None
    access_level: str = "Internal"
    department: str = "All"
    metadata: Dict[str, Any] = field(default_factory=dict)


class KnowledgeRetriever(ABC):
    @abstractmethod
    async def index_chunks(self, chunks: List[RetrievedChunk], vectors: List[List[float]]) -> bool:
        """Indexes chunks with embeddings into the vector database"""
        pass

    @abstractmethod
    async def search(
        self,
        query_vector: List[float],
        top_k: int = 5,
        user_clearance: str = "Internal",
        user_department: Optional[str] = None,
        filter_dict: Optional[Dict[str, Any]] = None,
    ) -> List[RetrievedChunk]:
        """Performs filtered vector similarity search"""
        pass

    @abstractmethod
    async def delete_document_chunks(self, document_id: str) -> bool:
        """Deletes all chunks belonging to a document"""
        pass

    @abstractmethod
    async def health_check(self) -> Dict[str, Any]:
        """Check vector DB connectivity"""
        pass
