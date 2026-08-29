"""
FastAPI Main Application Entry Point
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.config import settings
from app.db.session import init_db
from app.db.seed import seed_initial_data
from app.api.v1.api import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialize database tables and default admin
    await init_db()
    try:
        await seed_initial_data()
    except Exception as e:
        print(f"Warning during seed: {e}")
    yield
    # Shutdown logic


app = FastAPI(
    title="FAQBot — Enterprise AI Knowledge Assistant API",
    description="Local & On-Premise Enterprise AI Knowledge Assistant with Ollama, Qdrant, RAG anti-hallucination, and RBAC",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# CORS Middleware (Configurable allowed domains)
origins = [o.strip() for o in settings.WIDGET_ALLOWED_ORIGINS.split(",") if o.strip()]
if "*" in origins or not origins:
    allow_origins = ["*"]
else:
    allow_origins = origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    return response


# Include API Routers
app.include_router(api_router, prefix="/api")


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "version": "1.0.0",
        "local_only_mode": settings.LOCAL_ONLY_MODE,
        "default_llm": settings.DEFAULT_LLM_PROVIDER,
    }
