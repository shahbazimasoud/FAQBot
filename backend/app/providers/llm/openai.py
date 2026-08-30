"""
OpenAI LLM Provider (Optional Cloud Adapter)
"""

import time
import httpx
from typing import Dict, Any, List, Optional, AsyncGenerator
from app.providers.llm.base import LLMProvider
from app.config import settings


class OpenAIProvider(LLMProvider):
    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "gpt-4o-mini",
        base_url: str = "https://api.openai.com/v1",
        temperature: float = 0.1,
        max_tokens: int = 2048,
        timeout: int = 60,
        is_enabled: bool = False,
    ):
        super().__init__(
            name="OpenAI (Cloud Adapter)",
            provider_type="cloud",
            model=model,
            base_url=base_url,
            api_key=api_key or settings.OPENAI_API_KEY,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=timeout,
            is_enabled=is_enabled and not settings.LOCAL_ONLY_MODE,
        )

    def _check_local_only(self):
        if settings.LOCAL_ONLY_MODE:
            raise PermissionError("حالت LOCAL_ONLY_MODE فعال است. تمام اتصالات خارجی به سرویس‌های ابری مسدود شده‌اند.")

    async def generate(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        self._check_local_only()
        if not self.api_key:
            raise ValueError("کلید API مربوط به OpenAI تنظیم نشده است.")

        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature if temperature is not None else self.temperature,
            "max_tokens": max_tokens if max_tokens is not None else self.max_tokens,
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            res = await client.post(f"{self.base_url}/chat/completions", json=payload, headers=headers)
            if res.status_code != 200:
                raise RuntimeError(f"OpenAI error: {res.text}")
            return res.json()["choices"][0]["message"]["content"]

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        self._check_local_only()
        # For simplicity in mock/non-stream fallbacks or standard streaming:
        text = await self.generate(prompt, system_prompt, temperature, max_tokens)
        yield text

    async def test_connection(self) -> Dict[str, Any]:
        if settings.LOCAL_ONLY_MODE:
            return {"status": "disabled", "message": "LOCAL_ONLY_MODE فعال است"}
        if not self.api_key:
            return {"status": "unconfigured", "message": "API key missing"}
        start = time.time()
        try:
            headers = {"Authorization": f"Bearer {self.api_key}"}
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/models", headers=headers)
                latency = round((time.time() - start) * 1000, 2)
                return {"status": "connected" if res.status_code == 200 else "error", "latency_ms": latency}
        except Exception as e:
            return {"status": "error", "error": str(e)}

    async def list_models(self) -> List[str]:
        return ["gpt-4o-mini", "gpt-4o", "gpt-3.5-turbo"]
