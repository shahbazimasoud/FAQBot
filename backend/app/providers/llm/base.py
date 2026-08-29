"""
LLM Provider Abstract Base Interface
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional, AsyncGenerator


class LLMProvider(ABC):
    def __init__(
        self,
        name: str,
        provider_type: str,  # "local" or "cloud"
        model: str,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 2048,
        timeout: int = 120,
        is_enabled: bool = True,
    ):
        self.name = name
        self.provider_type = provider_type
        self.model = model
        self.base_url = base_url
        self.api_key = api_key
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.timeout = timeout
        self.is_enabled = is_enabled

    @property
    def is_local(self) -> bool:
        return self.provider_type.lower() == "local"

    @abstractmethod
    async def generate(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        """Generate complete response text"""
        pass

    @abstractmethod
    async def generate_stream(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        """Stream response tokens"""
        pass

    @abstractmethod
    async def test_connection(self) -> Dict[str, Any]:
        """Test provider availability and latency"""
        pass

    @abstractmethod
    async def list_models(self) -> List[str]:
        """List available models from provider"""
        pass
