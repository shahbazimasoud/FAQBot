"""
Embedding Provider Manager
"""

from typing import Dict, Any, List, Optional
from app.config import settings
from app.providers.embeddings.base import EmbeddingProvider
from app.providers.embeddings.ollama import OllamaEmbeddingProvider


class EmbeddingManager:
    def __init__(self):
        self._providers: Dict[str, EmbeddingProvider] = {}
        self.default_provider_key = "ollama"
        self._init_defaults()

    def _init_defaults(self):
        self._providers["ollama"] = OllamaEmbeddingProvider(
            base_url=settings.OLLAMA_URL,
            model=settings.EMBEDDING_MODEL,
            dimension=settings.EMBEDDING_DIMENSION,
        )

    def get_provider(self, name: Optional[str] = None) -> EmbeddingProvider:
        key = (name or self.default_provider_key).lower()
        return self._providers.get(key, self._providers["ollama"])

    def list_all_providers(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": k,
                "name": p.name,
                "model": p.model,
                "dimension": p.dimension,
                "is_local": p.is_local,
                "is_default": k == self.default_provider_key,
            }
            for k, p in self._providers.items()
        ]


embedding_manager = EmbeddingManager()
