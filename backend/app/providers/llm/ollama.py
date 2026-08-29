"""
Ollama Local LLM Provider (Default & On-Premise Core)
"""

import time
import httpx
from typing import Dict, Any, List, Optional, AsyncGenerator
from app.providers.llm.base import LLMProvider


class OllamaProvider(LLMProvider):
    def __init__(
        self,
        base_url: str = "http://localhost:11434",
        model: str = "qwen2.5:7b",
        temperature: float = 0.1,
        max_tokens: int = 2048,
        timeout: int = 120,
        is_enabled: bool = True,
    ):
        super().__init__(
            name="Ollama (Local Engine)",
            provider_type="local",
            model=model,
            base_url=base_url.rstrip("/"),
            api_key=None,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=timeout,
            is_enabled=is_enabled,
        )

    async def generate(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        temp = temperature if temperature is not None else self.temperature
        tokens = max_tokens if max_tokens is not None else self.max_tokens

        url = f"{self.base_url}/api/generate"
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system_prompt,
            "stream": False,
            "options": {
                "temperature": temp,
                "num_predict": tokens,
            },
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(url, json=payload)
            if response.status_code != 200:
                raise RuntimeError(f"Ollama generation failed: {response.text}")
            data = response.json()
            return data.get("response", "")

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: str = "",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        temp = temperature if temperature is not None else self.temperature
        tokens = max_tokens if max_tokens is not None else self.max_tokens

        url = f"{self.base_url}/api/generate"
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system_prompt,
            "stream": True,
            "options": {
                "temperature": temp,
                "num_predict": tokens,
            },
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            async with client.stream("POST", url, json=payload) as response:
                if response.status_code != 200:
                    yield f"[Error: Ollama connection error ({response.status_code})]"
                    return
                async for line in response.aiter_lines():
                    if line:
                        import json
                        try:
                            chunk = json.loads(line)
                            yield chunk.get("response", "")
                            if chunk.get("done", False):
                                break
                        except Exception:
                            continue

    async def test_connection(self) -> Dict[str, Any]:
        start = time.time()
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/api/version")
                latency = round((time.time() - start) * 1000, 2)
                if res.status_code == 200:
                    version_info = res.json().get("version", "unknown")
                    return {
                        "status": "connected",
                        "latency_ms": latency,
                        "version": version_info,
                        "url": self.base_url,
                        "model": self.model,
                    }
                return {"status": "error", "message": f"HTTP {res.status_code}", "latency_ms": latency}
        except Exception as e:
            return {"status": "disconnected", "error": str(e), "latency_ms": None}

    async def list_models(self) -> List[str]:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    models_data = res.json().get("models", [])
                    return [m.get("name") for m in models_data]
                return []
        except Exception:
            return ["qwen2.5:7b", "llama3.2:3b", "mistral:latest", "deepseek-r1:7b"]

    async def pull_model(self, model_name: str) -> bool:
        """Pulls a model from Ollama library"""
        try:
            async with httpx.AsyncClient(timeout=600.0) as client:
                res = await client.post(f"{self.base_url}/api/pull", json={"name": model_name, "stream": False})
                return res.status_code == 200
        except Exception:
            return False
