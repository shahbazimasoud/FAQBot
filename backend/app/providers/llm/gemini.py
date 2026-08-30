"""
Google Gemini LLM Provider (Optional Cloud Adapter)
"""

import time
import httpx
from typing import Dict, Any, List, Optional, AsyncGenerator
from app.providers.llm.base import LLMProvider
from app.config import settings


class GeminiProvider(LLMProvider):
    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "gemini-2.5-flash",
        temperature: float = 0.1,
        max_tokens: int = 2048,
        timeout: int = 60,
        is_enabled: bool = False,
    ):
        super().__init__(
            name="Google Gemini (Cloud Adapter)",
            provider_type="cloud",
            model=model,
            base_url="https://generativelanguage.googleapis.com",
            api_key=api_key or settings.GEMINI_API_KEY,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=timeout,
            is_enabled=is_enabled and not settings.LOCAL_ONLY_MODE,
        )

    def _check_local_only(self):
        if settings.LOCAL_ONLY_MODE:
            raise PermissionError("حالت LOCAL_ONLY_MODE فعال است. فراخوانی API ابری مسدود شده است.")

    async def generate(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        self._check_local_only()
        if not self.api_key:
            raise ValueError("کلید GEMINI_API_KEY تنظیم نشده است.")

        url = f"{self.base_url}/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        contents = []
        if system_prompt:
            contents.append({"role": "user", "parts": [{"text": f"[System Instructions]: {system_prompt}"}]})
            contents.append({"role": "model", "parts": [{"text": "متوجه شدم و بر اساس دستورالعمل‌های شما پاسخ خواهم داد."}]})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature if temperature is not None else self.temperature,
                "maxOutputTokens": max_tokens if max_tokens is not None else self.max_tokens,
            }
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            res = await client.post(url, json=payload)
            if res.status_code != 200:
                raise RuntimeError(f"Gemini API error: {res.text}")
            data = res.json()
            try:
                return data["candidates"][0]["content"]["parts"][0]["text"]
            except Exception:
                return ""

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        self._check_local_only()
        text = await self.generate(prompt, system_prompt, temperature, max_tokens)
        yield text

    async def test_connection(self) -> Dict[str, Any]:
        if settings.LOCAL_ONLY_MODE:
            return {"status": "disabled", "message": "LOCAL_ONLY_MODE فعال است"}
        if not self.api_key:
            return {"status": "unconfigured", "message": "API key missing"}
        start = time.time()
        try:
            url = f"{self.base_url}/v1beta/models?key={self.api_key}"
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(url)
                latency = round((time.time() - start) * 1000, 2)
                return {"status": "connected" if res.status_code == 200 else "error", "latency_ms": latency}
        except Exception as e:
            return {"status": "error", "error": str(e)}

    async def list_models(self) -> List[str]:
        return ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-1.5-flash"]
