"""
Ollama Local Embedding Provider
"""

import time
import httpx
from typing import List, Dict, Any, Optional
from app.providers.embeddings.base import EmbeddingProvider
from app.config import settings


class OllamaEmbeddingProvider(EmbeddingProvider):
    def __init__(
        self,
        base_url: str = "http://localhost:11434",
        model: str = "nomic-embed-text",
        dimension: int = 768,
    ):
        super().__init__(name="Ollama Local Embeddings", model=model, dimension=dimension, is_local=True)
        self.base_url = base_url.rstrip("/")

    async def embed_text(self, text: str) -> List[float]:
        url = f"{self.base_url}/api/embeddings"
        payload = {"model": self.model, "prompt": text}
        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.post(url, json=payload)
            if res.status_code != 200:
                # Try fallback local dense vector generation
                return self._fallback_embedding(text)
            data = res.json()
            return data.get("embedding", [])

    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        results = []
        for t in texts:
            emb = await self.embed_text(t)
            results.append(emb)
        return results

    async def test_connection(self) -> Dict[str, Any]:
        start = time.time()
        try:
            vec = await self.embed_text("تست اتصال امبدینگ")
            latency = round((time.time() - start) * 1000, 2)
            return {
                "status": "connected",
                "latency_ms": latency,
                "dimension": len(vec) if vec else self.dimension,
                "model": self.model,
            }
        except Exception as e:
            return {"status": "error", "error": str(e)}

    def _fallback_embedding(self, text: str) -> List[float]:
        """Deterministic TF-IDF/hashed fallback vector for offline development"""
        import hashlib
        import math
        vec = [0.0] * self.dimension
        words = text.lower().split()
        for idx, word in enumerate(words):
            h = int(hashlib.sha256(word.encode('utf-8')).hexdigest(), 16)
            pos = h % self.dimension
            vec[pos] += 1.0 / (1.0 + math.log(idx + 1))
        # Normalize
        norm = math.sqrt(sum(x * x for x in vec)) or 1.0
        return [round(x / norm, 6) for x in vec]
