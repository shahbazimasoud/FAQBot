"""
FAQBot Backend Configuration
Pydantic Settings for Local & On-Premise Enterprise Operation
"""

import os
from typing import List, Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "FAQBot"
    APP_ENV: str = "production"
    APP_URL: str = "http://localhost:3000"
    SECRET_KEY: str = "faqbot_secure_random_app_secret_key_32_chars_long"
    JWT_SECRET: str = "faqbot_secure_random_jwt_secret_token_key_32_chars_long"
    SESSION_SECRET: str = "faqbot_secure_random_session_secret_32_chars_long"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Local-Only Mode (Crucial: When true, blocks external cloud AI calls)
    LOCAL_ONLY_MODE: bool = True

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://faqbot:faqbot_secure_password@localhost:5432/faqbot_db"

    # Vector DB (Qdrant)
    QDRANT_URL: str = "http://localhost:6333"
    QDRANT_COLLECTION_NAME: str = "faqbot_knowledge"
    QDRANT_API_KEY: Optional[str] = None

    # Redis Cache & Background Tasks
    REDIS_URL: str = "redis://localhost:6379/0"

    # Storage Path
    STORAGE_PATH: str = "/data/faqbot/documents"
    MAX_UPLOAD_SIZE_MB: int = 50

    # Local Ollama Default
    DEFAULT_LLM_PROVIDER: str = "ollama"
    OLLAMA_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:7b"
    OLLAMA_TEMPERATURE: float = 0.1
    OLLAMA_MAX_TOKENS: int = 2048
    OLLAMA_TIMEOUT: int = 120

    # Default Local Embeddings
    DEFAULT_EMBEDDING_PROVIDER: str = "ollama"
    EMBEDDING_MODEL: str = "nomic-embed-text"
    EMBEDDING_DIMENSION: int = 768

    # RAG & Anti-Hallucination Parameters
    RAG_CHUNK_SIZE: int = 512
    RAG_CHUNK_OVERLAP: int = 64
    RAG_TOP_K: int = 5
    RAG_SIMILARITY_THRESHOLD: float = 0.70
    RAG_RERANKING_ENABLED: bool = False
    RAG_RERANKING_THRESHOLD: float = 0.65
    RAG_MAX_CONTEXT_SIZE: int = 3000
    RAG_REFUSAL_MESSAGE: str = "پاسخ این سؤال در بانک اطلاعاتی سازمان موجود نیست."

    # Optional Cloud Providers
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-2.5-flash"

    # Security & Widget Whitelist
    WIDGET_ALLOWED_ORIGINS: str = "*"
    RATE_LIMIT_PER_MINUTE: int = 60

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
