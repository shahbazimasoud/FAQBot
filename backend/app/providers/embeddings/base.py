"""
Embedding Provider Abstract Base Interface
"""

from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional


class EmbeddingProvider(ABC):
    def __init__(self, name: str, model: str, dimension: int = 768, is_local: bool = True):
        self.name = name
        self.model = model
        self.dimension = dimension
        self.is_local = is_local

    @abstractmethod
    async def embed_text(self, text: str) -> List[float]:
        """Convert single text string to dense vector embedding"""
        pass

    @abstractmethod
    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Convert list of texts to dense vector embeddings"""
        pass

    @abstractmethod
    async def test_connection(self) -> Dict[str, Any]:
        """Check availability of embedding service"""
        pass
