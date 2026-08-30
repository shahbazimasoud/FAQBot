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
        detailed = await self.list_models_detailed()
        return [m["name"] for m in detailed]

    async def list_models_detailed(self) -> List[Dict[str, Any]]:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    raw_models = res.json().get("models", [])
                    result = []
                    for m in raw_models:
                        size_bytes = m.get("size", 0)
                        size_gb = round(size_bytes / (1024 * 1024 * 1024), 2)
                        size_mb = round(size_bytes / (1024 * 1024), 1)
                        details = m.get("details", {})
                        result.append({
                            "name": m.get("name", ""),
                            "size_bytes": size_bytes,
                            "size_formatted": f"{size_gb} GB" if size_gb >= 1 else f"{size_mb} MB",
                            "modified_at": m.get("modified_at", ""),
                            "family": details.get("family", ""),
                            "parameter_size": details.get("parameter_size", ""),
                            "quantization_level": details.get("quantization_level", ""),
                        })
                    return result
                return []
        except Exception:
            return []

    async def pull_model_stream(self, model_name: str) -> AsyncGenerator[Dict[str, Any], None]:
        """Streams pull progress directly from Ollama API"""
        url = f"{self.base_url}/api/pull"
        payload = {"name": model_name, "stream": True}
        import json

        try:
            async with httpx.AsyncClient(timeout=1800.0) as client:
                async with client.stream("POST", url, json=payload) as response:
                    if response.status_code != 200:
                        yield {"status": "error", "error": f"HTTP {response.status_code}: {response.reason_phrase}"}
                        return

                    async for line in response.aiter_lines():
                        if line:
                            try:
                                chunk = json.loads(line)
                                total = chunk.get("total", 0)
                                completed = chunk.get("completed", 0)
                                percent = round((completed / total * 100), 1) if total > 0 else 0
                                status_msg = chunk.get("status", "")
                                yield {
                                    "status": status_msg,
                                    "completed": completed,
                                    "total": total,
                                    "percent": percent,
                                    "digest": chunk.get("digest", ""),
                                    "done": status_msg == "success",
                                }
                            except Exception:
                                continue
        except Exception as e:
            yield {"status": "error", "error": str(e)}

    async def pull_model(self, model_name: str) -> bool:
        """Pulls a model from Ollama library without stream"""
        try:
            async with httpx.AsyncClient(timeout=1800.0) as client:
                res = await client.post(f"{self.base_url}/api/pull", json={"name": model_name, "stream": False})
                return res.status_code == 200
        except Exception:
            return False

    async def delete_model(self, model_name: str) -> bool:
        """Deletes a local model from Ollama"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.request("DELETE", f"{self.base_url}/api/delete", json={"name": model_name})
                return res.status_code in (200, 204)
        except Exception:
            return False
