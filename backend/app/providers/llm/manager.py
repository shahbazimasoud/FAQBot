"""
LLM Provider Manager & Registry
"""

from typing import Dict, Any, List, Optional
from app.config import settings
from app.providers.llm.base import LLMProvider
from app.providers.llm.ollama import OllamaProvider
from app.providers.llm.openai import OpenAIProvider
from app.providers.llm.gemini import GeminiProvider


class LLMManager:
    def __init__(self):
        self._providers: Dict[str, LLMProvider] = {}
        self.default_provider_key = settings.DEFAULT_LLM_PROVIDER
        self._init_defaults()

    def _init_defaults(self):
        # Default local engine
        self._providers["ollama"] = OllamaProvider(
            base_url=settings.OLLAMA_URL,
            model=settings.OLLAMA_MODEL,
            temperature=settings.OLLAMA_TEMPERATURE,
            max_tokens=settings.OLLAMA_MAX_TOKENS,
            timeout=settings.OLLAMA_TIMEOUT,
            is_enabled=True,
        )

        # Optional cloud engines (strictly disabled if LOCAL_ONLY_MODE is true)
        if not settings.LOCAL_ONLY_MODE:
            self._providers["openai"] = OpenAIProvider(
                api_key=settings.OPENAI_API_KEY,
                model=settings.OPENAI_MODEL,
                is_enabled=bool(settings.OPENAI_API_KEY),
            )
            self._providers["gemini"] = GeminiProvider(
                api_key=settings.GEMINI_API_KEY,
                model=settings.GEMINI_MODEL,
                is_enabled=bool(settings.GEMINI_API_KEY),
            )

    def get_provider(self, name: Optional[str] = None) -> LLMProvider:
        key = (name or self.default_provider_key).lower()
        if settings.LOCAL_ONLY_MODE and key != "ollama":
            # Force fallback to local Ollama
            return self._providers.get("ollama")

        if key in self._providers:
            return self._providers[key]
        return self._providers.get("ollama")

    def list_all_providers(self) -> List[Dict[str, Any]]:
        result = []
        for key, p in self._providers.items():
            result.append({
                "id": key,
                "name": p.name,
                "type": p.provider_type,
                "model": p.model,
                "is_local": p.is_local,
                "is_default": key == self.default_provider_key,
                "is_enabled": p.is_enabled,
                "base_url": p.base_url,
                "temperature": p.temperature,
                "max_tokens": p.max_tokens,
            })
        return result

    def set_default(self, key: str):
        if settings.LOCAL_ONLY_MODE and key.lower() != "ollama":
            raise ValueError("در حالت LOCAL_ONLY_MODE نمی‌توان ارائه‌دهنده ابری را به عنوان پیش‌فرض انتخاب کرد.")
        if key in self._providers:
            self.default_provider_key = key


llm_manager = LLMManager()
